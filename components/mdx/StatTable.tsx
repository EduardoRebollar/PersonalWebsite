import { cn } from '@/lib/cn';

type Align = 'left' | 'right';

type StatTableProps = {
  columns: string[];
  rows: string[][];
  /** Per-column alignment; defaults to left for the first column, right for the rest. */
  align?: Align[];
  /** Shown under the table, and read as the table's caption. */
  caption?: string;
};

/**
 * A small results table for MDX case studies. The MDX pipeline has no GFM
 * tables (remark-gfm isn't wired), so tables go through this instead of pipe
 * syntax. Numbers use tabular figures so columns line up.
 */
export function StatTable({ columns, rows, align, caption }: StatTableProps) {
  const alignOf = (i: number): Align => align?.[i] ?? (i === 0 ? 'left' : 'right');
  return (
    <figure className="my-8 not-prose">
      <div className="overflow-x-auto rounded-xl border border-hairline bg-surface/30">
        <table className="w-full border-collapse text-sm tabular-nums">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-hairline">
              {columns.map((c, i) => (
                <th
                  key={c}
                  scope="col"
                  className={cn(
                    'px-4 py-3 font-mono text-[10px] font-normal tracking-[0.16em] whitespace-nowrap text-fg-mute uppercase',
                    alignOf(i) === 'right' ? 'text-right' : 'text-left',
                  )}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-b border-hairline last:border-b-0">
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="px-4 py-3 text-left font-normal text-fg">
                      {cell}
                    </th>
                  ) : (
                    <td
                      key={i}
                      className={cn(
                        'px-4 py-3 text-fg-mute',
                        alignOf(i) === 'right' ? 'text-right whitespace-nowrap' : 'text-left',
                      )}
                    >
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption && (
        <figcaption aria-hidden className="mt-2 text-xs leading-relaxed text-fg-mute">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
