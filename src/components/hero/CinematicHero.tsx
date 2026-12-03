"use client";

import { useState, useCallback } from "react";
import { useReducedMotion } from "framer-motion";
import { ResponsiveIntro } from "./ResponsiveIntro";
import { HeroVideo } from "./HeroVideo";
import { HeroContent } from "./HeroContent";
import { HeroNavigation } from "./HeroNavigation";

interface CinematicHeroProps {
  onOpenWishlist?: () => void;
}

export function CinematicHero({ onOpenWishlist }: CinematicHeroProps) {
  const prefersReduced = useReducedMotion();
  const prefersReducedMotion = Boolean(prefersReduced);

  const [isHomepageRevealed, setIsHomepageRevealed] = useState(false);
  const [introCompleted, setIntroCompleted] = useState(false);

  const handleTransitionStart = useCallback(() => {
    setIsHomepageRevealed(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIsHomepageRevealed(true);
    setIntroCompleted(true);
  }, []);

  const isContentRevealed = isHomepageRevealed || prefersReducedMotion;
  const shouldRenderIntro = !introCompleted && !prefersReducedMotion;

  return (
    <section id="hero" className="relative min-h-dvh w-full overflow-hidden bg-background">
      {/* Fullscreen Responsive Video Intro (plays once per page load/refresh) */}
      {shouldRenderIntro && (
        <ResponsiveIntro
          onTransitionStart={handleTransitionStart}
          onComplete={handleIntroComplete}
          prefersReducedMotion={prefersReducedMotion}
        />
      )}

      {/* Top Navigation */}
      <HeroNavigation
        isVisible={isContentRevealed}
        prefersReducedMotion={prefersReducedMotion}
        onOpenWishlist={onOpenWishlist}
      />

      {/* Atmospheric Hero Backdrop */}
      <HeroVideo isBackgroundMode={isContentRevealed} />

      {/* Hero Content */}
      <HeroContent
        isVisible={isContentRevealed}
        prefersReducedMotion={prefersReducedMotion}
      />
    </section>
  );
}
