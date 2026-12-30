'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { isTouchScreen } from '@/lib/device';
import { routeState } from '@/lib/routeState';
import { useInViewport } from '@/lib/useInViewport';
import { VerticalCutReveal } from '@/components/ui/vertical-cut-reveal';
import { ShimmerText } from './ShimmerText';

// Shared spring for the cover's word reveal; per-element `delay` cascades them
// (title first word → rest → kicker → hint) as the page fades up.
const REVEAL_SPRING = { type: 'spring', stiffness: 190, damping: 22 } as const;

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// Keys that advance past the cover for keyboard users (the scroll-hijack
// otherwise traps them — Arrow/PageDown fire `scroll`, which we reset to top).
const ADVANCE_KEYS = new Set(['ArrowDown', 'PageDown', 'End', 'Enter', ' ', 'Spacebar']);
/** These also press whatever has focus, so a focused link or button keeps them. */
const PRESS_KEYS = new Set(['Enter', ' ', 'Spacebar']);

const SMALL = '(max-width: 1279.98px)';
const PHONE = '(max-width: 767.98px) and (max-aspect-ratio: 3/4)';
/** Upright screens get the still cropped tall: a wide one would only show its middle. */
const UPRIGHT = `${SMALL} and (max-aspect-ratio: 3/4)`;

export type CoverMedia = {
  /** Full-bleed still behind the frame. */
  still: string;
  /** Shown in the frame until the video plays (and if the phone blocks autoplay). */
  poster: string;
  video: string;
};

type Props = {
  /** The same footage at three sizes: desktop, tablet (wide) and phone (cropped tall). */
  media: { desktop: CoverMedia; tablet: CoverMedia; phone: CoverMedia };
  /** Cover title; first word + the rest slide apart on scroll. */
  title: string;
  /** Small mono kicker inside the media frame. */
  kicker: string;
  /** Mono scroll prompt inside the media frame. */
  scrollToExpand: string;
};

function pickVideo(media: Props['media']): string {
  if (window.matchMedia(PHONE).matches) return media.phone.video;
  if (window.matchMedia(SMALL).matches || isTouchScreen()) return media.tablet.video;
  return media.desktop.video;
}

/**
 * Cinematic scroll-to-expand cover for the LA History case study (above the
 * broadsheet nameplate). Scrolling grows the video to fill the screen, then
 * releases the page into the article.
 *
 * The server draws the cover exactly as it looks before the first scroll, so
 * nothing moves when the script arrives. The video (once the page has loaded) and
 * the scroll hijack start only when motion is allowed; for reduced motion the stylesheet turns the same
 * markup into a plain framed still.
 */
export function ScrollExpandCover({ media, title, kicker, scrollToExpand }: Props) {
  const firstWord = title.split(' ')[0];
  const restOfTitle = title.split(' ').slice(1).join(' ');

  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const inView = useInViewport(sectionRef);

  // Lazy-init from the current width — avoids a setState in the effect body.
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Play only while the cover is on screen. A phone in low-power mode refuses to
  // play; the still behind the video simply stays.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (inView) {
      video.muted = true;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [inView, videoSrc]);

  useIsoLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // The still is the video's first frame, so nothing is missing while it waits for the
    // rest of the page. On a slow phone the two used to compete for the connection.
    const startVideo = () => setVideoSrc(pickVideo(media));
    if (document.readyState === 'complete') startVideo();
    else window.addEventListener('load', startVideo, { once: true });

    let progress = 0;
    let expanded = false;
    let lastTouchY: number | null = null;

    const moveTo = (next: number) => {
      progress = Math.min(Math.max(next, 0), 1);
      if (progress >= 1) expanded = true;
      setScrollProgress(progress);
    };

    if (routeState.spaNavigated) {
      // Arrived via an in-app navigation (e.g. from the homepage's Work section,
      // which is scrolled far down). RouteTransition scrolls the new page to the
      // top, but in a `useEffect` that runs *after* this layout effect — so the
      // stale scroll position is still in place right now. Reset to the top and
      // start the cover collapsed; trusting the leftover `scrollY` here would snap
      // it straight to fully-expanded and fade out the still.
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    } else if (window.scrollY > 5) {
      // Fresh document load. A non-zero scroll position means a genuine reload /
      // restore deep in the article — the reader was already past the cover, so
      // skip the hijack (otherwise `onScroll` yanks them back to the top and traps
      // them until they replay the expand animation).
      moveTo(1);
    }

    const onWheel = (e: WheelEvent) => {
      if (expanded && e.deltaY < 0 && window.scrollY <= 5) {
        expanded = false;
        e.preventDefault();
      } else if (!expanded) {
        e.preventDefault();
        moveTo(progress + e.deltaY * 0.0009);
      }
    };

    // Touches are heard on the cover alone. On the window they would make the phone
    // wait for this script on every swipe through the article.
    const onTouchStart = (e: TouchEvent) => {
      lastTouchY = e.touches.length === 1 ? (e.touches[0]?.clientY ?? null) : null;
    };

    const onTouchMove = (e: TouchEvent) => {
      // Two fingers are a pinch: leave it to the browser.
      if (lastTouchY === null || e.touches.length !== 1) return;
      const touchY = e.touches[0]?.clientY ?? lastTouchY;
      const deltaY = lastTouchY - touchY;
      if (expanded) {
        if (deltaY < -20 && window.scrollY <= 5) {
          expanded = false;
          e.preventDefault();
        }
        return;
      }
      // Nothing to shrink yet, so pulling down stays the browser's (refresh).
      if (progress === 0 && deltaY < 0) return;
      e.preventDefault();
      // Higher sensitivity when dragging back up than down.
      moveTo(progress + deltaY * (deltaY < 0 ? 0.008 : 0.005));
      lastTouchY = touchY;
    };

    const onTouchEnd = () => {
      lastTouchY = null;
    };

    const onScroll = () => {
      if (expanded) return;
      // The hijack pins the page at the top, so a non-trivial scrollY here means
      // the browser restored a deep position after reload — release into the
      // article instead of snapping back to the cover.
      if (window.scrollY > 5) {
        moveTo(1);
        return;
      }
      window.scrollTo(0, 0);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (expanded || !ADVANCE_KEYS.has(e.key)) return;
      const onControl = e.target instanceof Element && e.target.closest('a, button, input');
      if (onControl && PRESS_KEYS.has(e.key)) return;
      e.preventDefault();
      moveTo(1);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    section.addEventListener('touchstart', onTouchStart, { passive: true });
    section.addEventListener('touchmove', onTouchMove, { passive: false });
    section.addEventListener('touchend', onTouchEnd);
    section.addEventListener('touchcancel', onTouchEnd);
    window.addEventListener('scroll', onScroll);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('load', startVideo);
      window.removeEventListener('wheel', onWheel);
      section.removeEventListener('touchstart', onTouchStart);
      section.removeEventListener('touchmove', onTouchMove);
      section.removeEventListener('touchend', onTouchEnd);
      section.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [media]);

  const mediaWidth = 300 + scrollProgress * (isMobile ? 650 : 1250);
  const mediaHeight = 400 + scrollProgress * (isMobile ? 200 : 400);
  const textTranslateX = scrollProgress * (isMobile ? 180 : 150);

  return (
    <section
      ref={sectionRef}
      className="bs-cover"
      aria-label={title}
      data-offscreen={inView ? undefined : ''}
    >
      <motion.div
        className="bs-cover-bg"
        aria-hidden="true"
        initial={false}
        animate={{ opacity: 1 - scrollProgress }}
        transition={{ duration: 0.1 }}
      >
        <picture>
          <source media={UPRIGHT} srcSet={media.phone.still} />
          <source media={SMALL} srcSet={media.tablet.still} />
          <img src={media.desktop.still} alt="" loading="eager" decoding="async" />
        </picture>
      </motion.div>

      <div className="bs-cover-stage">
        <div
          className="bs-cover-media"
          style={{
            width: `${mediaWidth}px`,
            height: `${mediaHeight}px`,
            maxWidth: '95vw',
            maxHeight: '85vh',
          }}
        >
          <picture className="bs-cover-poster">
            <source media={PHONE} srcSet={media.phone.poster} />
            <source media={SMALL} srcSet={media.tablet.poster} />
            <img
              src={media.desktop.poster}
              alt=""
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          </picture>
          {videoSrc && (
            <video
              ref={videoRef}
              src={videoSrc}
              muted
              loop
              playsInline
              preload="none"
              controls={false}
              disablePictureInPicture
            />
          )}
          <motion.div
            className="bs-cover-mediascrim"
            initial={false}
            animate={{ opacity: 0.5 - scrollProgress * 0.3 }}
            transition={{ duration: 0.2 }}
          />
          <div className="bs-cover-meta">
            <p
              className="bs-cover-kicker"
              style={{ transform: `translateX(-${textTranslateX}vw)` }}
            >
              <VerticalCutReveal
                splitBy="words"
                containerClassName="inline-flex justify-center"
                transition={{ ...REVEAL_SPRING, delay: 0.4 }}
              >
                {kicker}
              </VerticalCutReveal>
            </p>
            <p className="bs-cover-hint" style={{ transform: `translateX(${textTranslateX}vw)` }}>
              <ShimmerText duration={2.6}>{scrollToExpand}</ShimmerText>
            </p>
            <span
              className="bs-cover-arrow"
              aria-hidden="true"
              style={{ opacity: 1 - scrollProgress }}
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 5v14M5 12l7 7 7-7" />
              </svg>
            </span>
          </div>
        </div>

        {/* Not headings: the nameplate below carries the page's h1. */}
        <div className="bs-cover-titles">
          <p style={{ transform: `translateX(-${textTranslateX}vw)` }}>
            <VerticalCutReveal
              splitBy="words"
              containerClassName="inline-flex justify-center"
              wordLevelClassName="pb-[0.14em] -mb-[0.14em]"
              transition={{ ...REVEAL_SPRING, delay: 0 }}
            >
              {firstWord}
            </VerticalCutReveal>
          </p>
          {restOfTitle && (
            <p style={{ transform: `translateX(${textTranslateX}vw)` }}>
              <VerticalCutReveal
                splitBy="words"
                containerClassName="inline-flex justify-center"
                wordLevelClassName="pb-[0.14em] -mb-[0.14em]"
                transition={{ ...REVEAL_SPRING, delay: 0.2 }}
              >
                {restOfTitle}
              </VerticalCutReveal>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
