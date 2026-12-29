'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  FRAME_MS,
  HEIGHT,
  WIDTH,
  createGame,
  fire,
  render,
  start,
  steer,
  tick,
  type Status,
} from './engine';

/**
 * Pac-Mania game surface: an 800×600 canvas (CSS-scaled to fit, pixelated)
 * driven by a fixed 25 fps tick inside requestAnimationFrame. The game state
 * is a mutable object in a ref, so the loop never re-renders React; only the
 * coarse `status` (title / playing / won / lost) is mirrored into state to
 * drive the HTML overlay.
 *
 * Keyboard: ← / → steer (Pac-Man keeps gliding, as in the original), Space
 * feeds an orange, Enter/Space starts or restarts. Touch: on-screen buttons.
 * The loop only runs while this component is mounted (i.e. the modal is open)
 * and rAF itself pauses in a background tab.
 */
export default function PacManiaGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(createGame());
  const [status, setStatus] = useState<Status>('title');

  const begin = useCallback(() => {
    start(stateRef.current);
    setStatus('playing');
  }, []);

  // Render + tick loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let shown: Status = stateRef.current.status;

    const loop = (now: number) => {
      // Cap the catch-up so a long stall (tab switch, breakpoint) can't
      // fast-forward the ghosts into Pac-Man.
      acc += Math.min(now - last, FRAME_MS * 5);
      last = now;
      const s = stateRef.current;
      while (acc >= FRAME_MS) {
        tick(s);
        acc -= FRAME_MS;
      }
      render(ctx, s);
      if (s.status !== shown) {
        shown = s.status;
        setStatus(s.status);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Keyboard input — window-level so it works wherever focus sits in the modal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = stateRef.current;
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          steer(s, -1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          steer(s, 1);
          break;
        case ' ':
        case 'Enter':
          e.preventDefault();
          if (s.status === 'playing') {
            if (e.key === ' ') fire(s);
          } else if (!e.repeat) {
            begin();
          }
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [begin]);

  // Pointer-down (not click) so touch input lands with no tap delay.
  const steerLeft = (e: ReactPointerEvent) => {
    e.preventDefault();
    steer(stateRef.current, -1);
  };
  const steerRight = (e: ReactPointerEvent) => {
    e.preventDefault();
    steer(stateRef.current, 1);
  };
  const feed = (e: ReactPointerEvent) => {
    e.preventDefault();
    fire(stateRef.current);
  };

  const overlay =
    status === 'title'
      ? { title: 'Pac-Mania', cta: 'Start' }
      : status === 'won'
        ? { title: null, cta: 'Play again' }
        : status === 'lost'
          ? { title: null, cta: 'Try again' }
          : null;

  return (
    // The `pm-*` classes (globals.css) move the pad beside the field on a phone held
    // sideways.
    <div className="pm flex w-full flex-col items-center gap-4">
      {/* The canvas and the title card share one grid cell, so on a small phone the
          box grows to fit the card instead of cutting it off. */}
      <div className="pm-screen relative grid w-full overflow-hidden rounded-xl border border-white/10 bg-black shadow-[0_24px_80px_-24px_rgba(0,0,0,0.9)]">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="col-start-1 row-start-1 block w-full self-center [image-rendering:pixelated]"
          style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
          aria-label="Pac-Mania game screen"
          role="img"
        />

        {overlay?.title ? (
          // Title screen: the ghost fleet stays visible behind a heavy scrim,
          // and the copy sits on its own solid card so it never competes with
          // the sprites (it used to run straight across the ghost rows).
          <div className="relative col-start-1 row-start-1 flex items-center justify-center bg-black/80 p-3 md:p-4">
            <div
              className="flex max-w-xl flex-col items-center gap-4 rounded-2xl border border-white/15 px-5 py-5 text-center shadow-[0_18px_60px_-20px_rgba(0,0,0,0.9)] md:gap-5 md:px-9 md:py-8"
              style={{ backgroundColor: '#0d0d12' }}
            >
              <p className="font-mono text-2xl tracking-[0.2em] text-[#fcd34d] uppercase md:text-4xl">
                {overlay.title}
              </p>
              {/* Explicit inline colour (as in Lightbox's caption) so no theme
                  token or inherited rule can darken it. */}
              <p
                className="text-base leading-normal font-medium md:leading-relaxed"
                style={{ color: '#f5f5f5' }}
              >
                The ghosts are allergic to oranges. Pac-Man is allergic to strawberries.
                <br />
                Clear all three waves before they reach the bottom.
              </p>
              <button
                type="button"
                onClick={begin}
                className="rounded-full bg-[#fcd34d] px-6 py-2.5 font-mono text-xs tracking-[0.12em] text-black uppercase transition-transform hover:-translate-y-0.5 max-xl:min-h-11"
              >
                {overlay.cta}
                <span className="ml-2 hidden opacity-60 md:pointer-fine:inline">· Enter</span>
              </button>
            </div>
          </div>
        ) : overlay ? (
          <div className="absolute inset-x-0 bottom-[6%] flex justify-center">
            <button
              type="button"
              onClick={begin}
              className="rounded-full bg-[#fcd34d] px-6 py-2.5 font-mono text-xs tracking-[0.12em] text-black uppercase transition-transform hover:-translate-y-0.5 max-xl:min-h-11"
            >
              {overlay.cta}
              <span className="ml-2 hidden opacity-60 md:pointer-fine:inline">· Enter</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Controls legend (pointer devices) + on-screen pad (touch). */}
      <p
        className="hidden font-mono text-[12px] tracking-[0.12em] uppercase md:pointer-fine:block xl:text-[11px]"
        style={{ color: '#d4d4d4' }}
      >
        ← → steer &nbsp;·&nbsp; Space feed an orange &nbsp;·&nbsp; Esc close
      </p>
      <div className="pm-pad flex w-full touch-none items-center justify-between gap-3 select-none md:pointer-fine:hidden">
        <div className="pm-steer flex touch-none gap-3">
          <button
            type="button"
            aria-label="Steer left"
            onPointerDown={steerLeft}
            className="grid h-14 w-14 place-items-center rounded-full border border-white/20 bg-white/10 text-white active:bg-white/25"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            aria-label="Steer right"
            onPointerDown={steerRight}
            className="grid h-14 w-14 place-items-center rounded-full border border-white/20 bg-white/10 text-white active:bg-white/25"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
        <button
          type="button"
          onPointerDown={feed}
          className="pm-feed min-h-14 touch-none rounded-full bg-[#fb923c] px-7 font-mono text-xs tracking-[0.12em] text-black uppercase active:opacity-80"
        >
          Feed orange
        </button>
      </div>
    </div>
  );
}
