import '@/components/econWages/styles/casestudy.css';
import { meta, payChange, sample, result, fmt } from '@/content/data/econWages/caseStudy';
import { CaseStudyShell } from './CaseStudyShell';
import { Reveal } from './Reveal';
import { RevealEach } from './RevealEach';
import { SplitText } from './SplitText';
import { PressLabel } from './PressLabel';
import { LinkCluster, EwFooter } from './LinkCluster';
import {
  TrendUpIcon,
  TrendDownIcon,
  UsersIcon,
  SparklesIcon,
  ClockIcon,
  GlobeIcon,
  CalendarIcon,
  SwapIcon,
  PlusIcon,
  SealCheckIcon,
  TurnArrow,
} from './icons';
import { LeadStory } from './LeadStory';
import { NumberTicker } from './NumberTicker';
import { RegressionSummaryTable } from './RegressionSummaryTable';
import { TableScroll } from '@/components/ui/primitives/TableScroll';
import { WageLevers } from './WageLevers';
import { WageTimeline } from './WageTimeline';
import { EconRail } from './EconRail';

/**
 * AI & Developer Wages — bespoke "broadsheet" case study for /work/econometrics-final.
 * A front-page newspaper treatment of the regression on a black canvas with a
 * violet accent. Ported from design_handoff_ai_wages_broadsheet/. Structure,
 * copy, and figures are 1:1 with the handoff; the scatter cloud behind the lead story is
 * illustrative (seeded noise), everything else is the paper's real numbers.
 */
export function EconWagesCaseStudy() {
  const M = meta;
  const R = result;

  return (
    <CaseStudyShell>
      <EconRail />
      <main className="ew-bsheet">
        {/* ---- 1 · nameplate ---- */}
        {/* The masthead assembles rather than block-fading as one slab: the top
            matter and foot fade in, the headline sweeps in per word (SplitText),
            and the standfirst rises on its own beat. */}
        <div className="wide bs-plate">
          <Reveal>
            <div className="bs-rule" />
            <div className="bs-edition">
              <span>{M.date}</span>
              <span>The Econometrics Dispatch</span>
              <span>Occidental College</span>
            </div>
            <div className="bs-rule thin" />
          </Reveal>
          <SplitText
            as="h1"
            className="bs-name"
            delay={90}
            y={54}
            segments={[
              { text: 'AI &' },
              { text: 'Developer', className: 'is-em' },
              { text: 'Wages' },
            ]}
          />
          <SplitText
            as="p"
            className="bs-standfirst"
            segments={[
              { text: 'Studies say AI should help beginners' },
              { text: 'close', className: 'sf-close' },
              { text: 'the gap with experienced developers. Salary data shows the opposite: AI' },
              { text: 'widens', className: 'sf-widen' },
              { text: 'it.' },
            ]}
          />
          <Reveal>
            <div className="bs-byline">
              <span>
                <b>{M.author}</b>
              </span>
              <span>Econ 272</span>
              <span>2025 Stack Overflow Survey</span>
              <span>N = {fmt(M.n)}</span>
            </div>
            <div className="bs-links">
              <LinkCluster />
            </div>
            <div className="bs-rule" style={{ marginTop: 18 }} />
          </Reveal>
        </div>

        {/* ---- 2 · hero figure (interactive lead story) ---- */}
        <Reveal className="wide bs-hero">
          <LeadStory />
        </Reveal>

        {/* ---- 3 · the finding (lede) ---- */}
        <div className="wide" id="finding">
          <Reveal>
            <div className="bs-divider">
              <PressLabel>The Finding</PressLabel>
            </div>
          </Reveal>
          <SplitText
            as="h2"
            className="bs-head"
            text="The result was the opposite of what I expected"
          />
          {/* two scroll beats: the upper half (prior + hero claim) reveals as one
              group, the lower half (turn + mechanism + stakes) on its own later */}
          <RevealEach className="ew-finding">
            <div className="ew-finding-setup" data-reveal="finding-top">
              <span className="ew-finding-cap">The expectation</span>
              <p>
                Recent studies of AI at work all point the same way: the tools help beginners the
                most, giving them know-how that senior workers took years to build. So I expected AI
                to <strong>replace</strong> experience and <strong>shrink</strong> the pay gap
                between junior and senior developers.
              </p>
            </div>

            <div className="ew-finding-hero" data-reveal="finding-top">
              <p>
                The data showed the reverse. AI <em>adds to</em> experience instead of replacing it:
                each extra year on the job raises pay about{' '}
                <strong className="pct">2.0%</strong> for developers who don&rsquo;t use AI and{' '}
                <strong className="pct">3.3%</strong>{' '}for those who do. That&rsquo;s a yearly raise
                about <strong>{R.gapPct}% bigger</strong>, and it goes mostly to senior developers.
              </p>
            </div>

            <div
              className="ew-finding-turn"
              role="separator"
              aria-label="The turn"
              data-reveal="finding-bottom"
            >
              <span className="r s" aria-hidden="true" />
              <span className="tag">
                <TurnArrow />
                The turn
              </span>
              <span className="r l" aria-hidden="true" />
            </div>

            <div className="ew-finding-mech" data-reveal="finding-bottom">
              <span className="ew-finding-cap">How it works</span>
              <p>
                AI users just starting out earn <span className="ew-num neg">13.8% less</span> than
                non-users. But their pay grows faster every year, so they <em>catch up</em> at about{' '}
                <span className="ew-num">11.4 years</span>. Before that, AI users earn less than
                non-users; after it, they earn more.
              </p>
            </div>

            <div className="ew-finding-stakes" data-reveal="finding-bottom">
              <p>
                AI is often called a <em>great equalizer</em>. On pay, so far, it does the opposite:
                it rewards the developers who need the help least.
              </p>
            </div>
          </RevealEach>
        </div>

        {/* ---- 4 · theory ledger — each story reveals on its own scroll beat ---- */}
        <RevealEach className="wide">
          <div className="ew-ledger">
            <div className="ew-ledger-row is-hypothesis" data-reveal="">
              <div className="lead">
                <span className="cn">Story A</span>
                <div className="title">
                  <h3>Substitute</h3>
                  <span className="ico" aria-hidden="true">
                    <SwapIcon s={22} />
                  </span>
                </div>
                <p className="gl">AI replaces experience · what I expected</p>
              </div>
              <p className="desc">
                AI gives beginners the know-how seniors spent years learning, so the pay gap
                shrinks. Brynjolfsson, Peng, and Cui all found this pattern in productivity studies.
              </p>
            </div>
            <div className="ew-ledger-row" data-reveal="">
              <div className="lead">
                <span className="cn">Story B</span>
                <div className="title">
                  <h3>
                    <em>Complement</em>
                  </h3>
                  <span className="ico" aria-hidden="true">
                    <PlusIcon s={22} />
                  </span>
                </div>
                <p className="gl">AI boosts experience · what the data shows</p>
              </div>
              <p className="desc">
                AI makes experience worth more. Seniors use it to get even better at the hard parts
                (system design, code review, fixing old code), so they pull further ahead.
              </p>
            </div>
            <div className="ew-ledger-row is-verdict" data-reveal="">
              <div className="lead">
                <span className="cn">The verdict</span>
                <div className="title">
                  <h3>+1.3 pts</h3>
                  <span className="ico" aria-hidden="true">
                    <SealCheckIcon s={22} />
                  </span>
                </div>
                <p className="gl">Extra yearly raise for AI users · statistically significant</p>
              </div>
              <p className="desc">
                The data backs Story B, and it isn&rsquo;t close. The result holds up under the
                standard statistical checks, so it&rsquo;s very unlikely to be a fluke.
              </p>
            </div>
          </div>
        </RevealEach>

        {/* ---- 5 · the numbers ---- */}
        <Reveal className="wide" id="numbers">
          <div className="bs-divider">
            <PressLabel>The Numbers</PressLabel>
          </div>

          {/* the bento — one home for the key figures, with size hierarchy:
              the result leads (hero + accent tiles), the descriptive sample
              sits below as a four-tile band. Figures count up on scroll-in
              (NumberTicker). Replaces the old two-row ledger + stat strip. */}
          <div className="ew-bento">
            {/* result band ----------------------------------------------- */}
            <div className="ew-bento-eyebrow result-eyebrow">
              <span className="dot" aria-hidden="true" />
              The Result
            </div>

            <div className="ew-bento-cell hero">
              <span className="ew-bento-ico" aria-hidden="true">
                <TrendUpIcon s={28} />
              </span>
              <div className="ew-bento-duel">
                <div className="fig">
                  <div className="v pos">
                    <span className="sgn">+</span>
                    <NumberTicker value={result.ai} decimalPlaces={1} />%<span className="u">/yr</span>
                  </div>
                  <div className="k">AI users</div>
                </div>
                <div className="ew-bento-vs" aria-hidden="true">
                  vs
                </div>
                <div className="fig">
                  <div className="v">
                    <span className="sgn">+</span>
                    <NumberTicker value={result.nonAi} decimalPlaces={1} />%<span className="u">/yr</span>
                  </div>
                  <div className="k">Non-AI users</div>
                </div>
              </div>
              <div className="ew-bento-crossover">
                <span className="xo-text">
                  AI users catch up at{' '}
                  <span className="v pos inline">
                    <NumberTicker value={result.breakeven} decimalPlaces={1} />
                    <span className="u">yr</span>
                  </span>
                </span>
                <span className="ew-bento-note">
                  All percentages are changes in <b>yearly salary</b>.
                </span>
              </div>
            </div>

            <div className="ew-bento-cell accent">
              <span className="ew-bento-ico" aria-hidden="true">
                <TrendDownIcon s={28} />
              </span>
              <div className="v neg">
                <span className="sgn">&minus;</span>
                <NumberTicker value={Math.abs(payChange(result.beta1) * 100)} decimalPlaces={1} />%
              </div>
              <div className="k">AI users&rsquo; starting pay</div>
            </div>

            {/* sample band ----------------------------------------------- */}
            <div className="ew-bento-eyebrow sample-eyebrow">
              <span className="dot" aria-hidden="true" />
              The Sample
            </div>

            <div className="ew-bento-sampleband">
              <div className="ew-bento-cell sample">
                <span className="ew-bento-ico" aria-hidden="true">
                  <UsersIcon s={28} />
                </span>
                <div className="v">
                  <NumberTicker value={sample.developers} />
                </div>
                <div className="k">Developers</div>
              </div>
              <div className="ew-bento-cell sample">
                <span className="ew-bento-ico" aria-hidden="true">
                  <SparklesIcon s={28} />
                </span>
                <div className="v">
                  <NumberTicker value={sample.useAiPct} />%
                </div>
                <div className="k">Use AI tools</div>
              </div>
              <div className="ew-bento-cell sample">
                <span className="ew-bento-ico" aria-hidden="true">
                  <CalendarIcon s={28} />
                </span>
                <div className="v">
                  <NumberTicker value={sample.useAiDailyPct} />%
                </div>
                <div className="k">Use AI daily</div>
              </div>
              <div className="ew-bento-cell sample">
                <span className="ew-bento-ico" aria-hidden="true">
                  <ClockIcon s={28} />
                </span>
                <div className="v">
                  <NumberTicker value={sample.meanExpYrs} decimalPlaces={1} />
                </div>
                <div className="k">Average years of work experience</div>
              </div>
              <div className="ew-bento-cell sample">
                <span className="ew-bento-ico" aria-hidden="true">
                  <GlobeIcon s={28} />
                </span>
                <div className="v">
                  <NumberTicker value={sample.countries} />
                </div>
                <div className="k">Countries</div>
              </div>
            </div>
          </div>

        </Reveal>

        {/* ---- 6 · the combined table (regression + sample descriptives) ---- */}
        <Reveal className="wide">
          <div className="bs-tablebox">
            <p className="cap">
              <span className="r" aria-hidden="true" />
              <span className="t">Full results · N = {fmt(meta.n)}</span>
              <span className="r" aria-hidden="true" />
            </p>
            <p className="ew-tablehint" aria-hidden="true">
              Scroll sideways to see every column
            </p>
            <TableScroll label="Full results table" className="ew-tablescroll">
              <RegressionSummaryTable />
            </TableScroll>
          </div>
        </Reveal>

        {/* ---- 8 · every lever in the model ---- */}
        <div className="wide" id="model">
          <Reveal>
            <div className="bs-divider">
              <PressLabel>Everything that affects pay</PressLabel>
            </div>
          </Reveal>
          <SplitText as="h2" className="ew-levers-title" text="What moves a developer’s wage" />
          <Reveal>
            <p className="ew-levers-sub">
              How much each factor changes yearly salary, all on the same scale. <b>Solid</b> bars
              are statistically significant; <b>hollow</b> ones are not. Living in a high-income{' '}
              <b>country</b>{' '}matters far more than anything else. The AI × experience effect is
              small, but it&rsquo;s real. The numbers in this chart are on a log scale, so the big
              ones mean more than they seem to: +1.318 works out to about 274% higher pay.
            </p>
          </Reveal>
          {/* each lever row reveals (and grows its bar) on its own scroll beat */}
          <RevealEach>
            <WageLevers />
          </RevealEach>
        </div>

        {/* ---- 10 · dispatches from the literature (chronological time spine) ---- */}
        <Reveal className="wide" id="literature">
          <div className="bs-divider">
            <PressLabel>Dispatches from the Literature</PressLabel>
          </div>
          <WageTimeline />
        </Reveal>

        {/* ---- 11 · editor's note ---- */}
        <Reveal className="col">
          <div className="bs-note">
            <span className="lbl">Editor&rsquo;s note · limitations</span>
            <p>
              This is a one-time snapshot of people who chose to answer a long survey about AI,
              not a controlled experiment. It shows a link, not cause and effect. Developers who use
              AI daily may also be more skilled or work at better companies, which would make AI
              look better than it is. Managers, who often earn more but code less, push the other
              way.{' '}
              <em>
                The honest takeaway is narrower: the big productivity gains seen in AI experiments
                don&rsquo;t show up in these salaries.
              </em>
            </p>
          </div>
        </Reveal>

        {/* spacer matches .bs-note's top margin so the gap below the editor's
            note equals the gap above it */}
        <div style={{ height: 'clamp(28px, 3.4vw, 44px)' }} />
      </main>

      {/* ---- 9 · footer ---- */}
      <EwFooter />
    </CaseStudyShell>
  );
}
