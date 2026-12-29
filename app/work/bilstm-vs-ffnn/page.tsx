import { BilstmCaseStudy } from '@/components/bilstm/casestudy/BilstmCaseStudy';
import { JsonLd } from '@/components/seo/JsonLd';
import { caseStudyMetadata, caseStudySchema } from '@/lib/caseStudy';

export const metadata = caseStudyMetadata('bilstm-vs-ffnn');

/** BiLSTM vs FFNN, the "sewn" case study: two threads, one per model. */
export default function BilstmPage() {
  return (
    <>
      <JsonLd data={caseStudySchema('bilstm-vs-ffnn')} />
      <BilstmCaseStudy />
    </>
  );
}
