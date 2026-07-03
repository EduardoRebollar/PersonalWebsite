'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { cn } from '@/lib/cn';
import { useSceneStore } from '@/stores/useSceneStore';
import { useInViewport } from '@/lib/useInViewport';

interface FlickeringGridProps {
  squareSize?: number;
  gridGap?: number;
  flickerChance?: number;
  color?: string;
  maxOpacity?: number;
  className?: string;
}

/**
 * Magic UI Flickering Grid — a canvas grid of squares that randomly flicker
 * their opacity, reading as graph-paper / plot axes behind a dark canvas.
 *
 * Source: https://magicui.design/docs/components/flickering-grid
 * Adaptations from upstream, to match this project's conventions:
 *   - `@/lib/utils` → `@/lib/cn`
 *   - returns null under reduced motion (mirrors BackgroundBeams; the static
 *     gradient backdrop remains)
 *   - the rAF loop pauses offscreen via `useInViewport` (the site-wide
 *     offscreen-pause convention) rather than upstream's bespoke observer
 *   - no canvas-size React state: sizing is read from the container and applied
 *     imperatively, avoiding the React Compiler `set-state-in-effect` lint error
 */
export const FlickeringGrid = React.memo(
  ({
    squareSize = 4,
    gridGap = 6,
    flickerChance = 0.3,
    color = '#FFFFFF',
    maxOpacity = 0.3,
    className,
  }: FlickeringGridProps) => {
    const reducedMotion = useSceneStore((s) => s.reducedMotion);
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    // Freeze the flicker loop while the field is scrolled out of view.
    const inView = useInViewport(containerRef);

    // Resolve the color once to an "rgba(r, g, b," prefix; per-square opacity is
    // appended in the draw loop. Falls back to white during SSR (no <canvas>).
    const rgbaPrefix = useMemo(() => {
      if (typeof document === 'undefined') return 'rgba(255, 255, 255,';
      const probe = document.createElement('canvas');
      probe.width = probe.height = 1;
      const ctx = probe.getContext('2d');
      if (!ctx) return 'rgba(255, 255, 255,';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data);
      return `rgba(${r}, ${g}, ${b},`;
    }, [color]);

    useEffect(() => {
      if (reducedMotion || !inView) return;
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let cols = 0;
      let rows = 0;
      let squares = new Float32Array(0);
      let dpr = 1;

      const setup = () => {
        dpr = window.devicePixelRatio || 1;
        const w = container.clientWidth;
        const h = container.clientHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        cols = Math.floor(w / (squareSize + gridGap));
        rows = Math.floor(h / (squareSize + gridGap));
        squares = new Float32Array(cols * rows);
        for (let i = 0; i < squares.length; i++) {
          squares[i] = Math.random() * maxOpacity;
        }
      };

      const draw = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < cols; i++) {
          for (let j = 0; j < rows; j++) {
            const opacity = squares[i * rows + j];
            ctx.fillStyle = `${rgbaPrefix}${opacity})`;
            ctx.fillRect(
              i * (squareSize + gridGap) * dpr,
              j * (squareSize + gridGap) * dpr,
              squareSize * dpr,
              squareSize * dpr,
            );
          }
        }
      };

      setup();

      const resizeObserver = new ResizeObserver(() => setup());
      resizeObserver.observe(container);

      let raf = 0;
      let last = performance.now();
      const loop = (now: number) => {
        const delta = (now - last) / 1000;
        last = now;
        for (let i = 0; i < squares.length; i++) {
          if (Math.random() < flickerChance * delta) {
            squares[i] = Math.random() * maxOpacity;
          }
        }
        draw();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);

      return () => {
        cancelAnimationFrame(raf);
        resizeObserver.disconnect();
      };
    }, [reducedMotion, inView, squareSize, gridGap, flickerChance, maxOpacity, rgbaPrefix]);

    if (reducedMotion) return null;

    return (
      <div ref={containerRef} className={cn('h-full w-full', className)}>
        <canvas ref={canvasRef} className="pointer-events-none block" />
      </div>
    );
  },
);

FlickeringGrid.displayName = 'FlickeringGrid';
