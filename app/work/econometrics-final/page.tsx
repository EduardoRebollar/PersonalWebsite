import { EconWagesCaseStudy } from '@/components/econWages/casestudy/EconWagesCaseStudy';
import { MotionPreference } from '@/components/a11y/MotionPreference';
import { JsonLd } from '@/components/seo/JsonLd';
import { caseStudyMetadata, caseStudySchema } from '@/lib/caseStudy';
import '@/app/fontDisplayItalic';

export const metadata = caseStudyMetadata('econometrics-final');

/** AI & Developer Wages, the front-page newspaper treatment of the regression. */
export default function EconWagesPage() {
  return (
    <>
      <JsonLd data={caseStudySchema('econometrics-final')} />
      <MotionPreference>
        <EconWagesCaseStudy />
      </MotionPreference>
    </>
  );
}
