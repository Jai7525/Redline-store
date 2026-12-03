"use client";

import Image from "next/image";

interface HeroVideoProps {
  isBackgroundMode: boolean;
  posterSrc?: string;
}

/**
 * Atmospheric dark editorial backdrop behind HeroContent after the fullscreen
 * ResponsiveIntro completes, preserving the REDLINE aesthetic without
 * restarting or re-downloading the intro video during the session.
 */
export function HeroVideo({
  isBackgroundMode,
  posterSrc = "/REDLINE_Logo.webp",
}: HeroVideoProps) {
  return (
    <div className="absolute inset-0 size-full overflow-hidden bg-background">
      {/* Subtle Crimson Atmospheric Vignette & Brand Emblem Backdrop */}
      <div
        className="relative flex size-full items-center justify-center bg-surface"
        aria-hidden="true"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(200,16,46,0.16)_0%,rgba(8,8,8,0.88)_62%,#080808_100%)]" />
        <Image
          src={posterSrc}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-contain p-12 sm:p-20 lg:p-28 opacity-15 filter grayscale select-none"
        />
      </div>

      {/* Dark Atmospheric Overlay ensuring crisp foreground typography contrast */}
      <div
        className={`pointer-events-none absolute inset-0 bg-background/65 backdrop-brightness-75 transition-opacity duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isBackgroundMode ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      />

      {/* Bottom smooth fade into collection section */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/60 to-transparent transition-opacity duration-1000 ${
          isBackgroundMode ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      />
    </div>
  );
}
