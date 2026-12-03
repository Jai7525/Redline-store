"use client";

import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import {
  ResponsiveIntro,
  type ResponsiveIntroHandle,
} from "./ResponsiveIntro";

export interface HeroVideoHandle {
  transitionToLoop: () => void;
}

interface HeroVideoProps {
  onOpeningEnded?: () => void;
  isBackgroundMode: boolean;
  posterSrc?: string;
}

export const HeroVideo = forwardRef<HeroVideoHandle, HeroVideoProps>(
  function HeroVideo(
    { onOpeningEnded, isBackgroundMode, posterSrc = "/REDLINE_Logo.webp" },
    ref
  ) {
    const responsiveIntroRef = useRef<ResponsiveIntroHandle>(null);
    const [hasError, setHasError] = useState(false);
    const [overlayFading, setOverlayFading] = useState(false);

    const transitionToLoop = useCallback(() => {
      setOverlayFading(true);
      responsiveIntroRef.current?.transitionToLoop();
    }, []);

    useImperativeHandle(ref, () => ({
      transitionToLoop,
    }));

    const handleOpeningEnded = useCallback(() => {
      setOverlayFading(true);
      onOpeningEnded?.();
    }, [onOpeningEnded]);

    const handlePlaybackError = useCallback(() => {
      setHasError(true);
      setOverlayFading(true);
      onOpeningEnded?.();
    }, [onOpeningEnded]);

    const isDarkOverlayActive = isBackgroundMode || overlayFading;

    return (
      <div className="absolute inset-0 size-full overflow-hidden bg-background">
        {/* Continuous Responsive Video Element - permanently muted, loops in Phase 2 */}
        {!hasError ? (
          <ResponsiveIntro
            ref={responsiveIntroRef}
            isBackgroundMode={isDarkOverlayActive}
            onOpeningEnded={handleOpeningEnded}
            onPlaybackError={handlePlaybackError}
          />
        ) : (
          <div className="relative flex size-full items-center justify-center bg-surface">
            <Image
              src={posterSrc}
              alt="REDLINE"
              fill
              priority
              sizes="100vw"
              className="object-contain p-12 opacity-25 filter grayscale"
            />
          </div>
        )}

        {/* Phase 2 Dark Black Overlay:
            Fades in smoothly after the intro, dimming the looping video to 60-70%
            darkness so it stays running as an atmospheric background while ensuring
            crisp typography readability. */}
        <div
          className={`pointer-events-none absolute inset-0 bg-background/70 backdrop-brightness-75 transition-opacity duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isDarkOverlayActive ? "opacity-100" : "opacity-0"
          }`}
          aria-hidden="true"
        />

        {/* Bottom smooth fade into collection section */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/60 to-transparent transition-opacity duration-1000 ${
            isDarkOverlayActive ? "opacity-100" : "opacity-0"
          }`}
          aria-hidden="true"
        />
      </div>
    );
  }
);
