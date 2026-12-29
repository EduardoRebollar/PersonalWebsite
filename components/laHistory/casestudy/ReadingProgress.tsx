'use client';

import { motion, useScroll } from 'motion/react';

/**
 * Thin teal scroll-progress bar pinned to the top of the viewport, tracking the
 * read position through the whole broadsheet. Scroll-linked transform (no rAF),
 * so it stays compositor-cheap. Hidden under reduced motion by the stylesheet, not
 * here: leaving it out in the browser alone would not match what the server drew.
 */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      aria-hidden="true"
      className="lah-cs-progress"
      style={{ scaleX: scrollYProgress }}
    />
  );
}
