import { LaHistoryCaseStudy } from '@/components/laHistory/casestudy/LaHistoryCaseStudy';
import { MotionPreference } from '@/components/a11y/MotionPreference';
import { JsonLd } from '@/components/seo/JsonLd';
import { caseStudyMetadata, caseStudySchema } from '@/lib/caseStudy';
import '@/app/fontDisplayItalic';

export const metadata = caseStudyMetadata('la-history');

/** LA History, the full-bleed "broadsheet" case study. */
export default function LaHistoryPage() {
  return (
    <>
      <JsonLd data={caseStudySchema('la-history')} />
      <MotionPreference>
        <LaHistoryCaseStudy />
      </MotionPreference>
    </>
  );
}
