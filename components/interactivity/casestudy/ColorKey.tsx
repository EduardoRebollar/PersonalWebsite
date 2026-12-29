'use client';

import { bandName, controlUse } from '@/content/data/interactivity/caseStudy';
import { colorBands } from '@/content/data/interactivity/studyCharts';
import { cn } from '@/lib/cn';
import { useHunt, type HiddenKey } from './KeyHunt';

/**
 * A color key that is secretly a control: pick bands and its chart fades the
 * others. As in the study, nothing you can see says so until it's been found:
 * no yellow, no pointer, no hover. They're real, labeled buttons all the same,
 * so the keyboard and screen readers get to them.
 */
export function ColorKey({ name }: { name: HiddenKey }) {
  const { key } = controlUse;
  const { chart, usedBy } = controlUse[name].key;
  const { picked, found, shown, pick } = useHunt();
  const isFound = found.includes(name);
  const isOut = isFound || shown;
  return (
    <div className={cn('bp-key', isOut && 'bp-key--out', isOut && !isFound && 'bp-key--shown')}>
      <div role="group" aria-label={key.label(chart)}>
        {colorBands.map(({ from, color }, band) => (
          <button
            key={from}
            type="button"
            aria-label={bandName(band)}
            aria-pressed={picked[name].includes(band)}
            onClick={() => pick(name, band)}
          >
            <i style={{ background: color }} />
            {from}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {isOut ? (
          <>
            <strong>{isFound ? key.found : key.shown}</strong> {key.used(usedBy)}
          </>
        ) : (
          key.unit
        )}
      </p>
    </div>
  );
}
