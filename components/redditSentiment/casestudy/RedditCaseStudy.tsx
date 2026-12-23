import '@/components/redditSentiment/styles/casestudy.css';
import { hero } from '@/content/data/redditSentiment/caseStudy';
import { CaseStudyShell } from './CaseStudyShell';
import { CrateCovers } from './CrateCovers';
import { JukeboxStage } from './JukeboxStage';
import { Neon } from './Neon';
import { SkipToAnswer } from './SkipToAnswer';

/** A no-break space joins "&" and "Market": breaks as "Reddit Sentiment / & Market Response". */
const TITLE = hero.title.replace('& ', '&\u00a0');

/**
 * Reddit Sentiment & Market Response: bespoke "jukebox" case study for
 * /work/reddit-sentiment.
 *
 * The project is a neon jukebox: every data point is a record. Server
 * component: it lays out the sections and copy; the moving pieces are client
 * islands. The layout already provides <main id="content"> and the site
 * footer, so the root is a <div> (inside CaseStudyShell).
 */
export function RedditCaseStudy() {
  return (
    <CaseStudyShell>
      {/* The 23 crate covers, drawn once and used with <use href="#rs-cover-…">. */}
      <CrateCovers />

      {/* 1. Title and jukebox: names the project, asks the question in plain
          words, and lets people play with the answer. The title sits on the
          cabinet's body. */}
      <section aria-label="Title" className="rs-title">
        <JukeboxStage
          title={
            <>
              <Neon as="h1">{TITLE}</Neon>
              <p className="rs-ques">{hero.question}</p>
              <p className="rs-lede">
                {hero.lede}
                <SkipToAnswer>{hero.skip}</SkipToAnswer>.
              </p>
            </>
          }
        />
      </section>
    </CaseStudyShell>
  );
}
