"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

const DEFAULT_DESKTOP_MP4 = "/videos/redline-desktop-intro.mp4";
const DEFAULT_DESKTOP_WEBM = "/videos/redline-desktop-intro.webm";
const DEFAULT_MOBILE_MP4 = "/videos/redline-mobile-intro.mp4";
const DEFAULT_MOBILE_WEBM = "/videos/redline-mobile-intro.webm";

/**
 * Selects the 9:16 portrait video for mobile devices and portrait tablets
 * (up to 1024px wide when height >= width), and the 16:9 landscape video
 * for desktop and landscape viewports.
 */
const MOBILE_PORTRAIT_MEDIA_QUERY =
  "(max-width: 1024px) and (orientation: portrait)";

type VideoVariant = "desktop" | "mobile";

export interface ResponsiveIntroHandle {
  transitionToLoop: () => void;
}

export interface ResponsiveIntroProps {
  isBackgroundMode: boolean;
  onOpeningEnded?: () => void;
  onPlaybackError?: () => void;
  desktopSrc?: string;
  desktopWebmSrc?: string;
  mobileSrc?: string;
  mobileWebmSrc?: string;
}

export const ResponsiveIntro = forwardRef<
  ResponsiveIntroHandle,
  ResponsiveIntroProps
>(function ResponsiveIntro(
  {
    isBackgroundMode,
    onOpeningEnded,
    onPlaybackError,
    desktopSrc = DEFAULT_DESKTOP_MP4,
    desktopWebmSrc = DEFAULT_DESKTOP_WEBM,
    mobileSrc = DEFAULT_MOBILE_MP4,
    mobileWebmSrc = DEFAULT_MOBILE_WEBM,
  },
  ref
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const openingEndedRef = useRef(false);
  const hasStartedPlaybackRef = useRef(false);
  const lastPlaybackTimeRef = useRef(0);
  const hasInitializedVariantRef = useRef(false);
  const isBackgroundModeRef = useRef(isBackgroundMode);
  const playbackGuardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const [videoVariant, setVideoVariant] = useState<VideoVariant | null>(null);
  const [isVideoReady, setIsVideoReady] = useState(false);

  useEffect(() => {
    isBackgroundModeRef.current = isBackgroundMode;
  }, [isBackgroundMode]);

  const transitionToLoop = useCallback(() => {
    openingEndedRef.current = true;
    const video = videoRef.current;
    if (!video) return;

    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.loop = true;

    if (video.ended || video.paused || video.currentTime === 0) {
      video.currentTime = 0;
    }

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Autoplay fallback
      });
    }
  }, []);

  useImperativeHandle(ref, () => ({
    transitionToLoop,
  }));

  const handlePhaseOneEnd = useCallback(() => {
    if (!openingEndedRef.current) {
      openingEndedRef.current = true;
      transitionToLoop();
      onOpeningEnded?.();
    }
  }, [onOpeningEnded, transitionToLoop]);

  // Select strictly one responsive source set on the client and listen for orientation changes
  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (!videoVariant) return;
    const video = videoRef.current;
    if (!video) return;

    const isOrientationSwitch = hasInitializedVariantRef.current;
    hasInitializedVariantRef.current = true;
    hasStartedPlaybackRef.current = false;

    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.controls = false;
    video.loop = isBackgroundModeRef.current || openingEndedRef.current;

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
      if (!isBackgroundModeRef.current && !openingEndedRef.current) {
        handlePhaseOneEnd();
      }
    };

    const handleError = () => {
      onPlaybackError?.();
      handlePhaseOneEnd();
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("loadeddata", handleLoadedData);
    video.addEventListener("playing", markPlaying);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("ended", handleEnded);
    video.addEventListener("error", handleError);

    playbackGuardTimerRef.current = setTimeout(() => {
      if (!hasStartedPlaybackRef.current && !openingEndedRef.current) {
        handlePhaseOneEnd();
      }
    }, 7000);

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        if (!openingEndedRef.current) {
          handlePhaseOneEnd();
        }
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
  }, [videoVariant, handlePhaseOneEnd, onPlaybackError]);

  const activeWebmSrc = videoVariant === "mobile" ? mobileWebmSrc : desktopWebmSrc;
  const activeMp4Src = videoVariant === "mobile" ? mobileSrc : desktopSrc;

  return (
    <div
      data-testid="responsive-intro"
      data-video-variant={videoVariant ?? "pending"}
      data-intro-phase={isBackgroundMode ? "background" : "film"}
      className="size-full bg-background"
    >
      {videoVariant && (
        <video
          key={videoVariant}
          ref={videoRef}
          autoPlay
          muted
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-label="REDLINE Hero Video"
          className={`pointer-events-none size-full object-cover object-center select-none transition-opacity duration-500 ease-out ${
            isVideoReady ? "opacity-100" : "opacity-0"
          }`}
        >
          <source src={activeWebmSrc} type="video/webm" />
          <source src={activeMp4Src} type="video/mp4" />
        </video>
      )}
    </div>
  );
});
