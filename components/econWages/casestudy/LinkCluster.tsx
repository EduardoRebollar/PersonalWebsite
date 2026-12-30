import { IntentLink } from '@/components/ui/nav/IntentLink';
import { meta } from '@/content/data/econWages/caseStudy';
import { nextCaseStudy } from '@/lib/caseStudy';
import { ExtArrow, PaperIcon, SlidesIcon } from './icons';
import { Reveal } from './Reveal';

/** Primary "Read the paper" + ghost "Slides" actions (nameplate + footer). */
export function LinkCluster() {
  const L = meta.links;
  return (
    <div className="bs-links-row">
      <a className="btn btn-primary" href={L.paper} target="_blank" rel="noopener noreferrer">
        <PaperIcon /> Read the paper <ExtArrow s={13} />
      </a>
      <a className="btn btn-ghost" href={L.slides} target="_blank" rel="noopener noreferrer">
        <SlidesIcon /> Slides
      </a>
    </div>
  );
}

/** Closing footer — a meta rule (framing · source) over the
    primary "Read the paper" + ghost "Slides" actions, then the ways on:
    the next case study, or back to the work list. */
export function EwFooter() {
  const next = nextCaseStudy('econometrics-final');
  return (
    <footer className="ew-footer">
      <div className="ew-footer-inner">
        <Reveal>
          <div className="ew-foot-rule" />
        </Reveal>
        <div className="ew-foot-meta">
          <span className="ew-foot-tag">Survey snapshot · A link, not a cause</span>
          <span className="ew-foot-src">
            <em>{meta.dataset}</em>
          </span>
        </div>
        <div className="ew-foot-cta">
          <LinkCluster />
          <div className="ew-foot-ways">
            <IntentLink className="ew-foot-way ew-foot-way--next" href={next.href}>
              {next.label}
            </IntentLink>
            <IntentLink className="ew-foot-way" href={meta.links.work}>
              Back to all work
            </IntentLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
