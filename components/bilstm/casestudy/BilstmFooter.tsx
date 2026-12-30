import { RippleLink } from '@/components/ui/cta/RippleLink';
import { IntentLink } from '@/components/ui/nav/IntentLink';
import { links } from '@/content/data/bilstm/caseStudy';
import { nextCaseStudy } from '@/lib/caseStudy';

/**
 * The closing links under a dashed rule: on to the next case study or back to the
 * work list on the left, the paper and the code on the right. Page-level CTAs go
 * through RippleLink per the site convention. The site's own footer follows.
 */
export function BilstmFooter() {
  const next = nextCaseStudy('bilstm-vs-ffnn');
  return (
    <footer className="bl-end">
      <div className="bl-end__rule" aria-hidden="true" />
      <div className="bl-end__row">
        <div className="bl-end__ways">
          <IntentLink href={next.href} className="bl-end__way bl-end__way--next">
            {next.label}
          </IntentLink>
          <RippleLink internal href={links.work} className="bl-end__way">
            Back to all work
          </RippleLink>
        </div>
        <div className="bl-end__links">
          <RippleLink
            href={links.paper}
            className="bl-pill bl-pill--on bl-end__pill"
            rippleColor="rgba(0, 0, 0, 0.18)"
          >
            Read the paper (PDF)
          </RippleLink>
          <RippleLink href={links.repo} className="bl-pill bl-end__pill">
            View the code on GitHub
          </RippleLink>
        </div>
      </div>
    </footer>
  );
}
