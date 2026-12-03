"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_DESKTOP_INTRO = "/videos/redline-desktop-intro.mp4";
const DEFAULT_MOBILE_INTRO = "/videos/redline-mobile-intro.mp4";

/**
 * Selects the 9:16 portrait video for mobile devices and portrait tablets
 * (up to 1024px wide when height >= width), and the 16:9 landscape video
 * for desktop and landscape viewports.
 */
const MOBILE_PORTRAIT_MEDIA_QUERY =
  "(max-width: 1024px) and (orientation: portrait)";

type VideoVariant = "desktop" | "mobile";
type IntroPhase = "playing" | "fading-to-black" | "revealing";

export interface ResponsiveIntroProps {
  /** Fired as the black curtain begins revealing the homepage underneath */
  onTransitionStart?: () => void;
  /** Fired once the fade-out completes so the intro can unmount cleanly */
  onComplete: () => void;
  /** Skips the intro immediately when the user prefers reduced motion */
  prefersReducedMotion?: boolean;
  /** Landscape 16:9 desktop intro source */
  desktopSrc?: string;
  /** Portrait 9:16 mobile intro source */
  mobileSrc?: string;
}

export function ResponsiveIntro({
  onTransitionStart,
  onComplete,
  prefersReducedMotion = false,
  desktopSrc = DEFAULT_DESKTOP_INTRO,
  mobileSrc = DEFAULT_MOBILE_INTRO,
}: ResponsiveIntroProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isFinishingRef = useRef(false);
  const hasStartedPlaybackRef = useRef(false);
  const lastPlaybackTimeRef = useRef(0);
  const hasInitializedVariantRef = useRef(false);

  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playbackGuardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [videoVariant, setVideoVariant] = useState<VideoVariant | null>(null);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [phase, setPhase] = useState<IntroPhase>("playing");

  const clearTimers = useCallback(() => {
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (completeTimerRef.current) {
      clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
    if (playbackGuardTimerRef.current) {
      clearTimeout(playbackGuardTimerRef.current);
      playbackGuardTimerRef.current = null;
    }
  }, []);

  const beginTransition = useCallback(() => {
    if (isFinishingRef.current) return;
    isFinishingRef.current = true;
    clearTimers();

    const video = videoRef.current;
    if (video && !video.paused) {
      video.pause();
    }

    document.body.style.overflow = "";
    setPhase("fading-to-black");

    revealTimerRef.current = setTimeout(() => {
      setPhase("revealing");
      onTransitionStart?.();
    }, 200);

    completeTimerRef.current = setTimeout(() => {
      onComplete();
    }, 750);
  }, [clearTimers, onComplete, onTransitionStart]);

  // Honor reduced-motion immediately without blocking access to the homepage
  useEffect(() => {
    if (prefersReducedMotion) {
      onTransitionStart?.();
      onComplete();
      return;
    }

    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [prefersReducedMotion, onComplete, onTransitionStart]);

  // Determine active video source strictly from client media query so both files are never downloaded
  useEffect(() => {
    if (prefersReducedMotion) return;

    const mql = window.matchMedia(MOBILE_PORTRAIT_MEDIA_QUERY);
    const syncVariant = (matches: boolean) => {
      setVideoVariant(matches ? "mobile" : "desktop");
    };

    syncVariant(mql.matches);

    const handleMediaChange = (event: MediaQueryListEvent) => {
      syncVariant(event.matches);
    };

    mql.addEventListener("change", handleMediaChange);
    return () => {
      mql.removeEventListener("change", handleMediaChange);
    };
  }, [prefersReducedMotion]);

  // Allow Escape key to skip the intro cleanly without trapping focus
  useEffect(() => {
    if (prefersReducedMotion) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        beginTransition();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [beginTransition, prefersReducedMotion]);

  const activeSrc =
    videoVariant === "mobile"
      ? mobileSrc
      : videoVariant === "desktop"
      ? desktopSrc
      : null;

  // Bind playback, orientation resume, autoplay fallback, and cleanup listeners
  useEffect(() => {
    if (prefersReducedMotion || !activeSrc) return;

    const video = videoRef.current;
    if (!video) return;

    const isOrientationSwitch = hasInitializedVariantRef.current;
    hasInitializedVariantRef.current = true;
    hasStartedPlaybackRef.current = false;
    setIsVideoReady(false);

    // Enforce muted inline playback for Safari iOS and Chromium autoplay policies
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.loop = false;
    video.controls = false;

    const handleLoadedMetadata = () => {
      if (isOrientationSwitch && lastPlaybackTimeRef.current > 0.25) {
        const resumeAt = Math.min(
          lastPlaybackTimeRef.current,
          Math.max(0, (video.duration || 0) - 0.5)
        );
        if (Number.isFinite(resumeAt) && resumeAt > 0) {
          video.currentTime = resumeAt;
        }
      }
    };

    const markPlaying = () => {
      hasStartedPlaybackRef.current = true;
      setIsVideoReady(true);
      if (playbackGuardTimerRef.current) {
        clearTimeout(playbackGuardTimerRef.current);
        playbackGuardTimerRef.current = null;
      }
    };

    const handleLoadedData = () => {
      setIsVideoReady(true);
    };

    const handleTimeUpdate = () => {
      lastPlaybackTimeRef.current = video.currentTime;
      if (video.currentTime > 0.05 && !hasStartedPlaybackRef.current) {
        markPlaying();
      }
    };

    const handleEnded = () => {
      beginTransition();
    };

    const handleError = () => {
      beginTransition();
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("loadeddata", handleLoadedData);
    video.addEventListener("playing", markPlaying);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("ended", handleEnded);
    video.addEventListener("error", handleError);

    // Do not block the homepage indefinitely if media stalls or autoplay is denied
    playbackGuardTimerRef.current = setTimeout(() => {
      if (!hasStartedPlaybackRef.current && !isFinishingRef.current) {
        beginTransition();
      }
    }, 7000);

    if (isOrientationSwitch) {
      video.load();
    }

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        beginTransition();
      });
    }

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("loadeddata", handleLoadedData);
      video.removeEventListener("playing", markPlaying);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("ended", handleEnded);
      video.removeEventListener("error", handleError);
      if (playbackGuardTimerRef.current) {
        clearTimeout(playbackGuardTimerRef.current);
        playbackGuardTimerRef.current = null;
      }
    };
  }, [activeSrc, beginTransition, prefersReducedMotion]);

  // Ensure timers are cleared if unmounted early
  useEffect(() => {
    return () => {
      clearTimers();
      document.body.style.overflow = "";
    };
  }, [clearTimers]);

  if (prefersReducedMotion) return null;

  const isFading = phase !== "playing";
  const isRevealing = phase === "revealing";

  return (
    <div
      data-testid="responsive-intro"
      data-video-variant={videoVariant ?? "pending"}
      aria-label="REDLINE Cinematic Introduction"
      className={`fixed inset-0 z-50 h-dvh w-full overflow-hidden bg-background transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isRevealing ? "opacity-0 pointer-events-none" : "opacity-100"
      } ${isFading ? "pointer-events-none" : "pointer-events-auto"}`}
    >
      {activeSrc && (
        <video
          ref={videoRef}
          src={activeSrc}
          autoPlay
          muted
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-label="REDLINE Brand Introduction Video"
          className={`pointer-events-none size-full object-cover object-center select-none transition-opacity duration-500 ease-out ${
            isVideoReady && !isFading ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Subtle Skip Intro Control */}
      <button
        type="button"
        onClick={beginTransition}
        disabled={isFading}
        tabIndex={isFading ? -1 : 0}
        aria-hidden={isFading}
        aria-label="SKIP INTRO — Skip cinematic introduction"
        className={`group fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-20 flex items-center px-3.5 py-2 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.3em] text-bone/75 transition-all duration-300 hover:text-bone focus-visible:outline-none focus-visible:text-bone ${
          isFading ? "opacity-0" : "opacity-100"
        }`}
      >
        <span className="relative">
          SKIP INTRO
          <span
            className="absolute -bottom-1 left-0 h-px w-0 bg-red transition-all duration-300 ease-out group-hover:w-full group-focus-visible:w-full"
            aria-hidden="true"
          />
        </span>
      </button>
    </div>
  );
}
