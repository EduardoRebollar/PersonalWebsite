'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { cn } from '@/lib/cn';
import { useSceneStore } from '@/stores/useSceneStore';
import { useInViewport } from '@/lib/useInViewport';

interface ParticlesProps {
  className?: string;
  quantity?: number;
  size?: number;
  color?: string;
  /** per-particle drift speed range (px/frame) */
  minSpeed?: number;
  maxSpeed?: number;
  /** 0 = uniform vertical spread; higher concentrates particles toward the bottom */
  bottomBias?: number;
}

type Circle = {
  x: number;
  y: number;
  size: number;
  alpha: number;
  targetAlpha: number;
  dx: number;
  dy: number;
};

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const int = parseInt(h, 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

/** Phones and tablets get a lighter field: this share of the points, drawn at
    most once per LIGHT_FRAME_MS (just under two 60 Hz frames). */
const LIGHT_SCREEN = '(max-width: 1279.98px), (pointer: coarse)';
const LIGHT_SHARE = 0.4;
const LIGHT_FRAME_MS = 30;

/**
 * Particles — a canvas field of points that each drift on their own constant
 * velocity, reading as a live scatter cloud behind a dark canvas.
 *
 * Adapted from Magic UI Particles (https://magicui.design/docs/components/particles),
 * with the cursor-magnetism (parallax) removed in favor of pure autonomous
 * drift. Other adaptations to match this project's conventions:
 *   - `@/lib/utils` → `@/lib/cn`
 *   - returns null under reduced motion (mirrors the other backdrops; the static
 *     gradient backdrop remains)
 *   - the rAF loop pauses offscreen via `useInViewport` (the site-wide
 *     offscreen-pause convention) rather than running unconditionally
 *   - on phones and tablets: fewer points, at most 2x resolution, and about 30
 *     frames a second (each step covers more ground, so the drift speed is the same)
 *   - all mutable state (circles, canvas size) lives in effect-local vars — no
 *     React state in the loop, so the React Compiler `set-state-in-effect` rule
 *     stays happy
 */
export const Particles = React.memo(
  ({
    className,
    quantity = 100,
    size = 0.4,
    color = '#FFFFFF',
    minSpeed = 0.1,
    maxSpeed = 0.3,
    bottomBias = 0,
  }: ParticlesProps) => {
    const reducedMotion = useSceneStore((s) => s.reducedMotion);
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    // Freeze the field while it is scrolled out of view.
    const inView = useInViewport(containerRef);

    const rgb = useMemo(() => hexToRgb(color), [color]);

    useEffect(() => {
      if (reducedMotion || !inView) return;
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const light = window.matchMedia(LIGHT_SCREEN).matches;
      const count = light ? Math.round(quantity * LIGHT_SHARE) : quantity;
      const dpr = Math.min(window.devicePixelRatio || 1, light ? 2 : Infinity);
      const canvasSize = { w: 0, h: 0 };
      let circles: Circle[] = [];

      const resize = () => {
        canvasSize.w = container.offsetWidth;
        canvasSize.h = container.offsetHeight;
        canvas.width = canvasSize.w * dpr;
        canvas.height = canvasSize.h * dpr;
        canvas.style.width = `${canvasSize.w}px`;
        canvas.style.height = `${canvasSize.h}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const makeCircle = (): Circle => {
        // each particle drifts in a random direction at a steady speed
        const angle = Math.random() * Math.PI * 2;
        const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
        // exponent < 1 skews the uniform sample toward 1 (the bottom edge)
        const vertical = Math.pow(Math.random(), 1 / (1 + bottomBias));
        return {
          x: Math.floor(Math.random() * canvasSize.w),
          y: Math.floor(vertical * canvasSize.h),
          size: Math.floor(Math.random() * 2) + size,
          alpha: 0,
          targetAlpha: parseFloat((Math.random() * 0.6 + 0.1).toFixed(1)),
          dx: Math.cos(angle) * speed,
          dy: Math.sin(angle) * speed,
        };
      };

      const drawCircle = (c: Circle, update = false) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.size, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${c.alpha})`;
        ctx.fill();
        if (!update) circles.push(c);
      };

      const clear = () => ctx.clearRect(0, 0, canvas.width, canvas.height);

      const seed = () => {
        circles = [];
        for (let i = 0; i < count; i++) drawCircle(makeCircle());
      };

      const remap = (value: number, s1: number, e1: number, s2: number, e2: number) => {
        const out = ((value - s1) * (e2 - s2)) / (e1 - s1) + s2;
        return out > 0 ? out : 0;
      };

      let last = 0;
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        // how many 60ths of a second this frame stands for (always 1 on desktop)
        let step = 1;
        if (light) {
          const passed = now - last;
          if (passed < LIGHT_FRAME_MS) return;
          step = Math.min(passed / (1000 / 60), 3);
          last = now;
        }
        clear();
        circles.forEach((c, i) => {
          const edges = [
            c.x - c.size,
            canvasSize.w - c.x - c.size,
            c.y - c.size,
            canvasSize.h - c.y - c.size,
          ];
          const closest = Math.min(...edges);
          const fade = parseFloat(remap(closest, 0, 20, 0, 1).toFixed(2));
          if (fade > 1) {
            c.alpha += 0.02 * step;
            if (c.alpha > c.targetAlpha) c.alpha = c.targetAlpha;
          } else {
            c.alpha = c.targetAlpha * fade;
          }
          c.x += c.dx * step;
          c.y += c.dy * step;
          drawCircle(c, true);
          // respawn particles that drift off the canvas
          if (
            c.x < -c.size ||
            c.x > canvasSize.w + c.size ||
            c.y < -c.size ||
            c.y > canvasSize.h + c.size
          ) {
            circles.splice(i, 1);
            drawCircle(makeCircle());
          }
        });
      };

      resize();
      seed();
      let raf = requestAnimationFrame(tick);

      const resizeObserver = new ResizeObserver(() => {
        resize();
        seed();
      });
      resizeObserver.observe(container);

      return () => {
        cancelAnimationFrame(raf);
        resizeObserver.disconnect();
      };
    }, [reducedMotion, inView, quantity, size, minSpeed, maxSpeed, bottomBias, rgb]);

    if (reducedMotion) return null;

    return (
      <div ref={containerRef} className={cn('h-full w-full', className)}>
        <canvas ref={canvasRef} className="pointer-events-none block" />
      </div>
    );
  },
);

Particles.displayName = 'Particles';
