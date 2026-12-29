# eduardorebollar

Personal portfolio for Eduardo Rebollar — Computer Science & Economics @ Occidental College.

A single-page atmospheric portfolio that opens with a full-bleed `SpiralSplash` intro, then animates the hero in over a starfield and orbital backdrop. Five projects get bespoke, full-bleed case-study pages: Interactivity & Interpretability (a building drawn as a blueprint), LA History (an editorial broadsheet), BiLSTM vs FFNN (a "sewn" textile treatment), Reddit Sentiment (a playable jukebox), and AI & Developer Wages (a newspaper front page). Built with Next.js 16 (App Router, Turbopack), React 19, Tailwind v4 (CSS-first), `motion`, GSAP and TypeScript strict mode.

**Live:** [eduardorebollar.vercel.app](https://eduardorebollar.vercel.app/)

## Prerequisites

- **Node.js 20+** (see [.nvmrc](./.nvmrc))
- **Bun 1.3+** as the package manager and script runner ([install](https://bun.sh/docs/installation))

## Local development

```bash
bun install        # install dependencies
bun run dev        # start dev server at http://localhost:3000
bun run build      # production build (Next 16 / Turbopack)
bun run start      # serve production build locally
bun run lint       # eslint via flat config + eslint-config-next@16
bun run type-check # tsc --noEmit (strict TypeScript)
bun run analyze    # bundle-size analysis report (ANALYZE=true build)
```

## Folder map

```
app/                  Next.js App Router
  layout.tsx          Root layout: fonts, providers, Nav, Footer
  page.tsx            Main page composing the sections
  providers.tsx       Client boundary — MotionConfig + DeviceDetector
  globals.css         Tailwind v4 + @theme tokens + keyframes + base type
  sitemap.ts, robots.ts, opengraph-image.tsx, icon.tsx
  work/[slug]/        Project case-study route — the five case studies branch
                        to bespoke pages (MDX is the fallback) — + per-route OG
  api/contact/        Contact form → email via Resend
  api/la-history/     LA History tutor + concept-map chat (AI SDK)
mdx-components.tsx    Next.js convention — MDX element + component map
components/
  sections/           One file per page section: Hero, About, Journey, Skills,
                        Projects, Contact (Education + Experience merged into Journey)
  ui/                 Grouped subfolders — primitives/ (Container, Card, Pill, Heading…),
                        nav/ (Nav, FloatingDock, ScrollHint), cta/ (RippleButton,
                        RippleLink, ShinyButton), three/ (SplineScene, Spotlight),
                        backgrounds/ (SpiralSplash, OrbitalField, PageStarfield,
                        stars-background, shooting-stars, Particles,
                        gradient-dots, SkillsBackdrop) — plus flat
                        section widgets (Journey timeline, Skills orbit + marquee,
                        Hero text effects)
  a11y/               DeviceDetector, SkipToContent
  mdx/                MDX components (Figure, Aside, TechStack, Lessons, RepoLink, DemoLink)
  bilstm/             Bespoke "sewn" BiLSTM case study (scoped .bl-cs, GSAP + SVG)
  econWages/          Bespoke "broadsheet" AI & Developer Wages case study (scoped .ew-cs):
                        interactive years slider, regression table, coefficient bars,
                        press-clipping literature timeline
  interactivity/      Bespoke "blueprint" Interactivity case study (scoped .bp-cs, GSAP + SVG)
  redditSentiment/    Bespoke "jukebox" Reddit Sentiment case study (scoped .rs-cs, GSAP + Web Audio)
  laHistory/          Native LA History port (Leaflet map, Cytoscape concept map, AI chat)
                        + its bespoke broadsheet case study (casestudy/, scoped .lah-cs)
  seo/                JsonLd
content/
  data/               Typed TS content (site, projects, experience, education, skills,
                        plus per-case-study data in its own folder)
  projects/           MDX case studies (slug-by-slug, registered in lib/mdx.ts)
lib/                  cn, device, mdx, motion, seo, useRipple, useInViewport,
                        useOutsideClick, contact (form ↔ API shared limits)
stores/               Zustand: useSceneStore (device gate + splash-dismissed state)
types/                Shared TypeScript types
public/               Static assets (photo.jpg, projects/<slug>/*, spline/*.splinecode, OG)
scripts/              optimize-images.mjs (one-off sharp image pipeline)
```

## Architecture in 30 seconds

- **Intro splash:** `SpiralSplash` overlays a full-bleed animation on first load. Dismissing it (Enter / Esc / click) fades it out and starts the hero's staged entrance.
- **No persistent canvas, native scroll.** The homepage backdrop is a static canvas starfield plus an SVG `OrbitalField`; every always-on animation loop pauses offscreen (`lib/useInViewport.ts`). The only Spline scene left is `SkillsBackdrop` on standard `/work/[slug]` pages, self-hosted as `public/spline/skills.splinecode`.
- **Device gating:** `components/a11y/DeviceDetector.tsx` detects WebGL2 + viewport + `prefers-reduced-motion` on mount and writes to `useSceneStore`. The Spline runtime only loads when `initialized && hasWebGL2 && !isMobile && !reducedMotion`; everyone else gets a lightweight static fallback.
- **Bespoke case studies:** all five render a full-bleed page with its CSS scoped under one root class. A shell adds `.anim-ok` before paint only when motion is allowed, so reduced-motion and no-JS visitors get the finished, static page.
- **Content is hybrid:** structured data (experience, education, skills, project metadata) in typed TS files; project case studies are MDX in `content/projects/`, registered in `lib/mdx.ts`.

## Deploy

Push to `main`. Vercel rebuilds and deploys to `eduardorebollar.vercel.app` automatically (linked via the Vercel dashboard → GitHub).

Environment variables (set in Vercel):

- An AI provider key for the LA History tutor under `/work/la-history/play`.
- `RESEND_API_KEY` for the contact form. Without it the form shows an inline error with a pre-filled `mailto:` fallback.

The rest of the site needs no environment variables.
