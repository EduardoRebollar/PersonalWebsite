import type { MouseEvent } from 'react';
import { cn } from '@/lib/cn';
import {
  companyName,
  groupScore,
  isGloomy,
  isHit,
  isSingle,
  machine,
  rackGroups,
  records,
  weekLabel,
  type View,
} from '@/content/data/redditSentiment/caseStudy';

/* ---- Geometry (SVG units) --------------------------------------------------- */

/** The drawing is 1160 wide, or 640 under 1000px, where the text panel moves below it. */
export const drawingWidth = (narrow: boolean): number => (narrow ? 640 : 1160);
/** The narrow drawing stops at the shelf: its group scores are text under it.
    `.rs-mech > svg` in casestudy.css reserves the same shape before the script runs. */
const drawingHeight = (narrow: boolean): number => (narrow ? 520 : 590);

/** Platter centre and radius. The record (175) and its label (66) sit on it. */
export const PLATTER = { x: 270, y: 215, r: 194 } as const;
/** Tone-arm pivot. The arm rests at 85° and plays at 110°. */
export const ARM_PIVOT = { x: 492, y: 70 } as const;
export const ARM_REST = 85;
/** Top of the rack slabs. */
export const RACK_Y = 450;
/** A press between these heights picks a slab. */
const RACK_HIT = { top: 420, bottom: 520 } as const;

/* ---- Colors ------------------------------------------------------------------- */

const SLAB = { unplayed: '#9a9aa8', hit: '#ffc445', flop: '#3f63c9' } as const;
/** Vinyl, grooves and the sliver of shine. A hit turns the record gold. */
const VINYL = {
  plain: { fill: '#121217', groove: '#4b4b57', shine: 0.13 },
  gold: { fill: '#e3a21a', groove: '#a06c00', shine: 0.42 },
} as const;

/** Grooves: every fourth ring is heavier. */
const GROOVES = [80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168] as const;

/* ---- Turntable ----------------------------------------------------------------- */

type TurntableProps = {
  view: View;
  /** The record on the platter (its slab is hidden in the rack). */
  at: number;
  played: ReadonlySet<number>;
  narrow: boolean;
  /** The record shows gold once it's told as a hit. */
  gold: boolean;
  onPick: (i: number) => void;
};

/**
 * The record player and the rack: a platter with the record on it, a tone
 * arm, and one upright slab per record, sorted from gloomiest to happiest.
 * Played slabs turn gold (hits, which pop up) or blue (flops). Pressing a slab
 * loads that record. Group names and their scores sit under the rack: in the
 * drawing on wide screens, as page text (`.rs-groups`) under 1000px, where the
 * drawing gets too small to read them.
 *
 * The record and the arm are drawn at rest, lying flat and lifted; from then
 * on the JukeboxEngine owns their `transform`s (`data-fly`, `data-spin`,
 * `data-arm`) and the slabs' opacity while a record is out (`data-eg`).
 */
export function Turntable({ view, at, played, narrow, gold, onPick }: TurntableProps) {
  const list = records(view);
  const count = list.length;
  const width = drawingWidth(narrow);
  const pitch = width / count;
  const lp = view === 'quarter';
  const play = list[at] ?? list[0]!;
  const name = companyName[play.ticker];
  const vinyl = gold ? VINYL.gold : VINYL.plain;
  // Shorter names print bigger on the label.
  const labelSize = name.length > 11 ? 19 : name.length > 8 ? 25 : 31;
  // On phones a long name takes two lines instead ("Bank of / America").
  const cut = name.length > 11 ? name.lastIndexOf(' ') : -1;
  // LP tickers under each slab push the group names down, on wide drawings only.
  const drop = lp && !narrow ? 14 : 0;

  const groups = rackGroups[view].map(({ from, to, name: group }) => {
    let hits = 0;
    let heard = 0;
    for (let i = from; i < to; i++) {
      if (!played.has(i)) continue;
      heard += 1;
      if (isHit(list[i]!)) hits += 1;
    }
    return { from, to, group, heard, score: groupScore(hits, heard, to - from) };
  });

  // A click, not a pointerdown: swiping the page past the rack isn't a pick.
  const pick = (e: MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const k = width / box.width;
    const x = (e.clientX - box.left) * k;
    const y = (e.clientY - box.top) * k;
    if (y < RACK_HIT.top || y > RACK_HIT.bottom) return;
    const i = Math.max(0, Math.min(count - 1, Math.floor((x / width) * count)));
    if (i !== at) onPick(i);
  };

  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${drawingHeight(narrow)}`}
        role="img"
        className={lp ? 'rs-rack-lps' : undefined}
        aria-label={machine.rackLabel(view)}
        onClick={pick}
      >
        <circle cx={PLATTER.x} cy={PLATTER.y} r={PLATTER.r} fill="#2a2a33" />
        <circle cx={PLATTER.x} cy={PLATTER.y} r={PLATTER.r} fill="none" stroke="#c9c9d6" strokeWidth="5" />
        <circle
          cx={PLATTER.x}
          cy={PLATTER.y}
          r="184"
          fill="none"
          stroke="#c9c9d6"
          strokeWidth="3"
          strokeDasharray="3 12.05"
        />

        {list.map((rec, i) => {
          const done = played.has(i);
          const hit = done && isHit(rec);
          return (
            <g key={i} transform={`translate(${(pitch * i).toFixed(2)} ${RACK_Y})`}>
              <g data-eg opacity={i === at ? 0 : 1}>
                <rect
                  className="rs-eg"
                  x={(pitch * (lp ? 0.14 : 0.16)).toFixed(2)}
                  y="0"
                  width={(pitch * (lp ? 0.72 : 0.68)).toFixed(2)}
                  height="54"
                  rx="2"
                  fill={!done ? SLAB.unplayed : hit ? SLAB.hit : SLAB.flop}
                  style={{ transform: `translateY(${hit ? -22 : 0}px)` }}
                />
              </g>
            </g>
          );
        })}

        {lp && !narrow
          ? list.map((rec, i) => (
              <text
                key={rec.ticker}
                className="rs-tick"
                x={(pitch * (i + 0.5)).toFixed(1)}
                y="527"
                textAnchor="middle"
                fontSize="13.5"
                fill="#fff"
              >
                {rec.ticker}
              </text>
            ))
          : null}

        <rect x="0" y="506" width={width} height="5" rx="2.5" fill="#c9c9d6" />

        {narrow
          ? null
          : groups.map(({ from, to, group, heard, score }) => {
              const x = ((from + to) / 2) * pitch;
              return (
                <g key={group} className="rs-lt">
                  <line x1={from * pitch + 5} x2={to * pitch - 5} y1={524 + drop} y2={524 + drop} stroke="#77778a" strokeWidth="2" />
                  <text x={x} y={550 + drop} textAnchor="middle" fontSize="21" fontWeight="600" fill="#fff">
                    {group}
                  </text>
                  <text x={x} y={575 + drop} textAnchor="middle" fontSize="19" fill={heard ? '#ffc445' : '#d3d3dc'}>
                    {score}
                  </text>
                </g>
              );
            })}

        {/* The record, lying flat on the platter. */}
        <g data-fly transform={`translate(${PLATTER.x} ${PLATTER.y})`}>
          <g data-spin transform="rotate(0)">
            <circle className="rs-vin" r="175" fill={vinyl.fill} />
            <g className="rs-vin" fill="none" stroke={vinyl.groove}>
              {GROOVES.map((r, k) => (
                <circle key={r} r={r} strokeWidth={k % 4 === 0 ? 3 : 1.6} />
              ))}
            </g>
            <path
              d="M0 0L-52 -167A175 175 0 0 1 28 -172.700Z M0 0L52 167A175 175 0 0 1 -28 172.700Z"
              fill="#fff"
              opacity={vinyl.shine}
            />
            {/* Labels are blue in the gloomier half, pink in the happier half.
                `.rs-label` grows on small screens, so the words stay readable. */}
            <g className="rs-label">
              <circle r="66" fill={isGloomy(view, at) ? '#7da3ff' : '#ff7d94'} />
              <circle r="66" fill="none" stroke="#000" strokeWidth="2" />
              <text className={cn('rs-script', cut > 0 && 'rs-label-1')} y="-27" textAnchor="middle" fontSize={labelSize} fill="#000">
                {name}
              </text>
              {cut > 0 ? (
                <g className="rs-label-2 rs-script" textAnchor="middle" fontSize="24" fill="#000">
                  <text y="-37">{name.slice(0, cut)}</text>
                  <text y="-17">{name.slice(cut + 1)}</text>
                </g>
              ) : null}
              <text className="rs-label-d" y="40" textAnchor="middle" fontSize="15" fontWeight="600" fill="#000">
                {isSingle(play) ? weekLabel(play.week) : machine.lpDate}
              </text>
            </g>
            <circle r="17" fill="#000" />
            <circle r="6" fill="#c9c9d6" />
          </g>
        </g>

        <g transform={`translate(${ARM_PIVOT.x} ${ARM_PIVOT.y})`}>
          <circle r="30" fill="#4a4a56" stroke="#c9c9d6" strokeWidth="4" />
          <g data-arm transform={`rotate(${ARM_REST})`}>
            <rect x="-44" y="-13" width="34" height="26" rx="5" fill="#c9c9d6" />
            <rect x="-10" y="-5" width="222" height="10" rx="5" fill="#f0f0f6" />
            <rect x="203" y="-13" width="38" height="26" rx="5" fill="#ff5d7a" />
          </g>
          <circle r="11" fill="#fff" />
        </g>
      </svg>
      <div className="rs-groups rs-n">
        {groups.map(({ from, to, group, heard, score }) => (
          <p key={group} style={{ flexGrow: to - from }}>
            <strong>{group}</strong>
            <span className={heard ? 'rs-heard-some' : undefined}>{score}</span>
          </p>
        ))}
      </div>
    </>
  );
}
