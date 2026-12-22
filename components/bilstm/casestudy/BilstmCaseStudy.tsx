import '@/components/bilstm/styles/casestudy.css';
import { AnswerPatch } from './AnswerPatch';
import { BilstmFooter } from './BilstmFooter';
import { CareLabel } from './CareLabel';
import { CaseStudyShell } from './CaseStudyShell';
import { Cord } from './Cord';
import { EdgeRun } from './EdgeRun';
import { Hoop } from './Hoop';
import { LooseEnds } from './LooseEnds';
import { Reveal } from './Reveal';
import { Scarves } from './Scarves';
import { ScoreTables } from './ScoreTables';
import { Sewn } from './Sewn';
import { Stage } from './Stage';
import { Stitches } from './Stitches';
import { StitchBars } from './StitchBars';
import { TugOfWar } from './TugOfWar';
import { WordCleaner, YarnLength } from './WordCleaner';

/** A copper rivet for a corner of the denim. */
function Rivet({ at }: { at: 'tl' | 'tr' | 'bl' | 'br' }) {
  return (
    <svg
      className={`bl-rivet bl-rivet--${at}`}
      viewBox="-12 -12 24 24"
      width="24"
      height="24"
      aria-hidden="true"
      focusable="false"
    >
      <circle r="11" fill="#7a3a12" />
      <circle r="8.5" fill="#d97a35" />
      <circle r="4" fill="#fbbf85" />
    </svg>
  );
}

/**
 * BiLSTM vs FFNN: bespoke "sewn" case study for /work/bilstm-vs-ffnn.
 *
 * The whole page is held together by two threads: the FFNN in indigo on the
 * left, the BiLSTM in orange on the right. Server component: it lays out the
 * sections and copy; the moving pieces are client islands. The layout already
 * provides <main id="content"> and the site footer, so the root is a <div>
 * (inside CaseStudyShell).
 */
export function BilstmCaseStudy() {
  return (
    <CaseStudyShell>
      {/* 1. Title: names the project and teaches the color code first. */}
      <section className="bl-title">
        <Sewn as="h1">
          <span className="bl-satin-bilstm">BiLSTM</span> vs{' '}
          <span className="bl-satin-ffnn">FFNN</span> for Toxicity Detection
        </Sewn>
        <Reveal className="bl-title__lede" wait={3}>
          I taught two AI models to spot toxic comments. The FFNN looks at each word on its own.
          The BiLSTM reads words in context. Does that help?
        </Reveal>
      </section>

      {/* 2–5. The stage and its controls; the edge threads run on down past
          the question and the denim. */}
      <Stage>
        {/* 4. The question */}
        <section className="bl-ask" aria-label="The question">
          <div className="bl-ask__words">
            <Sewn as="p" className="bl-ask__lead">
              Checking online comments by hand is expensive, and people don&rsquo;t always agree.
              So social platforms lean on AI to help.
            </Sewn>
            <Reveal wait={3} className="bl-ask__sub">
              I wanted to test one thing fairly.
            </Reveal>
          </div>
          <Hoop />
        </section>

        {/* 5. What the models really see (denim) */}
        <section className="bl-denim" aria-labelledby="bl-intake">
          <svg className="bl-cloth" aria-hidden="true" focusable="false">
            <rect width="100%" height="100%" fill="url(#bl-denim)" />
          </svg>
          <svg className="bl-denim__stitch bl-denim__stitch--outer" aria-hidden="true" focusable="false">
            <rect width="100%" height="100%" rx="4" />
          </svg>
          <svg className="bl-denim__stitch bl-denim__stitch--inner" aria-hidden="true" focusable="false">
            <rect width="100%" height="100%" rx="3" />
          </svg>
          <Rivet at="tl" />
          <Rivet at="tr" />
          <Rivet at="bl" />
          <Rivet at="br" />
          <div className="bl-denim__body">
            <div className="bl-denim__head">
              <Sewn id="bl-intake" className="bl-h2">
                What the models really see
              </Sewn>
              <Reveal wait={2} className="bl-denim__lede">
                My code cleans up every comment before the models read it. Here it is doing that to
                a short description of this project. Go through it step by step.
              </Reveal>
            </div>
            <WordCleaner />
            <div className="bl-len-wrap">
              <YarnLength />
              <Reveal className="bl-len__say">
                Three out of four comments fit. I cut the longer ones so my laptop could keep up,
                which means the models never see how those end.
              </Reveal>
            </div>
          </div>
        </section>
      </Stage>

      {/* 6. The threads twist into one: same care for both. */}
      <Cord kind="in" height={184} duration={1.7} />
      <CareLabel />

      {/* 7. They split again: how each model is built. */}
      <Cord kind="out" height={122} duration={1.1} />
      <EdgeRun>
        <Stitches />

        {/* 8. Cross-stitch bars */}
        <StitchBars />

        {/* 9. One stitch per test comment */}
        <Scarves />

        {/* 10. Tug of war, then the two fold-out tables */}
        <section className="bl-pull" aria-labelledby="bl-pull">
          <div className="bl-chart-head">
            <Sewn id="bl-pull" className="bl-h2">
              Tug of war
            </Sewn>
            <Reveal wait={2} className="bl-pull__lede">
              This score, out of 100, counts both kinds of mistake: false alarms and misses. Each
              flag sits closer to the model that did better. The further from the middle, the
              bigger the win.
            </Reveal>
          </div>
          <div className="bl-sides" aria-hidden="true">
            <span>FFNN</span>
            <span>BiLSTM</span>
          </div>
          <TugOfWar />
          <ScoreTables />
        </section>
      </EdgeRun>

      {/* 11. The threads tie on a button: the answer patch. */}
      <AnswerPatch />

      {/* 12. Four open questions, then the way out. */}
      <LooseEnds />
      <BilstmFooter />
    </CaseStudyShell>
  );
}
