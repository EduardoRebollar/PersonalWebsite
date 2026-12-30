'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { useSceneStore } from '@/stores/useSceneStore';
import { useInViewport } from '@/lib/useInViewport';

/**
 * ShootingStars — a single SVG streak that periodically launches from a random
 * screen edge and travels across the viewport, leaving a gradient trail.
 *
 * Source: Aceternity "Shooting Stars and Stars Background" (by Vijay Verma),
 * https://ui.aceternity.com/components/shooting-stars-and-stars-background.
 * The registry/docs source is gated, so this is reconstructed faithfully to the
 * documented prop API — diff against the official copy-paste if you re-pull it.
 * Adapted for this repo:
 * - `cn` imported from `@/lib/cn` (this project has no `@/lib/utils`).
 * - Gated on `useSceneStore.reducedMotion` (mirrors StarsBackground) and paused
 *   offscreen via `useInViewport`.
 * - Star colors default to the site's indigo/teal accents instead of the
 *   original purple/blue.
 * - Positions use viewport coords; the parent wrapper clips with overflow-hidden,
 *   so streaks read as crossing whatever part of the section is on screen.
 * - The streak is one <rect> moved straight in the DOM. The original kept it in
 *   React state, which re-rendered the component on every frame.
 */

interface ShootingStarsProps {
  minSpeed?: number;
  maxSpeed?: number;
  minDelay?: number;
  maxDelay?: number;
  starColor?: string;
  trailColor?: string;
  starWidth?: number;
  starHeight?: number;
  className?: string;
}

const getRandomStartPoint = () => {
  const side = Math.floor(Math.random() * 4);
  const offset = Math.random() * window.innerWidth;

  switch (side) {
    case 0:
      return { x: offset, y: 0, angle: 45 };
    case 1:
      return { x: window.innerWidth, y: offset, angle: 135 };
    case 2:
      return { x: offset, y: window.innerHeight, angle: 225 };
    case 3:
      return { x: 0, y: offset, angle: 315 };
    default:
      return { x: 0, y: 0, angle: 45 };
  }
};

export const ShootingStars: React.FC<ShootingStarsProps> = ({
  minSpeed = 12,
  maxSpeed = 32,
  minDelay = 5,
  maxDelay = 20,
  starColor = '#818cf8',
  trailColor = '#2dd4bf',
  starWidth = 8,
  starHeight = 1,
  className,
}) => {
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const svgRef = useRef<SVGSVGElement>(null);
  const streakRef = useRef<SVGRectElement>(null);
  // Pause spawning + travel while offscreen.
  const inView = useInViewport(svgRef);
  // Unique per instance so multiple <ShootingStars> don't share one gradient id.
  const gradientId = React.useId();

  useEffect(() => {
    const streak = streakRef.current;
    if (reducedMotion || !inView || !streak) return;

    let timer = 0;
    let frame = 0;

    const launch = () => {
      cancelAnimationFrame(frame);
      const { x: startX, y: startY, angle } = getRandomStartPoint();
      const maxX = window.innerWidth + 20;
      const maxY = window.innerHeight + 20;
      const speed = Math.random() * (maxSpeed - minSpeed) + minSpeed;
      const stepX = Math.cos((angle * Math.PI) / 180);
      const stepY = Math.sin((angle * Math.PI) / 180);
      let distance = 0;

      const draw = () => {
        const x = startX + stepX * distance;
        const y = startY + stepY * distance;
        if (x < -20 || x > maxX || y < -20 || y > maxY) {
          streak.style.display = 'none';
          return;
        }
        // The trail lengthens as the star travels.
        const width = starWidth * (1 + distance / 100);
        streak.setAttribute('x', String(x));
        streak.setAttribute('y', String(y));
        streak.setAttribute('width', String(width));
        streak.setAttribute(
          'transform',
          `rotate(${angle}, ${x + width / 2}, ${y + starHeight / 2})`,
        );
        streak.style.display = '';
        distance += speed;
        frame = requestAnimationFrame(draw);
      };
      draw();

      timer = window.setTimeout(launch, Math.random() * (maxDelay - minDelay) + minDelay);
    };

    // A random first wait, so the three instances don't all set off together.
    timer = window.setTimeout(launch, Math.random() * maxDelay);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      streak.style.display = 'none';
    };
  }, [minSpeed, maxSpeed, minDelay, maxDelay, starWidth, starHeight, reducedMotion, inView]);

  if (reducedMotion) return null;

  return (
    <svg ref={svgRef} className={cn('absolute inset-0 h-full w-full', className)}>
      <rect
        ref={streakRef}
        height={starHeight}
        fill={`url(#${gradientId})`}
        style={{ display: 'none' }}
      />
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={trailColor} stopOpacity={0} />
          <stop offset="100%" stopColor={starColor} stopOpacity={1} />
        </linearGradient>
      </defs>
    </svg>
  );
};
