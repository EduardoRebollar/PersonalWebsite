# Eduardo Rebollar's portfolio

My personal site: Computer Science & Economics at Occidental College, graduating May 2027.

**Live:** [eduardorebollar.vercel.app](https://eduardorebollar.vercel.app/)

The homepage runs Hero → About → Work → Journey → Skills → Contact, and a first visit opens with a short animated intro. Five projects have a case study, each designed and drawn for its subject:

| | |
|---|---|
| [![A building drawn as a blueprint, with the title split between a static and an interactive half](public/projects/interactivity-and-interpretability/share.jpg)](https://eduardorebollar.vercel.app/work/interactivity-and-interpretability) | **[Interactivity & Interpretability](https://eduardorebollar.vercel.app/work/interactivity-and-interpretability)**<br>Do interactive charts help people read data, or only feel easier? My senior project, drawn as a blueprint. |
| [![LA History over a photo of the Griffith Observatory](public/projects/la-history/share.jpg)](https://eduardorebollar.vercel.app/work/la-history) | **[LA History](https://eduardorebollar.vercel.app/work/la-history)**<br>A map-based learning game with an AI tutor, told as a newspaper broadsheet. The game is [playable in the browser](https://eduardorebollar.vercel.app/work/la-history/play). |
| [![The words of a comment, joined by threads to two spools](public/projects/bilstm-vs-ffnn/share.jpg)](https://eduardorebollar.vercel.app/work/bilstm-vs-ffnn) | **[BiLSTM vs FFNN](https://eduardorebollar.vercel.app/work/bilstm-vs-ffnn)**<br>Two models learn to spot toxic comments. A sewn page, with one thread per model. |
| [![A neon jukebox playing a record labelled Tesla](public/projects/reddit-sentiment/share.jpg)](https://eduardorebollar.vercel.app/work/reddit-sentiment) | **[Reddit Sentiment](https://eduardorebollar.vercel.app/work/reddit-sentiment)**<br>Does Reddit's mood tell you where a stock goes next? A jukebox where every data point is a record. |
| [![A newspaper front page with a chart of developer pay](public/projects/econometrics-final/share.jpg)](https://eduardorebollar.vercel.app/work/econometrics-final) | **[AI & Developer Wages](https://eduardorebollar.vercel.app/work/econometrics-final)**<br>A wage regression on 17,498 developers, laid out as a front page. |

## Built with

Next.js 16 (App Router, Turbopack), React 19, TypeScript in strict mode, Tailwind CSS v4, Motion, GSAP and Zustand. The LA History game adds Leaflet, Cytoscape and the AI SDK. Hosted on Vercel.

## Run it locally

You need [Node.js 24](./.nvmrc) and [Bun 1.3+](https://bun.sh/docs/installation).

```bash
bun install        # install dependencies
bun run dev        # start the dev server at http://localhost:3000
```

Everything works without keys except two features. To turn them on, copy [.env.example](./.env.example) to `.env.local` and fill in:

| Variable | What it's for | Without it |
|---|---|---|
| `AI_GATEWAY_API_KEY` | The AI tutor, hints and concept-map feedback in the LA History game | Those requests fail; the rest of the game works |
| `RESEND_API_KEY` | Emailing messages from the contact form | The form offers a pre-filled email instead |

Other commands:

```bash
bun run build      # production build
bun run start      # serve the production build
bun run lint       # ESLint
bun run type-check # TypeScript, without building
bun run analyze    # bundle-size report
bun audit          # known security holes in dependencies (also runs weekly on GitHub)
```

## Folder map

```
app/                  Routes, layout, sitemap, robots, share images, 404 page
  work/<slug>/        One folder per case study, so each page loads only its own
                        fonts, styles and scripts
  api/contact/        Contact form → email through Resend
  api/la-history/     AI routes for the LA History game
components/
  sections/           The homepage sections
  ui/                 Shared pieces: primitives, nav, buttons, backgrounds
  a11y/               Reduced-motion detection, skip link
  interactivity/      ┐
  laHistory/          │
  bilstm/             ├ One folder per case study, styles included
  redditSentiment/    │   (laHistory/ also holds the game)
  econWages/          ┘
  games/              Pac-Mania, playable from the Work section
  mdx/, seo/          MDX components, structured data
content/
  data/               All the site's text and data, as typed TypeScript
  projects/           Short text versions of the case studies. They register each
                        project's address but aren't shown on the site
lib/                  Helpers and hooks; lib/server/ guards the API routes
stores/               Zustand stores
public/               Images, papers, résumé
scripts/              One-off image tools
```

## How it works

- **Motion is optional.** The server sends every case study finished. Animations are added only for visitors who allow motion, so with reduced motion, or without JavaScript, the page is complete and still.
- **Animations stop when nobody can see them.** Loops pause once they scroll out of view.
- **The intro plays once.** After a visitor presses Enter, that browser goes straight to the homepage.
- **The API routes are guarded.** Each one checks where a request comes from, its size and its shape, and limits how often a visitor can call it. A Content Security Policy covers every page.
- **Share images come from the pages themselves.** `node scripts/share-images.mjs` photographs the opening of each case study while the dev server is running, then the homepage with all five.

[CLAUDE.md](./CLAUDE.md) has the detailed notes: why things are built the way they are, and what to watch out for.

## Deploy

Pushing to `main` deploys to Vercel. Set the two variables above in the Vercel project.

## License

[MIT](./LICENSE)
