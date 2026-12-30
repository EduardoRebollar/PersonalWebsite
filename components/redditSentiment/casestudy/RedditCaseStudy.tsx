import '@/components/redditSentiment/styles/casestudy.css';
import { preload } from 'react-dom';
import { RippleLink } from '@/components/ui/cta/RippleLink';
import { IntentLink } from '@/components/ui/nav/IntentLink';
import {
  closing,
  crate,
  djs,
  flipSide,
  hero,
  limits,
  links,
  method,
  noise,
  soundCheck,
} from '@/content/data/redditSentiment/caseStudy';
import { nextCaseStudy } from '@/lib/caseStudy';
import { CaseStudyShell } from './CaseStudyShell';
import { ClosingSign } from './ClosingSign';
import { Crate } from './Crate';
import { CrateCovers } from './CrateCovers';
import { DropWords } from './DropWords';
import { FlipSide } from './FlipSide';
import { JukeboxStage } from './JukeboxStage';
import { MarkedText } from './MarkedText';
import { Neon } from './Neon';
import { NoiseBoard } from './NoiseBoard';
import { OutOfOrder } from './OutOfOrder';
import { Playlist } from './Playlist';
import { Reveal } from './Reveal';
import { SkipToAnswer } from './SkipToAnswer';
import { SoundCheck } from './SoundCheck';
import { TwoDjs } from './TwoDjs';

/** A no-break space joins "&" and "Market": breaks as "Reddit Sentiment / & Market Response". */
const TITLE = hero.title.replace('& ', '&\u00a0');
const NEXT = nextCaseStudy('reddit-sentiment');

/**
 * Text timing, in seconds after arrival. Each section heading starts lighting
 * at once, its question drops in from ASK_AT, and the paragraph under it fades
 * in TEXT_WAIT tenths of a second later, so the eye goes heading, question,
 * text. The title lights with the jukebox's opening, after the blue and gold
 * tubes; then its question drops in, the paragraph under it fades in
 * (LEDE_WAIT tenths) and its "about 900" counter rolls once it shows.
 */
const ASK_AT = 0.35;
const TEXT_WAIT = 5;
const TITLE_AT = 0.6;
const QUESTION_AT = 1.15;
const LEDE_WAIT = 15;
const LEDE_COUNT_AT = 2.1;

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
  // The wall's lights are the biggest thing on a phone's first screen, and only the
  // stylesheet mentions the file, so without this it's found late.
  preload('/projects/reddit-sentiment/mirror-ball.svg', { as: 'image' });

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
              <Neon as="h1" entrance="tubes" at={TITLE_AT} opening>
                {TITLE}
              </Neon>
              <DropWords className="rs-ques" text={hero.question} at={QUESTION_AT} opening />
              <Reveal className="rs-lede" wait={LEDE_WAIT} opening>
                <MarkedText text={hero.lede} countAt={LEDE_COUNT_AT} />
                <SkipToAnswer>{hero.skip}</SkipToAnswer>.
              </Reveal>
            </>
          }
        />
      </section>

      {/* 3. What made the playlist: how the project was done, in three cards. */}
      <section aria-labelledby="rs-made" className="rs-sec rs-made">
        <div className="rs-inner">
          <header className="rs-head">
            <Neon id="rs-made" entrance="tubes" className="rs-sc">
              {method.heading}
            </Neon>
            <DropWords className="rs-ask" text={method.ask} at={ASK_AT} />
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
                <Neon id="rs-check" entrance="tubes" className="rs-sc">
                  {soundCheck.heading}
                </Neon>
                <DropWords className="rs-ask" text={soundCheck.ask} at={ASK_AT} />
                <Reveal className="rs-dim rs-check-text" wait={TEXT_WAIT}>
                  <MarkedText text={soundCheck.text} />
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
                <Neon id="rs-noise" glow="blue" entrance="tubes" className="rs-sc">
                  {noise.heading}
                </Neon>
                <DropWords className="rs-ask" text={noise.ask} at={ASK_AT} />
                <Reveal className="rs-dim rs-noise-text" wait={TEXT_WAIT}>
                  <MarkedText text={noise.text} />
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
          <Neon id="rs-crate" glow="gold" entrance="tubes" className="rs-sc">
            {crate.heading}
          </Neon>
          <DropWords className="rs-ask" text={crate.ask} at={ASK_AT} />
          <Reveal className="rs-dim rs-dig-text" wait={TEXT_WAIT}>
            <MarkedText text={crate.text} />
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
              <Neon id="rs-djs" glow="blue" entrance="tubes" className="rs-sc">
                {djs.heading}
              </Neon>
              <DropWords className="rs-ask" text={djs.ask} at={ASK_AT} />
            </div>
            <Reveal className="rs-dim rs-djs-text" wait={TEXT_WAIT}>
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
            <Neon id="rs-flip" entrance="tubes" className="rs-sc">
              {flipSide.heading}
            </Neon>
          }
        />
      </section>

      {/* 9. Out of order: what the project can't tell you, on hanging tags. */}
      <section aria-labelledby="rs-ooo" className="rs-sec rs-ooo">
        <header className="rs-head">
          <Neon id="rs-ooo" glow="gold" entrance="tubes" className="rs-sc">
            {limits.heading}
          </Neon>
          <DropWords className="rs-ask" text={limits.ask} at={ASK_AT} />
        </header>
        <OutOfOrder />
        <Reveal className="rs-dim rs-ooo-note">{limits.note}</Reveal>
      </section>

      {/* 10. The closing sign: the finding in neon, then the three-month
          result, the credit and the way out. The site's footer follows. */}
      <section aria-labelledby="rs-end" className="rs-sec rs-end">
        <div className="rs-end-inner">
          <ClosingSign />
          <Reveal className="rs-end-text" wait={1}>
            {closing.text}
          </Reveal>
          <Reveal className="rs-dim rs-end-credit" wait={2}>
            {closing.credit}
          </Reveal>
          <Reveal as="div" className="rs-end-links" wait={3}>
            <RippleLink href={links.report} className="rs-btn rs-btn--solid" rippleColor="rgba(0, 0, 0, 0.18)">
              {closing.report}
            </RippleLink>
            <RippleLink href={links.repo} className="rs-btn">
              {closing.repo}
            </RippleLink>
          </Reveal>
          <Reveal as="div" className="rs-end-ways" wait={4}>
            <IntentLink href={NEXT.href} className="rs-end-way rs-end-way--next">
              {NEXT.label}
            </IntentLink>
            <RippleLink internal href={links.work} className="rs-end-way">
              {closing.back}
            </RippleLink>
          </Reveal>
        </div>
      </section>
    </CaseStudyShell>
  );
}
