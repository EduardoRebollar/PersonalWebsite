import type { Metadata } from 'next';
import { preconnect } from 'react-dom';
import { LaHistoryApp } from '@/components/laHistory/LaHistoryApp';
import { site } from '@/content/data/site';
import { caseStudyShareImage } from '@/lib/caseStudy';

const title = 'LA History — Interactive Demo';
const description =
  'A constructivist learning game across Los Angeles — Leaflet map, era unlocks, concept-map editor, and a Socratic AI tutor. Play directly in your browser; progress saves locally.';

/** The game shares the case study's image. */
const shareCard = {
  title: `${title} — ${site.name}`,
  description,
  images: [caseStudyShareImage('la-history')],
};

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: true },
  // Left out, these would be the root layout's, which describe the homepage.
  alternates: { canonical: '/work/la-history/play' },
  openGraph: { ...shareCard, type: 'website' },
  twitter: { ...shareCard, card: 'summary_large_image' },
};

export default function LaHistoryPlayPage() {
  // The map's tiles are the largest thing on the first screen, and they come from here.
  preconnect('https://server.arcgisonline.com');
  return <LaHistoryApp />;
}
