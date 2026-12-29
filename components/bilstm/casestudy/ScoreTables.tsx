import {
  average,
  build,
  buildShared,
  f1,
  precision,
  recall,
  types,
  type Counts,
} from '@/content/data/bilstm/caseStudy';
import { TableScroll } from '@/components/ui/primitives/TableScroll';

const four = (v: number) => v.toFixed(4);
const SCORES = [precision, recall, f1] as const;
const SCORE_NAMES = ['precision', 'recall', 'F1'] as const;

/** One row's six scores: FFNN precision, recall, F1, then the BiLSTM's. */
function Scores({ ffnn, bilstm }: { ffnn: Counts; bilstm: Counts }) {
  return (
    <>
      {[ffnn, bilstm].flatMap((c, s) =>
        SCORES.map((score, k) => <td key={`${s}${k}`}>{four(score(c))}</td>),
      )}
    </>
  );
}

/**
 * The two fold-out tables under the tug of war, closed at first. On small
 * screens the scores scroll sideways inside their own box, and the table of
 * parts, which is mostly sentences, becomes one block per part (the roles keep
 * it a table for screen readers there). Every number is worked out from the
 * counts in caseStudy.ts.
 */
export function ScoreTables() {
  return (
    <div className="bl-tables">
      <details className="bl-fold bl-fold--first">
        <summary>Detailed scores (precision, recall and F1)</summary>
        <p className="bl-tablehint" aria-hidden="true">
          Scroll sideways to see every column
        </p>
        <TableScroll className="bl-fold__scroll" label="Detailed scores">
          <table className="bl-table bl-table--scores bl-nums">
            <thead>
              <tr>
                <th scope="col" className="bl-th-mute">
                  Label
                </th>
                <th scope="col" className="bl-th-mute bl-num">
                  Real
                </th>
                {(['FFNN', 'BiLSTM'] as const).flatMap((m) =>
                  SCORE_NAMES.map((n) => (
                    <th
                      key={`${m}${n}`}
                      scope="col"
                      className={`bl-num ${m === 'FFNN' ? 'bl-ffnn-text' : 'bl-bilstm-text'}`}
                    >
                      {m} {n}
                    </th>
                  )),
                )}
              </tr>
            </thead>
            <tbody>
              {types.map((t) => (
                <tr key={t.key}>
                  <th scope="row">{t.label}</th>
                  <td>{t.real}</td>
                  <Scores ffnn={t.ffnn} bilstm={t.bilstm} />
                </tr>
              ))}
              <tr className="bl-table__avg">
                <th scope="row">Average</th>
                <td />
                {(['ffnn', 'bilstm'] as const).flatMap((side) =>
                  SCORES.map((score, k) => <td key={`${side}${k}`}>{four(average(side, score))}</td>),
                )}
              </tr>
            </tbody>
          </table>
        </TableScroll>
      </details>
      <details className="bl-fold">
        <summary>How I built them, in technical terms</summary>
        <TableScroll className="bl-fold__scroll" label="How I built them">
          <table className="bl-table bl-table--build" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader" className="bl-th-mute">
                  Part
                </th>
                <th scope="col" role="columnheader" className="bl-ffnn-text">
                  FFNN
                </th>
                <th scope="col" role="columnheader" className="bl-bilstm-text">
                  BiLSTM
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {build.map((b) => (
                <tr key={b.part} role="row">
                  <th scope="row" role="rowheader">
                    {b.part}
                  </th>
                  <td role="cell" className="bl-build__ffnn">
                    {b.ffnn}
                  </td>
                  <td role="cell" className="bl-build__bilstm">
                    {b.bilstm}
                  </td>
                </tr>
              ))}
              <tr role="row">
                <th scope="row" role="rowheader">
                  Same for both
                </th>
                <td colSpan={2} role="cell">
                  {buildShared}
                </td>
              </tr>
            </tbody>
          </table>
        </TableScroll>
      </details>
    </div>
  );
}
