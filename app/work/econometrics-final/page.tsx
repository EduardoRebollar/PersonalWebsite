import { EconWagesCaseStudy } from '@/components/econWages/casestudy/EconWagesCaseStudy';
import { JsonLd } from '@/components/seo/JsonLd';
import { caseStudyMetadata, caseStudySchema } from '@/lib/caseStudy';

export const metadata = caseStudyMetadata('econometrics-final');

/** AI & Developer Wages, the front-page newspaper treatment of the regression. */
export default function EconWagesPage() {
  return (
    <>
      <JsonLd data={caseStudySchema('econometrics-final')} />
      <EconWagesCaseStudy />
    </>
  );
}
