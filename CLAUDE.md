# Claude session handoff — Eduardo Rebollar's personal portfolio

This file is auto-loaded by Claude Code at the start of each session in this repo. Read it first.

## What this project is

A personal portfolio for Eduardo Rebollar — Computer Science & Economics student at Occidental College. Single-page site that opens with a full-bleed `SpiralSplash` intro, then the Hero animates in over a starfield + `OrbitalField` backdrop (no Spline on the homepage). Sections, top to bottom: Hero → About → Journey → Skills → Projects → Contact. Four projects get bespoke full-bleed case-study pages under `/work/[slug]` (LA History, BiLSTM, AI & Developer Wages, Reddit Sentiment); the rest render as MDX.

- **Deployed**: `https://eduardorebollar.vercel.app/`
- **Repo**: `https://github.com/EduardoRebollar` (push to `main` → Vercel auto-deploys)
- **Original implementation plan**: `~/.claude/plans/i-want-to-build-lexical-sketch.md` (outside this repo)

## Stack — locked in

| Layer | Choice | Notes |
|-------|--------|-------|
| Framework | Next.js 16 (App Router, Turbopack) | Migrated from 15 mid-build; supporting `@next/*` packages all bumped to ^16.2.6 |
| Runtime / pkg mgr | bun 1.3+ | Installed via `npm install -g bun`. Vercel auto-detects the `bun.lock` |
| React | 19.2 | |
| Styling | Tailwind v4 (CSS-first) | `@theme` in `app/globals.css`; **no `tailwind.config.ts`** |
| 3D | `@splinetool/react-spline` 4 + `@splinetool/runtime` 1 | Lazy + Suspense in `components/ui/three/SplineScene.tsx`. **Spline is no longer on the homepage** — the only mount is `SkillsBackdrop` (`/spline/skills.splinecode`), which renders on the `/work/[slug]` case-study pages, gated on `initialized && hasWebGL2 && !isMobile && !reducedMotion` over a `gradient-dots` fallback. Self-hosted under `/public/spline/*.splinecode` (only `skills.splinecode`; the old `hero.splinecode` was removed once the homepage hero dropped Spline). Replaced the prior R3F terrain stack |
| UI motion | `motion` 12 (rebranded framer-motion) | `MotionConfig reducedMotion="user"` auto-skips on OS preference. Drives the splash-gated Hero entrance (`FloatingText` per-letter name reveal + `TextEffect` per-char eyebrow/tagline + staggered CTA cascade + `ScrollHint`, all keyed off `splashDismissed`), cursor `Spotlight`, the `timeline` scroll beam, `FloatingDock`, `AppleCardsCarousel`, the `skill-marquee`, and the animated backgrounds (`sparkles`, `orbiting-skills`, `gradient-dots`). Several accents are pure-CSS keyframes in `globals.css` (`gradient-text`, `gradient-rotate`, plus `glow-pulse`/`.cta-glow` on the Hero's *Get in touch* link) that the global reduced-motion clamp freezes automatically |
| State | Zustand 5 | `stores/useSceneStore.ts` — single global store written by `DeviceDetector`; exposes `initialized`/`hasWebGL2`/`isMobile`/`reducedMotion` (gate motion-heavy surfaces) + `splashDismissed`/`dismissSplash` (set by `SpiralSplash` on Enter; lets the Hero defer its reveal). The dead R3F-era fields (`gpuTier`/`liteMode`/`activeSection`/`sectionProgress` + their setters and `selectShouldRenderScene`) were trimmed in Phase 11 |
| Content | TS data files + MDX case studies | `content/data/*.ts` + `content/projects/*.mdx` |
| Case-study viz | `@nivo/*` (bar/line), `cytoscape` + `react-cytoscapejs`, `leaflet` + `react-leaflet` | Bundled lazily into the routes that use them (Interactivity, LA History). The BiLSTM page draws its own SVG charts, no Nivo |
| LA History AI | `ai` v6 + `@ai-sdk/react` v3 | Tutor + concept-map chat under `/work/la-history/play`; routes in `app/api/la-history/*` |
| Image opt | `sharp` (via Next 16) | Run-once compression in `scripts/optimize-images.mjs` |

## Folder map

```
app/                 Next.js App Router (routes, layouts, OG, sitemap, robots, icon)
mdx-components.tsx   Next.js convention — typography + MDX component map
components/
  sections/          One per page section: Hero, About, Journey, Skills,
                       Projects, Contact. (Education + Experience were merged
                       into Journey — a single chronological timeline.)
  ui/                Grouped into subfolders (all import via the
                       @/components/ui/<sub>/<Name> alias):
    primitives/        Container, Card, Pill, Heading, Eyebrow, Footer
    nav/               Nav (drives the dock), FloatingDock, ScrollHint
    cta/               RippleButton, RippleLink, ShinyButton (+ lib/useRipple)
    three/             SplineScene, Spotlight (3D / cursor)
    backgrounds/       SpiralSplash + spiral-animation,
                       sparkles, shooting-stars, stars-background,
                       gradient-dots (Spline-fallback backdrop)
    (ui/ root)         Section-specific widgets kept flat: timeline (Journey),
                       AppleCardsCarousel (Projects), orbiting-skills +
                       SkillPopover + skill-marquee + SkillHighlightCard +
                       animated-gradient-border (BorderRotate) +
                       animated-gradient-text (Skills),
                       floating-text + text-effect (Hero intro reveal;
                       dia-text-reveal is the superseded name-sweep), Lightbox
  a11y/              DeviceDetector, SkipToContent
  mdx/               Figure, Aside, TechStack, Lessons, RepoLink, DemoLink
  bilstm/            Bespoke "sewn" BiLSTM case study for /work/bilstm-vs-ffnn —
    casestudy/         CaseStudyShell (.anim-ok gate), Stage + StageControls, Cord, Hoop,
                         WordCleaner, CareLabel, Stitches, StitchBars, Scarves, TugOfWar,
                         ScoreTables, AnswerPatch, LooseEnds, BilstmFooter, text primitives
                         (Reveal / Sewn / Swap / Arrive). Styles scoped in
                         styles/casestudy.css (.bl-cs). Data in content/data/bilstm/
  viz-interactivity/ Interactivity dashboard (Nivo + SVG) — bundled into /work/interactivity-…
  econWages/         Bespoke "broadsheet" case study for /work/econometrics-final —
    casestudy/         CaseStudyShell (.anim-ok gate + Particles backdrop), EconRail,
                         LeadStory (the one interactive figure: years slider + live
                         two-line chart), WageLevers, RegressionSummaryTable,
                         WageTimeline (press-clipping literature spine), NumberTicker,
                         PressLabel, text/reveal primitives (SplitText / Reveal /
                         RevealEach / useDrawOnView, shared trigger in scrollTrigger.ts).
                         Styles scoped in styles/casestudy.css (.ew-cs). Data in
                         content/data/econWages/caseStudy.ts
  laHistory/         Native Next.js port of LA History: Leaflet map, Cytoscape concept map,
                       tutor + concept-map chat (AI SDK)
    casestudy/         Bespoke editorial "broadsheet" case study for /work/la-history —
                         ScrollExpandCover (scroll-hijack cover), CaseStudyShell (.anim-ok gate),
                         SectionRail, animation primitives (Reveal, SplitText, WhisperText,
                         ScrollRevealWords, ShimmerText), TutorTranscript, ZoomParallax,
                         Gazetteer, ResultsBars, DustMotes, icons. Styles scoped in
                         styles/casestudy.css (.lah-cs)
  redditSentiment/   Bespoke "jukebox" case study for /work/reddit-sentiment —
    casestudy/         CaseStudyShell (.anim-ok gate + sound context), JukeboxStage +
                         jukeboxEngine.ts (turntable, arm, coin, Play all, leaving), Jukebox,
                         Turntable, TitleStrips, Sleeve, SpeakerPanel + DanceFloor
                         (lightShow.ts canvases), sound.ts (Web Audio, no sound files),
                         Answer, Playlist, SoundCheck + Gauge, NoiseBoard (ScatterPlot +
                         Knob, chartMath.ts), Crate + CrateCovers, TwoDjs, FlipSide,
                         OutOfOrder, ClosingSign, primitives (Neon / Reveal / SkipToAnswer,
                         play-once trigger in scrollTrigger.ts). Styles scoped in
                         styles/casestudy.css (.rs-cs). Data in content/data/redditSentiment/
  seo/               JsonLd
content/
  data/              site, projects, experience, education, skills (typed TS)
  projects/          MDX case studies — registered in lib/mdx.ts
lib/                 cn, device, mdx, motion, seo, useOutsideClick, useInViewport,
                       contact (form ↔ /api/contact shared limits + honeypot name)
stores/              useSceneStore (Zustand) — feeds Hero's Spline gate + intro
                       reveal (splashDismissed / dismissSplash)
types/               content (Project, ExperienceItem, EducationItem,
                       MediaImage, SkillGroup, SkillCard/SkillCardGroup, …).
                       Journey cards take an optional `images?: MediaImage[]`
                       on Education/Experience items.
public/              photo.jpg, projects/<slug>/*, OG, favicon
scripts/             optimize-images.mjs (one-off sharp pipeline)
Personal Data/       GITIGNORED — source PDFs, papers, project code, headshot
```

## Architecture in 30 seconds

- **Intro splash**: `components/ui/backgrounds/SpiralSplash.tsx` (mounted first in `app/page.tsx`) overlays a full-bleed `spiral-animation` on first load, fading out to reveal the page. Dismissing it (Enter / Esc / click) fades the overlay **and** calls `dismissSplash()` (`useSceneStore`), flipping `splashDismissed` so the Hero's entrance plays *after* the intro clears, not behind it.
- **Hero background**: `components/sections/Hero.tsx` renders the animated copy (Eyebrow / display name / tagline / CTAs) over a full-bleed background — the page-wide starfield (`StarsBackground` + three `ShootingStars`) with an `OrbitalField` (imperative SVG ring orbit, IntersectionObserver-paused) layered in front. **No Spline scene** (the hero Spline was removed). `BackgroundBeams` was deleted in Phase 16, once its last user, the Reddit Sentiment MDX page, became the bespoke jukebox page; older phase rows still name it. The hero CTAs (`scrollToWork`/`scrollToContact`) mirror the dock's scroll targets (`#work-controls` row, page bottom) rather than jumping to anchor tops.
- **Hero entrance choreography**: gated on `splashDismissed`, the left-column copy animates in as a sequence — the display name reveals via `FloatingText` (`components/ui/floating-text.tsx`: per-letter indigo→white rise, then a continuous bob + a periodic Matrix-glyph *decode* scramble; reduced-motion reveals the letters then holds them still), the eyebrow + tagline fade in per-character via `TextEffect`, then the CTAs cascade up (staggered `motion` variants) with `ScrollHint` (`play` prop) as the final beat. The *See work* CTA is a `ShinyButton`; the ghost *Get in touch* link carries `.cta-glow` — a pulsing white text-shadow halo (`glow-pulse` keyframe, top-level in `globals.css`). Radii stay under the button padding so `RippleLink`'s `overflow-hidden` doesn't clip the halo. The cascade was light-trimmed in Phase 12 to settle ~3.4 s after Enter (was ~4.5 s); the dials are `HERO_CASCADE_DELAY` (the post-warp hold in `SpiralSplash.tsx`) plus the per-beat `delay` / `delayChildren` in `Hero.tsx` and `ScrollHint.tsx`.
- **Device gating**: `components/a11y/DeviceDetector.tsx` runs on mount inside `<Providers />`, detects WebGL2 + viewport + `prefers-reduced-motion`, and writes to `useSceneStore`. `SkillsBackdrop` (on `/work/[slug]`) reads `initialized && hasWebGL2 && !isMobile && !reducedMotion` — only when true does `<SplineScene />` mount and the heavy runtime loads. The `timeline` beam and other motion surfaces read `useSceneStore.reducedMotion` directly to render static fallbacks.
- **Offscreen-pause convention**: every always-on animation loop pauses while scrolled out of the viewport via `lib/useInViewport.ts` (a shared IntersectionObserver hook modeled on `OrbitalField`'s pattern). The canvas starfields (`StarsBackground`, mounted in all six sections), each `ShootingStars`, and the `OrbitingSkills` orbit all gate their `requestAnimationFrame` on it (stacked on top of the existing `reducedMotion` gate). Any new animated background must do the same — don't add an ungated rAF/canvas loop.
- **Skills section**: `components/sections/Skills.tsx` filters `skills` (in `content/data/skills.ts`) into two `OrbitingSkills` groups (Technical / Productivity). Coursework + "Other" live separately as `skillHighlights: SkillCardGroup[]` (name + descriptor + lucide `icon` string key) and render through `skill-marquee.tsx` → `SkillHighlightCard.tsx` — a continuously-scrolling row of cards, each a `BorderRotate` (rotating conic-gradient border) wrapping an icon + `AnimatedGradientText` title + descriptor. The backdrop is the shared page-wide starfield (`StarsBackground` + `ShootingStars`), not a Spline scene. The orbit itself is driven **imperatively** — `OrbitingSkills` runs one `requestAnimationFrame` loop that writes each node's `transform` straight to the DOM (no per-frame React re-render), paused offscreen via `useInViewport` and on hover. The string→component icon indirection (in `SkillHighlightCard`) keeps the data file JSX-free, mirroring `orbiting-skills.tsx`. Each orbital node is a `<button>`: clicking opens a `SkillPopover` (`components/ui/SkillPopover.tsx`) — a click-to-reveal card anchored beside the node's frozen `(x, y)` (flips left for right-half nodes, vertically clamped inside the orbit container), showing the skill's category eyebrow + name + a one-line blurb. Blurbs live in a side map `skillBlurbs` in `content/data/skills.ts`, looked up case-insensitively via `getSkillBlurb` (mirroring `getIcon`); unmatched names degrade to name + category only. The popover owns its dismissal (Escape / × / outside-click via `lib/useOutsideClick.ts`) and animates via `motion` (collapsed to instant for reduced-motion).
- **Per-section scroll offset**: anchor jumps are tuned per section via `scroll-margin-top` in `globals.css`, driven by one `--heading-clear` knob (sections carry different top paddings, so a single global `scroll-padding-top` would land headings at uneven heights under the fixed nav). `Nav.tsx`'s `scrollToSection` drives the scroll explicitly (Next `<Link>` hash nav is a no-op when the hash already matches — the old "sometimes works" bug) and honors reduced-motion.
- **Contact form sends for real**: `components/sections/Contact.tsx` POSTs to `app/api/contact/route.ts`, which validates (zod) and emails `site.email.primary` via Resend's REST API (plain `fetch`, no SDK; `reply_to` = the visitor). Needs `RESEND_API_KEY`; Resend's free plan without a verified domain sends from `onboarding@resend.dev` and only delivers to the Resend account's own email, so that account must use `site.email.primary`. Missing key → 503, and the form shows an inline error with a pre-filled `mailto:` fallback. Spam guard is a hidden honeypot field (silent fake-success); there's no rate limiting.
- **No persistent canvas, no smooth scroll, no scroll-linked animation.** The prior R3F terrain + GSAP/ScrollTrigger + Lenis stack was removed when the Spline hero swap landed. Native browser scroll only. The shared `PageStarfield` is a viewport-fixed `StarsBackground` — stars twinkle in place, no scroll or drift motion. (Both a scroll-coupled parallax and a time-based autonomous drift were tried and reverted: scroll-coupling judders because a main-thread canvas can't stay in sync with compositor-driven scroll, and the drift wasn't wanted. Keep the field static.)
- **LA History broadsheet case study**: `/work/la-history` branches in `app/work/[slug]/page.tsx` to a bespoke full-bleed editorial page (`components/laHistory/casestudy/LaHistoryCaseStudy.tsx`), separate from the MDX case studies. All of its CSS is scoped under `.lah-cs` in `components/laHistory/styles/casestudy.css` (keyframes use the `bs*` camelCase convention, e.g. `bsShimmer` / `bsArrowBob` / `bsCoverArrowBob`). `CaseStudyShell` adds `.anim-ok` to the root before paint **only when motion is allowed** — every entrance/loop is gated on `.lah-cs.anim-ok …`, so reduced-motion / no-JS visitors get the static, settled state for free (no per-component reduced-motion branch needed). The page opens with `ScrollExpandCover` — a scroll-hijack cover that grows a muted autoplay video to fill the screen, then releases into the article (keyboard-advanceable so the hijack isn't a trap; falls back to a static framed still under reduced-motion). A fixed `SectionRail` tracks reading position. Text animates via a small set of primitives: `Reveal` (intersection fade/stagger), `SplitText` / `WhisperText` / `ScrollRevealWords` (per-word/char reveals), and `ShimmerText` — the reusable teal "shine" (a white glint band sweeping over a `background-clip: text` accent fill via `.bs-shimmer` + `@keyframes bsShimmer`; `ShimmerText` only times it, adding `.is-shimmering` on scroll-in and pausing offscreen, per the site's offscreen-pause convention). For a green shine, override `--shimmer-base: var(--accent)` (default base is grey). Continuous up/down "bob" arrows (the cover's green down-arrow, the `TutorTranscript` step button's arrow) are pure CSS `translateY` keyframes applied directly — **not** hover-gated — and freeze automatically under the global reduced-motion clamp. `TutorTranscript` is a live, steppable Socratic-tutor transcript (state machine, per-word tutor reveal, typing dots).
- **BiLSTM sewn case study**: `/work/bilstm-vs-ffnn` branches in `app/work/[slug]/page.tsx` to `components/bilstm/casestudy/BilstmCaseStudy.tsx`, scoped under `.bl-cs` in `components/bilstm/styles/casestudy.css`. Same motion contract as LA History: the server renders the finished page, and hidden starting states apply only under `.bl-cs.anim-ok`. Each piece plays **once** when it scrolls in, via an IntersectionObserver in `scrollTrigger.ts` (`draw` line at 72% of the screen, `text` line at 88%; `playOnce` also catches pieces already scrolled past). No ScrollTrigger, nothing tied to scroll position. The moving parts (stage threads, cords, bars, scarves, tug of war) are small classes that write straight to the DOM with GSAP tweens inside `gsap.context()` (no `@gsap/react`); React renders constant first-frame props, so no per-frame re-renders. SVG ids carry a `bl-` prefix (shared `<defs>` live in `CaseStudyShell`). Charts are bespoke SVG — no Nivo. The page background is animated by `.bl-loom` (in `CaseStudyShell`): a sticky, one-screen-tall layer that `mix-blend-mode: color-dodge`s onto the scrolling tweed, so only the threads catch the light (black stays black). It holds a sweeping white sheen plus slowly breathing indigo (left) and orange (right) glows. Only transform and opacity animate, and only under `.anim-ok`; `.bl-cs` carries `isolation: isolate` so the blend stays inside the case study. The tweed itself also travels: `.bl-cloth--tweed` is one 28px tile wider on the left and loops `translateX(28px)` (`bl-weave`, 5.6 s linear, i.e. 5px/s), a seamless sideways ripple.

- **AI Wages broadsheet case study**: `/work/econometrics-final` branches in `app/work/[slug]/page.tsx` to `components/econWages/casestudy/EconWagesCaseStudy.tsx`, scoped under `.ew-cs` in `components/econWages/styles/casestudy.css` (violet accent, `ew*` camelCase keyframes). Same motion contract as LA History / BiLSTM: `CaseStudyShell` adds `.anim-ok` before paint only when motion is allowed; every pre-state and loop is gated on it. Entrances fire once from IntersectionObservers on a shared trigger line (`scrollTrigger.ts`, 72% down the viewport). `SplitText` (GSAP, per-word "hot-metal press" slide-up), `Reveal` / `RevealEach` (`data-reveal` groups), `NumberTicker` (motion spring → `textContent`), and `useDrawOnView` (`.is-drawn` stroke-draws the charts). All figures come from the paper's regression in `content/data/econWages/caseStudy.ts`; only `LeadStory`'s scatter cloud is illustrative (seeded noise). **Copy is written for a general audience**: plain English, no β/t-stat jargon in prose (the combined results table keeps its academic column headers). Two continuous loops: the `LeadStory` years slider breathes (`ewThumbPulse` halo + `ewSliderGlow`; halo color follows the zone via `.is-neg` — red before the 11.38-yr break-even, violet after; paused on `:active`), and the literature timeline (`WageTimeline`) runs a spark down its spine (`ewTlSpark`, `--tl-cycle: 6s`) that flashes each node / year / the front-page card as it passes. The spark is synced to real layout: `WageTimeline` measures the spine length (`--tl-track`, px) and each row's arrival fraction (`--tl-at`) and re-measures via `ResizeObserver`; a live observer toggles `.is-live` so the loop pauses offscreen. Timeline entries are styled as **press clippings** (newsprint card as a masked `.ew-tl-body::before` with an SVG torn bottom edge, tape `::after`, alternating `--clip-tilt`, rubber-stamp method tag, drop cap); the capstone "This paper" entry is an upright "Front page" card.
- **Reddit Sentiment jukebox case study**: `/work/reddit-sentiment` branches in `app/work/[slug]/page.tsx` to `components/redditSentiment/casestudy/RedditCaseStudy.tsx`, scoped under `.rs-cs` in `components/redditSentiment/styles/casestudy.css`. Built from the gitignored `Personal Data/design_handoff_reddit_jukebox/` bundle; every word comes from `content/data/redditSentiment/caseStudy.ts` (records in `records.ts`). Same motion contract as BiLSTM: the server renders the finished page, pre-states apply only under `.rs-cs.anim-ok`, and each piece plays once via `playOnce` in `scrollTrigger.ts` (`draw` line 74%, `text` line 90%). The moving parts are small engine classes (`JukeboxEngine`, the crossfader, `SignSwitch`, …) held in `useState(() => new X())`; they tween plain objects with GSAP inside `gsap.context()` and write to the DOM. Classes an engine adds (`on`, `in`, `rs-off`) must sit on elements whose JSX `className` never changes, or a re-render wipes them. Sound is synthesized with Web Audio (`sound.ts`, no files): nothing plays before a press, the on/off choice is kept in `localStorage` (`jukebox-sound`), it hushes when the machine scrolls offscreen and the AudioContext closes on unmount. At rest the page requests no animation frames; only the background `rs-hall` glow and the tube bubbles (while on screen) run, as CSS. The design was written content-box while Tailwind's preflight is border-box, so `.rs-wrap`, `.rs-spk` and `.rs-heard` set `box-sizing: content-box`: check that first if a box comes out shorter than the design. Below 1000 px the record rack and the chart switch to narrow viewBoxes, so the handoff's `static-preview.html` (measured at 1440) is only a reference at desktop widths.

## Working agreement (READ THIS)

1. **Do NOT run `git commit` autonomously.** This is captured in `~/.claude/projects/.../memory/feedback_no_autonomous_commits.md`. At each natural checkpoint: summarize what changed, propose a commit title + description for the user to use themselves. Surface staged files explicitly.
2. **Small, reviewable steps.** After each meaningful unit of work (scaffold, design tokens, first component, etc.), stop and summarize. Wait for "continue" before the next step.
3. **Flag any decision the plan didn't specify**: one line — `Decision: chose X because Y. Tell me if you want Z instead.`
4. **Flag dependencies > ~50 KB gzipped before installing.**
5. **TypeScript strict — non-negotiable.** No `any`, no `@ts-ignore` without a comment explaining why.
6. **Verify before declaring done.** `bun run type-check`, `bun run lint`, `bun run build`. Boot the dev server when you can; say so plainly when you can't fully verify.
7. **Don't silently descope or overrun.** If something is harder than the plan anticipated, stop and report it.
8. **Primary CTAs use `RippleButton` / `RippleLink`** (`components/ui/cta/RippleButton.tsx`, `components/ui/cta/RippleLink.tsx`, shared logic in `lib/useRipple.tsx`). New top-level CTAs — page-level buttons, hero/contact CTAs, MDX badge links, modal opens — should use these and pass `className` to preserve site styling. The ripple paints at `-z-10` so children don't need wrapping. Dense interactive surfaces (LA History tools at `components/laHistory/*`, viz toggles in `components/viz-*/`) intentionally keep native `<button>` for DOM-weight reasons — don't sweep those without checking.

## Constraints + gotchas

- **`Personal Data/`** in repo root is gitignored. Source PDFs, project code, headshot live there. Never commit anything from it. `scripts/optimize-images.mjs` reads from there, writes to `public/`.
- **`pdftoppm` is missing** in this environment, but `pdftotext` (poppler) is bundled with Git: `C:\Program Files\Git\mingw64\bin\pdftotext.exe`. Use that for extracting text from PDFs.
- **`bun` is invoked through `cmd.exe`** because the Bash tool's PATH doesn't include it directly. Pattern: `cmd.exe //c "bun run …"`. Same for `node` / `bunx`.
- **OG images at `app/**/opengraph-image.tsx`** must have `display: flex` on EVERY multi-child `<div>`. Next 16's satori-validator rejects without it.
- **OG with `generateStaticParams` cannot use `runtime: 'edge'`** under Next 16. We use build-time prerendering.
- **`next/dynamic({ ssr: false })` causes SSR subtree bailout in Next 16.** Use manual `lazy()` + `<Suspense>` inside a `'use client'` component instead. See `components/ui/three/SplineScene.tsx`. And `{ ssr: true }` (the default) does **not** defer hydration: a server component that `dynamic`-imports a `'use client'` section still ships that section's JS in an **eager** initial `<script>` chunk (verified Phase 12 — the split was reverted). Deferring below-the-fold section hydration needs true viewport-gated lazy mounting, not `next/dynamic`.
- **React 19 Float auto-preloads every server-rendered eager `<img>`.** A raw `<img src>` (not `next/image`) rendered on the server makes React emit a `<link rel="preload" as="image">` for it — so the ~30 below-the-fold brand icons in `orbiting-skills.tsx` all preloaded at startup (~70.5 KB of contention) until they got `loading="lazy" decoding="async"` in Phase 12. **Any new below-the-fold raw `<img>` must be `loading="lazy"`** or it will preload. (`next/image` already lazies by default.)
- **Turbopack always ships the `nomodule` core-js polyfills bundle** (~41 KB br, a hashed chunk) regardless of `browserslist` — the modern `browserslist` now pinned in `package.json` (Chrome/Edge/FF ≥111, Safari/iOS ≥16.4) does **not** drop it. It doesn't cost the score: modern browsers never download `nomodule` scripts. The browserslist still earns its keep by trimming transpilation in the *module* chunks (~48 KB lighter initial JS).
- **`tsconfig.json` is auto-modified by Next 16** on first build (`jsx: preserve` → `react-jsx`; adds `.next/dev/types/**/*.ts` to includes). Don't fight it.
- **MDX plugins must be string references**, not function imports, in `next.config.mjs` under Turbopack. We dropped `remarkGfm` at the function-ref level; can re-add when needed via the new shape.
- **Tailwind v4 tree-shakes `@keyframes` defined inside `@theme`** — it only emits them when it can see the keyframe name in a generated utility, which it *can't* through `animate-[var(--x)]`. Keyframes referenced indirectly (or applied via a plain class) must live at **top level** in `globals.css`, not in `@theme` (see `glow-pulse` / `.cta-glow`). Adding a new `@theme` token mid-session can also need a dev-server restart to register.

## Commands

```bash
bun install                            # install deps
bun run dev                            # next dev (Turbopack)
bun run build                          # production build
bun run start                          # serve build
bun run lint                           # eslint . (flat config)
bun run type-check                     # tsc --noEmit
bun run analyze                        # ANALYZE=true next build
bun run scripts/optimize-images.mjs    # one-off image compression
```

## Phase status

| Phase | Status |
|-------|--------|
| Phase 1 — scaffold, sections, MDX pipeline, SEO basics, deploy | ✓ |
| Phase 2 — Lenis + ScrollTrigger + camera/terrain/atmosphere morph + PostFX + cursor parallax | ✓ |
| Phase 3 — 4 hero case studies + 3 supporting taglines; all routes live | ✓ |
| Phase 4 — Schema.org structured data + WCAG AA contrast fix + image opt + mobile menu | ✓ |
| Phase 5 — analytics/speed-insights, R3F v9 + React 19 upgrade, scene-actually-renders fix, embedded BiLSTM viz, InteractivityViz dashboard, native LA History port (Leaflet + Cytoscape + AI tutor), clickable supporting cards | ✓ |
| Phase 6 — replaced R3F terrain + GSAP/Lenis stack with a Spline hero scene + cursor Spotlight; pruned 9 unused deps; simplified DeviceDetector | ✓ |
| Phase 7 — visual overhaul: self-hosted full-bleed Spline hero + `BackgroundBeams`; `SpiralSplash` intro; `FloatingDock` nav; `AppleCardsCarousel` + `3DCard` projects (dropped FeaturedProject); `orbiting-skills` Skills; merged Education + Experience into a `Journey` timeline; `meteors`/`sparkles`/`StarfieldBackground` accents; Contact Spline greeting robot + single-row Footer | ✓ |
| Phase 8 — Skills overhaul: third self-hosted Spline backdrop (`skills.splinecode`) over a `gradient-dots` fallback; Coursework + Other moved to `skillHighlights` (`SkillCardGroup`) rendered as a `skill-marquee` of `SkillHighlightCard`s (`BorderRotate` + `AnimatedGradientText`); per-section `scroll-margin-top` system + `Nav` `scrollToSection` fix; `BackgroundBeams` recolored to white | ✓ |
| Phase 9 — Hero intro choreography (splash-gated `DiaTextReveal` name + `TextEffect` eyebrow/tagline + staggered CTA cascade + `ScrollHint`, driven by `splashDismissed`/`dismissSplash`); `ShinyButton` for *See work* + About's résumé link; pulsing white `.cta-glow` on *Get in touch*; Journey cards gain an animated masked gradient ring (`CardGradientRing`) + per-photo `zoom`/`objectPosition` crop controls (`MediaImage`) with real Occidental photos | ◧ working tree, not yet committed |
| Phase 10 — orbital skill nodes are now click-to-reveal: each is a `<button>` opening a `SkillPopover` (category + name + one-line blurb) anchored at the node's frozen `(x, y)`, with Escape / × / outside-click dismissal (`lib/useOutsideClick.ts`); blurbs in a `skillBlurbs` side map + `getSkillBlurb` helper in `content/data/skills.ts` | ◧ working tree, not yet committed |
| Phase 11 — performance pass: every always-on loop pauses offscreen via a shared `lib/useInViewport.ts` IntersectionObserver hook (`StarsBackground`, `ShootingStars`, `BackgroundBeams`, `OrbitingSkills`); `OrbitingSkills` rewritten to drive its orbit imperatively (ref-written transforms, zero per-frame React re-renders); `next.config.mjs` `optimizePackageImports` (motion / lucide / nivo); deleted unused 1.29 MB `hero.splinecode` + the dead `3DCard`/`CardShadcn`/`meteors` components; trimmed dead `useSceneStore` fields; gated the reduced-motion spiral splash so it no longer mounts the GSAP canvas | ◧ working tree, not yet committed |
| Phase 12 — PageSpeed perf pass: `loading="lazy" decoding="async"` on the 30 below-the-fold brand `<img>` in `orbiting-skills.tsx` (kills React 19 Float's auto-preload — **−70.5 KB / 30 requests** off the initial-load critical path); modern `browserslist` in `package.json` (Baseline-2023, trims module-chunk transpilation); light-trimmed the post-Enter Hero reveal cascade (~4.5 s → ~3.4 s, in `Hero.tsx` / `SpiralSplash.tsx` / `ScrollHint.tsx`). Tested **and reverted** a `next/dynamic` below-the-fold section split (proved inert — `ssr:true` doesn't defer hydration). Caveat: the Enter-gated splash means Lighthouse measures the splash, not content, so lab LCP/TBT stay splash-dominated — user chose to keep the Enter-only gate (no auto-reveal) | ◧ working tree, not yet committed |
| Phase 13 — LA History broadsheet case study: bespoke editorial `/work/la-history` page (`components/laHistory/casestudy/*`, scoped `.lah-cs` in `styles/casestudy.css`) branched in `app/work/[slug]/page.tsx`. `ScrollExpandCover` scroll-hijack cover (video grows to fill, releases into the article; keyboard-advanceable; static fallback under reduced-motion); `CaseStudyShell` `.anim-ok` motion gate; `SectionRail` reading-position rail; text-animation primitives (`Reveal` / `SplitText` / `WhisperText` / `ScrollRevealWords` / `ShimmerText` teal shine); live steppable `TutorTranscript`; `ZoomParallax` screenshot montage; `Gazetteer` / `ResultsBars` / `DustMotes`. Interaction polish: cover hint uses `ShimmerText` (green shine, `--shimmer-base: var(--accent)`) + a continuously-bobbing green down-arrow; the `TutorTranscript` step button's arrow bobs continuously (CSS `bsArrowBob` / `bsCoverArrowBob`, frozen by the global reduced-motion clamp). Interface screenshots are still placeholders | ◧ working tree, not yet committed |
| Phase 14 — BiLSTM "sewn" case study: bespoke `/work/bilstm-vs-ffnn` page (`components/bilstm/casestudy/*`, scoped `.bl-cs`) replacing the old MDX + Nivo `viz-bilstm` charts and its starfield. Interactive stage (cover / reorder / watch-it-read, threads per word from the real models), word cleaner, cords, care label, running vs chain stitch, cross-stitch bars, one-stitch-per-comment scarves, tug of war, fold-out tables, answer patch, loose ends. Play-once IntersectionObserver arrivals + GSAP; finished page under reduced motion / no JS. Removed `components/viz-bilstm/`, `StarfieldBackground` and `@nivo/heatmap` | ✓ |
| Phase 15 — AI & Developer Wages broadsheet: bespoke `/work/econometrics-final` page (`components/econWages/casestudy/*`, scoped `.ew-cs`) — interactive `LeadStory` years slider + live chart, bento of ticking figures, theory ledger, combined regression/summary table, `WageLevers` coefficient bars, `EconRail` scroll-spy. Follow-up pass: plain-language copy rewrite for non-economists; centered "What moves a developer's wage" header with a shared section divider; pulsing slider handle; literature timeline restyled as press clippings with a layout-synced spark running down the spine | ✓ |
| Phase 16 — Reddit Sentiment "jukebox" case study: bespoke `/work/reddit-sentiment` page (`components/redditSentiment/casestudy/*`, scoped `.rs-cs`) replacing the MDX page and its `BackgroundBeams` backdrop (both deleted, with the old page's four chart PNGs; `report.pdf` kept). A playable jukebox (58 one-week singles and 23 three-month LPs to call hit or flop, coin, Play all, synthesized sound), answer + playlist, a VADER sound check with a VU gauge, the "background noise" chart board (scatter + luck band, tuner, knob, luck meter), a 3D crate of 23 LPs, the VADER/RoBERTa crossfader, a flip-side record, swinging "out of order" tags and a neon closing sign with a pull chain. Play-once arrivals + GSAP engines; the finished page under reduced motion / no JS | ✓ |

## Known follow-ups (not blocking launch)

- **AI Wages: large log-point coefficients are shown as linear percents.** The page (and paper) read coefficients as "% higher" directly, which only holds for small values: country `1.318` is shown as ~131.8% but is really ≈ ×3.7 (+274%); firm size `0.274` → +31.5%, not 27.4%. Fix in `content/data/econWages/caseStudy.ts` lever `note`s if the paper is corrected.
- **Custom domain** (currently `eduardorebollar.vercel.app`).
- **Recorded demo / screenshots** for LA History — the broadsheet's `ZoomParallax` montage references `public/la-history/screens/*.webp` (welcome / map / quiz / concept-map / dashboard / breakdown / gallery / build-map), but these are still placeholders awaiting real captures of the live app.
- **Sweep over remaining mid-sized PNGs** (270–350 KB each in `public/projects/`) — would save ~150–200 KB.
- **`remark-gfm`** is installed but not wired into `next.config.mjs` — either re-add via the Turbopack string-ref form or drop the dep.
- **Bundle analyzer pass** — run `bun run analyze` to surface dep-side optimization opportunities (Cytoscape, Leaflet, and the Nivo bundle are the obvious heavy hitters; they're route-scoped, but worth a check).
- **Defer below-the-fold section hydration** — all six sections hydrate on initial load (the main TBT cost, and it runs behind the splash). `next/dynamic({ ssr: true })` does **not** help (Phase 12 confirmed the chunk stays eager); the real lever is true viewport-gated lazy hydration, which is complex/risky — only worth it against a measured Lighthouse baseline. The PSI keyless API is globally 429-throttled, so measure via pagespeed.web.dev manually or local `npx lighthouse`.
- **`backdrop-blur-md` performance** — now respects `prefers-reduced-transparency: reduce` globally. If Speed Insights flags INP/CLS regressions on low-end Android specifically, consider a lite-mode/GPU-tier gate on top.
- **Journey timeline photos** — Education/Experience items support an optional `images?: MediaImage[]` (each with optional `zoom` / `objectPosition` crop controls). The Occidental College + Occidental ITS entries now carry real photos (`public/journey/*.jpg`); remaining entries still show a dashed placeholder until photos are added in `content/data/{education,experience}.ts`.

## When something feels off

- **The deployed page is blank or rendering wrong?** Check the served HTML for `BAILOUT_TO_CLIENT_SIDE_RENDERING` — Next 16 emits this when a server component contains `dynamic({ ssr: false })`. We had this bug once (`36fe738`); recurrence is the same fix pattern.
- **A new MDX file isn't appearing at `/work/<slug>`?** Register it in `lib/mdx.ts`'s `projectMDX` map — the build relies on explicit static imports, not filesystem scan.
- **OG image fails to build for a new slug?** Check `app/work/[slug]/opengraph-image.tsx` for any `<div>` with multiple children missing `display: flex`.
- **Spline backdrop doesn't appear on a `/work/[slug]` page?** It's the only Spline mount left (`SkillsBackdrop`). It only renders when `initialized && hasWebGL2 && !isMobile && !reducedMotion`; OS-level reduced-motion silently shows the `gradient-dots` fallback instead — toggle via DevTools Rendering → "Emulate prefers-reduced-motion: no-preference" to confirm. (The hero and Skills sections no longer use Spline at all.)
- **`/work` Spline backdrop reads charcoal grey, not black?** The scene bakes in a ~#121212 canvas background whose alpha can't be overridden from react-spline; `SkillsBackdrop` crushes it with a `[filter:contrast(1.6)]` on `<SplineScene />`. Bump the contrast if grey remains; ease it down if the particles start clipping.
- **A starfield / the skill orbit won't animate even with motion enabled?** Each loop is gated on `useInViewport` — it only runs while its element intersects the viewport. If a section is `display:none` or zero-height, the observer reports out-of-view and the loop stays paused by design.
- **A nav link only scrolls sometimes?** Next `<Link>` hash navigation is a no-op when the URL hash already matches the target. `Nav.tsx`'s `scrollToSection` drives the scroll explicitly to fix this — new nav links should route through it (or `scrollToBottom`/`scrollToWorkControls`), not bare `<Link href="#…">`.
- **All ~30 brand icons preload at once on first load (PageSpeed flags startup contention)?** The raw `<img src="/brand/*.svg">` in `orbiting-skills.tsx` must keep `loading="lazy"` — React 19 Float auto-preloads any *eager* server-rendered `<img>`, even below the fold. Check the served HTML's `<head>` for `<link rel="preload" as="image" href="/brand/…">`; if they're back, a brand `<img>` lost its `loading="lazy"`.
- **A LA History case-study animation (shimmer, reveal, bob) doesn't run even with motion enabled?** All of it is gated on `.lah-cs.anim-ok …`. `CaseStudyShell` only adds `.anim-ok` when `prefers-reduced-motion` is *not* set — toggle via DevTools Rendering → "Emulate prefers-reduced-motion: no-preference" to confirm. The `ShimmerText` glint additionally needs `.is-shimmering` (added on scroll-in, removed offscreen) — if a shimmer shows the solid base color but never sweeps, it's offscreen per the observer or the delay hasn't elapsed.
- **`ShimmerText` shows the wrong base color (grey, not the teal accent)?** The default `--shimmer-base` is `var(--fg-mute)` (grey). Teal labels must opt in — `.lbl.bs-shimmer` does it globally; for one-off cases (e.g. the cover hint) set `--shimmer-base: var(--accent)` on a wrapping rule.
- **AI Wages timeline spark flashes a node early/late?** The per-row delay comes from `--tl-at`, measured in `WageTimeline` from each `.ew-tl-item::before` computed `top`/`height`. If you move the nodes or change the spark/track geometry, keep `TRACK_TOP` / `TRACK_INSET` / `SPARK_LEN` in `WageTimeline.tsx` in step with `.ew-tl-spark` (top 10px / bottom 12px, 80px spark) in `casestudy.css`. The spark `<li>` is the list's first child, so era rules can't rely on `:first-child` (the first era is `.ew-tl-spark + .ew-tl-era`).
- **A drop cap splits a number on the AI Wages timeline (e.g. "9 5 developers")?** `.ew-tl-body p::first-letter` floats the first glyph. Start each `literature[].finding` with a word, not a digit.
- **The LA History cover traps scroll / won't release into the article?** `ScrollExpandCover` hijacks wheel/touch until the media fully expands; it deliberately releases (and skips the hijack) when `window.scrollY > 5` on load (deep reload/restore) or on an in-app SPA nav (`routeState.spaNavigated`). Keyboard users advance via Arrow/PageDown/Enter/Space. Reduced-motion never engages the hijack at all (static still).
