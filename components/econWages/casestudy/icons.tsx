/* Inline SVG icons for the AI & Developer Wages broadsheet, ported from
   design-source/econ-wages/ew-shared.jsx. Pure presentational — no client JS. */

type IconProps = { s?: number };

export function ExtArrow({ s = 14 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 7h10v10M7 17L17 7" />
    </svg>
  );
}

export function PaperIcon({ s = 15 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 2h7l5 5v15H6z" />
      <path d="M13 2v5h5M9 13h6M9 17h6" />
    </svg>
  );
}

export function SlidesIcon({ s = 15 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="13" rx="1.5" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

/* --- bento watermark glyphs (rendered faint in each tile's corner) --- */

const glyph = (s: number) =>
  ({
    viewBox: '0 0 24 24',
    width: s,
    height: s,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }) as const;

export function TrendUpIcon({ s = 40 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M17 7h4v4" />
    </svg>
  );
}

export function TrendDownIcon({ s = 40 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <path d="M3 7l6 6 4-4 8 8" />
      <path d="M17 17h4v-4" />
    </svg>
  );
}

export function UsersIcon({ s = 22 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function SparklesIcon({ s = 22 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
      <path d="M19 3v4M21 5h-4M6 18v3M7.5 19.5h-3" />
    </svg>
  );
}

export function ClockIcon({ s = 22 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function GlobeIcon({ s = 22 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.5 3.8 5.6 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.6-3.8-9s1.3-6.5 3.8-9z" />
    </svg>
  );
}

export function CalendarIcon({ s = 22 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
      <path d="M12 13v4M10 15h4" />
    </svg>
  );
}

/* Substitute — two arrows swapping one thing for another */
export function SwapIcon({ s = 22 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <path d="M4 8h13M13 4l4 4-4 4" />
      <path d="M20 16H7M11 12l-4 4 4 4" />
    </svg>
  );
}

/* Complement — a plus, two effects adding together */
export function PlusIcon({ s = 22 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

/* The verdict — a settled check */
export function SealCheckIcon({ s = 22 }: IconProps) {
  return (
    <svg {...glyph(s)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12l2.5 2.5L16 9" />
    </svg>
  );
}

/* The Finding pivot — an arrow turning the corner from the result into the
   explanation (used by the "The turn" divider) */
export function TurnArrow({ s = 20 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 5h7a4 4 0 0 1 4 4v8" />
      <path d="M11 13l4 4 4-4" />
    </svg>
  );
}
