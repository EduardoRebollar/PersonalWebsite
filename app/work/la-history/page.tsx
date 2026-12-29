import { LaHistoryCaseStudy } from '@/components/laHistory/casestudy/LaHistoryCaseStudy';
import { JsonLd } from '@/components/seo/JsonLd';
import { caseStudyMetadata, caseStudySchema } from '@/lib/caseStudy';

export const metadata = caseStudyMetadata('la-history');

/** LA History, the full-bleed "broadsheet" case study. */
export default function LaHistoryPage() {
  return (
    <>
      <JsonLd data={caseStudySchema('la-history')} />
      <LaHistoryCaseStudy />
    </>
  );
}
