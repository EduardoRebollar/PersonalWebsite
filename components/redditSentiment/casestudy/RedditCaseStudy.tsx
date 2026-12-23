import '@/components/redditSentiment/styles/casestudy.css';
import {
  crate,
  djs,
  flipSide,
  hero,
  method,
  noise,
  soundCheck,
} from '@/content/data/redditSentiment/caseStudy';
import { CaseStudyShell } from './CaseStudyShell';
import { Crate } from './Crate';
import { CrateCovers } from './CrateCovers';
import { FlipSide } from './FlipSide';
import { JukeboxStage } from './JukeboxStage';
import { Neon } from './Neon';
import { NoiseBoard } from './NoiseBoard';
import { Playlist } from './Playlist';
import { Reveal } from './Reveal';
import { SkipToAnswer } from './SkipToAnswer';
import { SoundCheck } from './SoundCheck';
import { TwoDjs } from './TwoDjs';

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
          cabinet's body. 2. The answer follows the machine's Singles / LPs
          keys, so the stage renders it too. */}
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

      {/* 3. What made the playlist: how the project was done, in three cards. */}
      <section aria-labelledby="rs-made" className="rs-sec rs-made">
        <div className="rs-inner">
          <header className="rs-head">
            <Neon id="rs-made" entrance="fade" className="rs-sc">
              {method.heading}
            </Neon>
            <Reveal className="rs-ask" wait={1}>
              {method.ask}
            </Reveal>
          </header>
          <Playlist />
        </div>
      </section>

      {/* 4. Sound check: how a mood is measured, tried on four posts. */}
      <section aria-labelledby="rs-check" className="rs-sec rs-check">
        <div className="rs-inner">
          <SoundCheck
            intro={
              <>
                <Neon id="rs-check" entrance="fade" className="rs-sc">
                  {soundCheck.heading}
                </Neon>
                <Reveal className="rs-ask" wait={1}>
                  {soundCheck.ask}
                </Reveal>
                <Reveal className="rs-dim rs-check-text" wait={1}>
                  {soundCheck.text}
                </Reveal>
              </>
            }
          />
        </div>
      </section>

      {/* 5. Turn down the background noise: is the pattern real, or just
          chance? The chart board and the luck meter, with a knob that takes
          the market's swings out. */}
      <section aria-labelledby="rs-noise" className="rs-sec rs-noise">
        <div className="rs-inner">
          <NoiseBoard
            intro={
              <>
                <Neon id="rs-noise" glow="blue" entrance="fade" className="rs-sc">
                  {noise.heading}
                </Neon>
                <Reveal className="rs-ask" wait={1}>
                  {noise.ask}
                </Reveal>
                <Reveal className="rs-dim rs-noise-text" wait={1}>
                  {noise.text}
                </Reveal>
              </>
            }
          />
        </div>
      </section>

      {/* 6. Dig through the crate: the 23 companies, most talked about
          first. Full width, so the crate can lean out to both edges. */}
      <section aria-labelledby="rs-crate" className="rs-sec rs-dig">
        <header className="rs-dig-head">
          <Neon id="rs-crate" glow="gold" entrance="fade" className="rs-sc">
            {crate.heading}
          </Neon>
          <Reveal className="rs-ask" wait={1}>
            {crate.ask}
          </Reveal>
          <Reveal className="rs-dim rs-dig-text" wait={1}>
            {crate.text}
          </Reveal>
        </header>
        <Crate />
      </section>

      {/* 7. Two DJs, one stack of posts: would another tool hear the same
          mood? An equalizer with a crossfader between VADER and RoBERTa. */}
      <section aria-labelledby="rs-djs" className="rs-sec rs-djs">
        <div className="rs-djs-inner">
          <header className="rs-djs-head">
            <div>
              <Neon id="rs-djs" glow="blue" entrance="fade" className="rs-sc">
                {djs.heading}
              </Neon>
              <Reveal className="rs-ask" wait={1}>
                {djs.ask}
              </Reveal>
            </div>
            <Reveal className="rs-dim rs-djs-text" wait={1}>
              {djs.text}
            </Reveal>
          </header>
          <TwoDjs />
        </div>
      </section>

      {/* 8. On the flip side: does mood lead price, or price lead mood? */}
      <section aria-labelledby="rs-flip" className="rs-sec rs-flip">
        <FlipSide
          heading={
            <Neon id="rs-flip" entrance="fade" className="rs-sc">
              {flipSide.heading}
            </Neon>
          }
        />
      </section>
    </CaseStudyShell>
  );
}
