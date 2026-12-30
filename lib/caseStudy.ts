import type { Metadata } from 'next';
import { projects } from '@/content/data/projects';
import { site } from '@/content/data/site';
import { projectArticleSchema } from '@/lib/seo';
import type { Project } from '@/types/content';

/**
 * Case studies with their own route file (`app/work/<slug>/page.tsx`). They're
 * separate routes, not branches of `/work/[slug]`, because Next bundles fonts,
 * CSS and scripts per route: sharing one file made every case study download
 * all five.
 */
export const BESPOKE_SLUGS = [
  'la-history',
  'econometrics-final',
  'bilstm-vs-ffnn',
  'reddit-sentiment',
  'interactivity-and-interpretability',
] as const;

export type BespokeSlug = (typeof BESPOKE_SLUGS)[number];

export function isBespokeSlug(slug: string): slug is BespokeSlug {
  return (BESPOKE_SLUGS as readonly string[]).includes(slug);
}

function bespokeProject(slug: BespokeSlug): Project {
  const project = projects.find((p) => p.slug === slug);
  if (!project) throw new Error(`No project data for the "${slug}" case study`);
  return project;
}

type ShareImage = { url: string; width: number; height: number; type: string; alt: string };

/**
 * Title, description, address and share cards for one project's case study.
 * `alternates` and `twitter` have to be set here: a page that leaves them out
 * inherits the root layout's, which describe the homepage.
 */
export function projectMetadata(project: Project, images?: ShareImage[]): Metadata {
  const shareCard = {
    title: `${project.title} — ${site.name}`,
    description: project.tagline,
    ...(images && { images }),
  };
  return {
    title: project.title,
    description: project.tagline,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: { ...shareCard, type: 'article' },
    twitter: { ...shareCard, card: 'summary_large_image' },
  };
}

/**
 * LinkedIn keeps its own copy of a share image for as long as the address stays the
 * same, and sometimes that copy is tiny and blurry. A new number here is a new address,
 * so it fetches the image again. Raise it too after retaking an image.
 */
const SHARE_IMAGE_VERSION: Partial<Record<BespokeSlug, number>> = {
  'bilstm-vs-ffnn': 2,
  'reddit-sentiment': 2,
  'econometrics-final': 2,
};

/**
 * The share image of a bespoke case study: a picture of the page's own opening, taken
 * by `scripts/share-images.mjs`. Run that again if the opening changes.
 */
export function caseStudyShareImage(slug: BespokeSlug): ShareImage {
  const version = SHARE_IMAGE_VERSION[slug];
  return {
    url: `/projects/${slug}/share.jpg${version ? `?v=${version}` : ''}`,
    width: 1200,
    height: 630,
    type: 'image/jpeg',
    alt: `The opening of the ${bespokeProject(slug).title} case study`,
  };
}

/** Metadata for a bespoke case study. */
export function caseStudyMetadata(slug: BespokeSlug): Metadata {
  return projectMetadata(bespokeProject(slug), [caseStudyShareImage(slug)]);
}

/**
 * The link to the next case study, at the end of each one. They follow the order of
 * the Work list, and the last leads back to the first.
 */
export function nextCaseStudy(slug: BespokeSlug): { href: string; label: string } {
  const order = projects.filter((p) => isBespokeSlug(p.slug));
  const next = order[(order.findIndex((p) => p.slug === slug) + 1) % order.length];
  if (!next) throw new Error('There are no case studies to link to');
  return { href: `/work/${next.slug}`, label: `Next: ${next.short ?? next.title}` };
}

/** Schema.org article data for a bespoke case study. */
export function caseStudySchema(slug: BespokeSlug): Record<string, unknown> {
  return {
    ...projectArticleSchema(bespokeProject(slug)),
    image: `${site.url}${caseStudyShareImage(slug).url}`,
  };
}
