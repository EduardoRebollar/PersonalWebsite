import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { PlanetShape, type PlanetKind } from '@/components/ui/backgrounds/PlanetShape';
import { RippleLink } from '@/components/ui/cta/RippleLink';
import { Container } from '@/components/ui/primitives/Container';
import { Eyebrow } from '@/components/ui/primitives/Eyebrow';

/**
 * The 404 page, for any address the site doesn't have. The hero's four fields orbit
 * again, but nothing is in the middle: their rings are the zero of the 404. Each of
 * the four links carries the shape of one body, which lights up with it.
 *
 * Next sends this page and any client component it uses with EVERY page of the site, so
 * keep it small: no canvas, no `motion`, only markup and CSS (not-found.css, which is part
 * of globals.css).
 */

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'There is no page at this address.',
  // Left out, these would be the homepage's, from the root layout.
  robots: { index: false },
  alternates: { canonical: null },
};

type Way = {
  label: string;
  href: string;
  kind: PlanetKind;
  size: number;
  color: string;
  /** The body's ring, as half its width and height in the zero's 200 × 260 box. */
  ring: [rx: number, ry: number];
  /** Seconds per lap. A minus sign goes the other way round. */
  lap: number;
  /** Where on the ring it starts, in turns. */
  start: number;
};

const INDIGO = 'var(--primary)';
const TEAL = 'var(--secondary)';

/**
 * Innermost ring first. The rings sit further apart at the sides, like the thick and
 * thin strokes of a printed zero.
 *
 * Home is `/#hero`, not `/`: Next reloads the whole page on the way out of a 404, and a
 * fresh load of `/` plays the intro.
 */
const WAYS: Way[] = [
  { label: 'Home', href: '/#hero', kind: 'double', size: 7, color: INDIGO, ring: [55, 112], lap: 30, start: 0.9 },
  { label: 'About', href: '/#about', kind: 'crosshair', size: 4, color: TEAL, ring: [66, 116], lap: -16, start: 0.34 },
  { label: 'Work', href: '/#work', kind: 'diamond', size: 5, color: INDIGO, ring: [77, 120], lap: 21, start: 0.6 },
  { label: 'Contact', href: '/#contact', kind: 'dot', size: 3, color: INDIGO, ring: [88, 124], lap: -38, start: 0.87 },
];

function OrbitZero() {
  return (
    <span className="nf-zero">
      <svg viewBox="0 0 200 260" className="nf-rings">
        {WAYS.map(({ label, color, ring: [rx, ry] }) => (
          <ellipse key={label} cx={100} cy={130} rx={rx} ry={ry} pathLength={1} style={{ stroke: color }} />
        ))}
      </svg>
      {WAYS.map(({ label, kind, size, color, ring: [rx, ry], lap, start }) => (
        <span
          key={label}
          className="nf-body"
          style={
            {
              '--rx': `${rx / 2}cqw`,
              '--ry': `${(Math.sign(lap) * ry) / 2.6}cqh`,
              '--lap': `${Math.abs(lap)}s`,
              '--start': start,
            } as CSSProperties
          }
        >
          <span>
            <svg viewBox="-20 -20 40 40">
              <circle className="nf-halo" r={size * 2.8} style={{ fill: color }} />
              <PlanetShape kind={kind} size={size} color={color} />
            </svg>
          </span>
        </span>
      ))}
    </span>
  );
}

export default function NotFound() {
  return (
    <section
      aria-labelledby="nf-heading"
      className="nf relative flex min-h-svh items-center justify-center overflow-hidden"
    >
      <div aria-hidden="true" className="nf-sky" />

      <Container className="nf-stack relative flex flex-col items-center text-center">
        <Eyebrow dot className="text-[12px] xl:text-[9px]">
          Page not found
        </Eyebrow>

        <h1 id="nf-heading" className="font-display text-fg">
          <span className="sr-only">404, page not found</span>
          <span aria-hidden="true" className="nf-code">
            <span className="nf-four">4</span>
            <OrbitZero />
            <span className="nf-four">4</span>
          </span>
        </h1>

        <div className="flex flex-col gap-3">
          {/* Answers the hero's "Four Fields — One Intersection." */}
          {/* Not `md:text-base`: this theme also has a color called "base", which is black. */}
          <p className="text-[0.9rem] leading-relaxed text-balance text-white md:text-[1rem]">
            <span className="accent-glow text-accent">Four</span> Fields —{' '}
            <span className="accent-glow text-accent">Zero</span> Pages —{' '}
            <span className="accent-glow text-accent">Four</span> Ways Back.
          </p>
          <p className="text-base leading-snug text-balance text-fg-mute">
            There&rsquo;s no page at this address. The link may be old or mistyped.
          </p>
        </div>

        <nav aria-label="Ways back">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {WAYS.map(({ label, href, kind, size, color }) => (
              <li key={label}>
                <RippleLink
                  href={href}
                  internal
                  prefetch={false}
                  className="flex min-h-11 items-center justify-center gap-2.5 rounded-full border border-hairline bg-surface/50 py-2 pr-5 pl-4 font-mono text-[12px] tracking-[0.18em] text-fg uppercase transition-colors hover:border-accent/60 hover:bg-surface hover:text-accent focus-visible:border-accent focus-visible:text-accent xl:text-[10px]"
                >
                  <svg aria-hidden="true" viewBox="-16 -16 32 32" className="h-5 w-5 shrink-0">
                    <PlanetShape kind={kind} size={size} color={color} />
                  </svg>
                  {label}
                </RippleLink>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </section>
  );
}
