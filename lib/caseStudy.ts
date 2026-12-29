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

/** Title, description and share card for one project's case study. */
export function projectMetadata(project: Project, images?: ShareImage[]): Metadata {
  return {
    title: project.title,
    description: project.tagline,
    openGraph: {
      title: `${project.title} — ${site.name}`,
      description: project.tagline,
      type: 'article',
      ...(images && { images }),
    },
  };
}

/**
 * Metadata for a bespoke case study. The share image is named explicitly: it's
 * still drawn by `app/work/[slug]/opengraph-image.tsx`, which Next only links
 * automatically for pages in that same folder.
 */
export function caseStudyMetadata(slug: BespokeSlug): Metadata {
  return projectMetadata(bespokeProject(slug), [
    {
      url: `/work/${slug}/opengraph-image`,
      width: 1200,
      height: 630,
      type: 'image/png',
      alt: 'Project case study',
    },
  ]);
}

/** Schema.org article data for a bespoke case study. */
export function caseStudySchema(slug: BespokeSlug): Record<string, unknown> {
  return projectArticleSchema(bespokeProject(slug));
}
