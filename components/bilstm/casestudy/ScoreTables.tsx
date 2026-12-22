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
 * The two fold-out tables under the tug of war, closed at first. Each one
 * scrolls sideways inside its own box on small screens. Every number is
 * worked out from the counts in caseStudy.ts.
 */
export function ScoreTables() {
  return (
    <div className="bl-tables">
      <details className="bl-fold bl-fold--first">
        <summary>Detailed scores (precision, recall and F1)</summary>
        <div className="bl-fold__scroll" role="region" aria-label="Detailed scores" tabIndex={0}>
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
        </div>
      </details>
      <details className="bl-fold">
        <summary>How I built them, in technical terms</summary>
        <div className="bl-fold__scroll" role="region" aria-label="How I built them" tabIndex={0}>
          <table className="bl-table bl-table--build">
            <thead>
              <tr>
                <th scope="col" className="bl-th-mute">
                  Part
                </th>
                <th scope="col" className="bl-ffnn-text">
                  FFNN
                </th>
                <th scope="col" className="bl-bilstm-text">
                  BiLSTM
                </th>
              </tr>
            </thead>
            <tbody>
              {build.map((b) => (
                <tr key={b.part}>
                  <th scope="row">{b.part}</th>
                  <td>{b.ffnn}</td>
                  <td>{b.bilstm}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Same for both</th>
                <td colSpan={2}>{buildShared}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
