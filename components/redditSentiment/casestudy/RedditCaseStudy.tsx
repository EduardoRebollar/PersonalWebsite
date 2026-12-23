import { hero } from '@/content/data/redditSentiment/caseStudy';
import { rsFontVariables } from './fonts';

/**
 * Reddit Sentiment & Market Response: bespoke "jukebox" case study for
 * /work/reddit-sentiment.
 *
 * Step 1 placeholder: the route, data and fonts are wired; CaseStudyShell,
 * the scoped .rs-cs styles and the sections arrive in later steps. The layout
 * already provides <main id="content"> and the site footer, so the root is a
 * <div>, with 84px of top padding to clear the fixed Nav.
 */
export function RedditCaseStudy() {
  return (
    <div className={`${rsFontVariables} px-[clamp(16px,5vw,72px)] pt-[84px] pb-24`}>
      <h1 className="mx-auto max-w-[1296px] font-[family-name:var(--rs-font-neon)] text-[clamp(30px,6vw,85px)] leading-[1.08] text-balance text-white">
        {hero.title}
      </h1>
      <p className="mx-auto mt-6 max-w-[1296px] text-[clamp(22px,2.4vw,31px)] font-semibold text-balance text-white">
        {hero.question}
      </p>
    </div>
  );
}
