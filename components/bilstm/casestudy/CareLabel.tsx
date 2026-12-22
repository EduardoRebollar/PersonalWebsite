import type { CSSProperties, ReactNode } from 'react';
import { Arrive } from './Arrive';
import { Reveal } from './Reveal';
import { Sewn } from './Sewn';

/** One care symbol: an outline with a number in it, popped in on arrival. */
function CareSymbol({ n, children, label }: { n: number; children: ReactNode; label: string }) {
  return (
    <li>
      <svg
        className="bl-pop"
        viewBox="0 0 76 64"
        width="76"
        height="64"
        aria-hidden="true"
        focusable="false"
        style={{ '--n': n } as CSSProperties}
      >
        {children}
      </svg>
      {label}
    </li>
  );
}

const ink = { fill: 'none', stroke: '#000', strokeWidth: 3.4 } as const;
// Geist comes from the page (SVG text inherits the font).
const num = { textAnchor: 'middle', fontWeight: 600 } as const;

/**
 * "Same care, different stitch": a white cotton care label listing what both
 * models got in common. The threads twist into one above it (Cord `in`), and
 * split again below it.
 */
export function CareLabel() {
  return (
    <section className="bl-care" aria-labelledby="bl-care">
      <div className="bl-care__label">
        <svg className="bl-cloth bl-care__cloth" aria-hidden="true" focusable="false">
          <rect width="100%" height="100%" rx="4" fill="url(#bl-cotton)" />
          <rect width="100%" height="46" fill="#000" fillOpacity=".08" />
          <path d="M0 46H2000" stroke="#000" strokeOpacity=".22" strokeWidth="1.5" />
          <path
            d="M18 24H2000"
            stroke="#4f46e5"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="13 8"
          />
        </svg>
        <div className="bl-care__body">
          <Sewn id="bl-care" variant="cotton" className="bl-h2">
            Same care, different stitch
          </Sewn>
          <Reveal wait={2} className="bl-care__lede">
            Both models got exactly this treatment. Only the way they&rsquo;re built is different.
          </Reveal>
          <Reveal wait={4} className="bl-care__made">
            Made from 39,892 Wikipedia comments
          </Reveal>
          <Arrive as="ul" className="bl-care__icons">
            <CareSymbol n={0} label="Reads up to 75 words">
              <path
                d="M7 14L15 56H61L69 14M5 16C11 22 16 22 21 16S32 10 38 16 49 22 55 16 65 10 71 16"
                {...ink}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <text x="38" y="47" fontSize="21" {...num}>
                75
              </text>
            </CareSymbol>
            <CareSymbol n={1} label="Knows 20,000 words">
              <circle cx="38" cy="32" r="27" {...ink} />
              <text x="38" y="39" fontSize="20" {...num}>
                20k
              </text>
            </CareSymbol>
            <CareSymbol n={2} label="Studied them all 25 times">
              <rect x="10" y="4" width="56" height="56" rx="3" {...ink} />
              <circle cx="38" cy="32" r="22" {...ink} />
              <text x="38" y="39" fontSize="20" {...num}>
                25
              </text>
            </CareSymbol>
            <CareSymbol n={3} label="Flags at 30 out of 100">
              <path
                d="M5 56H71L62 22H30C16 22 8 38 5 56ZM22 24V13C22 9 25 8 28 8H58"
                {...ink}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <text x="41" y="47" fontSize="20" {...num}>
                30
              </text>
            </CareSymbol>
            <CareSymbol n={4} label="Looks for six types of toxic">
              <path d="M38 5L71 58H5Z" {...ink} strokeLinejoin="round" />
              <text x="38" y="50" fontSize="21" {...num}>
                6
              </text>
            </CareSymbol>
          </Arrive>
          <Reveal className="bl-care__foot">
            To a computer, each word is just 100 numbers. Both models were graded the same way as
            they learned.
          </Reveal>
        </div>
      </div>
    </section>
  );
}
