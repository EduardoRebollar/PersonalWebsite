import '@/components/econWages/styles/casestudy.css';
import { meta, sample, result, fmt } from '@/content/data/econWages/caseStudy';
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
              { text: 'Productivity research expects AI to' },
              { text: 'close', className: 'sf-close' },
              { text: 'the experience gap. The salary data tells a different story — it' },
              { text: 'widens', className: 'sf-widen' },
              { text: 'them.' },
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
            text="A result that runs backwards from the hypothesis"
          />
          {/* two scroll beats: the upper half (prior + hero claim) reveals as one
              group, the lower half (turn + mechanism + stakes) on its own later */}
          <RevealEach className="ew-finding">
            <div className="ew-finding-setup" data-reveal="finding-top">
              <span className="ew-finding-cap">The prior</span>
              <p>
                Every recent study of AI and productivity points the same way: the tools help the
                least-experienced workers most, handing novices the know-how that seniors spent
                years acquiring. So the prior was clean — AI should <strong>substitute</strong> for
                experience and the interaction term should land <strong>negative</strong>.
              </p>
            </div>

            <div className="ew-finding-hero" data-reveal="finding-top">
              <p>
                It landed positive, and significantly so. In this sample AI <em>complements</em>{' '}
                experience: a year on the job is worth about <strong className="pct">2.0%</strong>{' '}
                to a developer who doesn&rsquo;t use AI and <strong className="pct">3.3%</strong> to
                one who does — a return roughly{' '}
                <strong>{R.gapPct}% larger</strong>. The benefit isn&rsquo;t spread evenly. It pools
                at the senior end.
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
              <span className="ew-finding-cap">The mechanism</span>
              <p>
                Because the AI level effect is negative (<span className="ew-num neg">−14.8%</span>{' '}
                at zero experience) while the interaction is positive, the total AI effect{' '}
                <em>flips sign</em> with tenure. Solve it for zero and the break-even sits at{' '}
                <span className="ew-num">11.38 yrs</span>: below it, AI users earn less than
                non-users; above it, more.
              </p>
            </div>

            <div className="ew-finding-stakes" data-reveal="finding-bottom">
              <p>
                If AI is the <em>great equalizer</em>, the wage data hasn&rsquo;t caught up: on pay,
                the technology currently rewards the workers who need it least.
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
                  <h4>Substitute</h4>
                  <span className="ico" aria-hidden="true">
                    <SwapIcon s={22} />
                  </span>
                </div>
                <p className="gl">β₃ &lt; 0 · hypothesized</p>
              </div>
              <p className="desc">
                AI replicates senior know-how and hands it to juniors, closing the wage gap.
                Brynjolfsson, Peng, and Cui all report exactly this pattern in productivity data.
              </p>
            </div>
            <div className="ew-ledger-row" data-reveal="">
              <div className="lead">
                <span className="cn">Story B</span>
                <div className="title">
                  <h4>
                    <em>Complement</em>
                  </h4>
                  <span className="ico" aria-hidden="true">
                    <PlusIcon s={22} />
                  </span>
                </div>
                <p className="gl">β₃ &gt; 0 · what the data shows</p>
              </div>
              <p className="desc">
                AI multiplies what experience already brings — architecture, review, debugging
                legacy systems — so seniors pull further ahead while juniors never catch up.
              </p>
            </div>
            <div className="ew-ledger-row is-verdict" data-reveal="">
              <div className="lead">
                <span className="cn">The verdict</span>
                <div className="title">
                  <h4>+0.013</h4>
                  <span className="ico" aria-hidden="true">
                    <SealCheckIcon s={22} />
                  </span>
                </div>
                <p className="gl">t = 7.06 · significant</p>
              </div>
              <p className="desc">
                The interaction is positive and survives both robust standard errors and the Mincer
                correction, so on wages the data hands Story B the win — and it isn&rsquo;t close.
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
                  <div className="k">AI returns</div>
                </div>
                <div className="ew-bento-vs" aria-hidden="true">
                  vs
                </div>
                <div className="fig">
                  <div className="v">
                    <span className="sgn">+</span>
                    <NumberTicker value={result.nonAi} decimalPlaces={1} />%<span className="u">/yr</span>
                  </div>
                  <div className="k">Non-AI returns</div>
                </div>
              </div>
              <div className="ew-bento-crossover">
                <span className="xo-text">
                  AI returns clear non-AI &mdash; break-even ·{' '}
                  <span className="v pos inline">
                    <NumberTicker value={result.breakeven} decimalPlaces={1} />
                    <span className="u">yr</span>
                  </span>
                </span>
                <span className="ew-bento-note">
                  Percentages are effects on <b>annual salary</b>.
                </span>
              </div>
            </div>

            <div className="ew-bento-cell accent">
              <span className="ew-bento-ico" aria-hidden="true">
                <TrendDownIcon s={28} />
              </span>
              <div className="v neg">
                <span className="sgn">&minus;</span>
                <NumberTicker value={Math.abs(result.beta1 * 100)} decimalPlaces={1} />%
              </div>
              <div className="k">AI at zero exp</div>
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
                  <NumberTicker value={sample.medianExpYrs} decimalPlaces={1} />
                </div>
                <div className="k">Median yrs exp</div>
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
              <span className="t">Regression &amp; summary statistics · N = {fmt(meta.n)}</span>
              <span className="r" aria-hidden="true" />
            </p>
            <RegressionSummaryTable />
          </div>
        </Reveal>

        {/* ---- 8 · every lever in the model ---- */}
        <div className="wide" id="model">
          <Reveal>
            <p className="ew-levers-eyebrow">
              <span className="dot" aria-hidden="true" />
              Every lever in the model
            </p>
          </Reveal>
          <SplitText as="h2" className="ew-levers-title" text="What moves a developer’s wage" />
          <Reveal>
            <p className="ew-levers-sub">
              Every coefficient on log annual salary, on one shared scale — <b>solid</b> bars are
              significant, <b>hollow</b> are not. <b>Country</b> dwarfs the rest; the interaction
              (β₃) is tiny but holds up.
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
              This is a cross-section of self-selected respondents, not a treatment effect — the
              developers who answer &ldquo;daily&rdquo; are the ones who opted into a long survey
              about AI. Ability and firm quality bias the AI coefficient up; manager-vs-IC role
              biases it down.{' '}
              <em>
                The honest headline is narrower: the lab&rsquo;s AI productivity effect does not show
                up in these salaries.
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
