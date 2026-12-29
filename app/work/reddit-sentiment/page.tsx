import { RedditCaseStudy } from '@/components/redditSentiment/casestudy/RedditCaseStudy';
import { JsonLd } from '@/components/seo/JsonLd';
import { caseStudyMetadata, caseStudySchema } from '@/lib/caseStudy';

export const metadata = caseStudyMetadata('reddit-sentiment');

/** Reddit Sentiment, the "jukebox" case study: every data point is a record. */
export default function RedditPage() {
  return (
    <>
      <JsonLd data={caseStudySchema('reddit-sentiment')} />
      <RedditCaseStudy />
    </>
  );
}
