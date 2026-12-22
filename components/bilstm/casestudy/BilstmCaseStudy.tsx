import '@/components/bilstm/styles/casestudy.css';
import { CaseStudyShell } from './CaseStudyShell';
import { Reveal } from './Reveal';
import { Sewn } from './Sewn';
import { Stage } from './Stage';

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

      {/* 2. The stage: seven words, two readers. */}
      <Stage />
    </CaseStudyShell>
  );
}
