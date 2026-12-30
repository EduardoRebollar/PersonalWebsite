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
 * The share image of a bespoke case study. Pages have to name it: it's drawn by
 * `app/work/[slug]/opengraph-image.tsx`, which Next only links automatically for
 * pages in that same folder.
 */
export function caseStudyShareImage(slug: BespokeSlug): ShareImage {
  return {
    url: `/work/${slug}/opengraph-image`,
    width: 1200,
    height: 630,
    type: 'image/png',
    alt: 'Project case study',
  };
}

/** Metadata for a bespoke case study. */
export function caseStudyMetadata(slug: BespokeSlug): Metadata {
  return projectMetadata(bespokeProject(slug), [caseStudyShareImage(slug)]);
}

/** Schema.org article data for a bespoke case study. */
export function caseStudySchema(slug: BespokeSlug): Record<string, unknown> {
  return projectArticleSchema(bespokeProject(slug));
}
