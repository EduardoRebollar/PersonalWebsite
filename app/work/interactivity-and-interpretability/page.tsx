import { InteractivityCaseStudy } from '@/components/interactivity/casestudy/InteractivityCaseStudy';
import { JsonLd } from '@/components/seo/JsonLd';
import { caseStudyMetadata, caseStudySchema } from '@/lib/caseStudy';

export const metadata = caseStudyMetadata('interactivity-and-interpretability');

/** Interactivity & Interpretability, the "blueprint" case study: a room per section. */
export default function InteractivityPage() {
  return (
    <>
      <JsonLd data={caseStudySchema('interactivity-and-interpretability')} />
      <InteractivityCaseStudy />
    </>
  );
}
