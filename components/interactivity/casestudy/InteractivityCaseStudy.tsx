import '@/components/interactivity/styles/casestudy.css';
import Link from 'next/link';
import { IntentLink } from '@/components/ui/nav/IntentLink';
import { links, page } from '@/content/data/interactivity/caseStudy';
import { nextCaseStudy } from '@/lib/caseStudy';
import { Background } from './Background';
import { CaseStudyShell } from './CaseStudyShell';
import { Conclusions } from './Conclusions';
import { ControlUse } from './ControlUse';
import { Doorway } from './Doorway';
import { Entrance } from './Entrance';
import { Garden } from './Garden';
import { LineChart } from './LineChart';
import { Measures } from './Measures';
import { Person } from './People';
import { HatchPattern } from './plan';
import { Results } from './Results';
import { SideMap } from './SideMap';
import { StudyDesign } from './StudyDesign';

const NEXT = nextCaseStudy('interactivity-and-interpretability');

/** The people who go for a walk, by their look. */
const STROLLERS = [1, 4, 6, 9, 11, 13] as const;

/**
 * Interactivity & Interpretability: bespoke "blueprint" case study for
 * /work/interactivity-and-interpretability.
 *
 * The whole page is one building drawn on one sheet of blueprint paper, and
 * every section is a room in it. Hatched floor is the static version, solid
 * navy the interactive one, and yellow is kept for things you can use. Server
 * component: it lays out the rooms and copy; the moving pieces are client
 * islands. The layout already provides <main id="content"> and the site
 * footer, so the root is a <div> (inside CaseStudyShell).
 */
export function InteractivityCaseStudy() {
  return (
    <CaseStudyShell>
      <HatchPattern />
      <div className="bp-sheet" aria-hidden="true" />
      <div className="bp-ground" aria-hidden="true" />
      <div className="bp-undeveloped" aria-hidden="true" />
      <Garden />
      <IntentLink className="bp-back" href={links.work}>
        {page.back}
      </IntentLink>
      <Background>
        {STROLLERS.map((k) => (
          <svg key={k} width="1" height="1">
            <Person k={k} />
          </svg>
        ))}
      </Background>
      <SideMap />
      <div className="bp-house">
        <Entrance />
        <Doorway at="right" flip up />
        <StudyDesign />
        <Doorway at="right" flip up />
        <LineChart />
        <Doorway at="left" />
        <Measures />
        <Doorway at="right" flip />
        <Results />
        <Doorway at="right" flip up />
        <ControlUse />
        <Doorway at="right" flip />
        <Conclusions />
        <Doorway at="middle" />
      </div>
      <div className="bp-street">
        <div className="bp-ways">
          <IntentLink href={NEXT.href}>{NEXT.label}</IntentLink>
          <Link href={links.work}>{page.backAtEnd}</Link>
        </div>
      </div>
    </CaseStudyShell>
  );
}
