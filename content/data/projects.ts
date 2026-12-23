import type { Project } from '@/types/content';

/**
 * Source of truth for the project showcase. Hero projects ship as deep MDX
 * case studies at /work/<slug>; supporting projects link to their repos.
 *
 * The Work section renders these as a featured-panel + filterable index
 * (components/sections/Projects.tsx). The array order is the index numbering
 * (01–07). Per-project `accent`/`hue` recolor the featured panel on selection;
 * `role`/`highlights` populate its meta + bullet list.
 */
export const projects: Project[] = [
  {
    slug: 'interactivity-and-interpretability',
    title: 'Interactivity & Interpretability',
    short: 'Interactivity & Interpretability',
    tagline:
      'My CS senior comps: 24 people read the same charts with and without controls. Interactive felt far easier, but wasn’t more accurate.',
    year: 2026,
    tier: 'hero',
    tech: ['Python', 'Plotly Dash', 'User study', 'Statistics'],
    accent: '#818cf8',
    hue: 245,
    role: 'HCI research · data viz',
    // Drawn from the study's own data: DTP3 coverage, eight countries, 1985–2024.
    cardImage: { src: '/projects/interactivity-and-interpretability/card.webp', invert: true },
    highlights: [
      '24 people used both versions, in four orders',
      'Same charts; only the controls switch on',
      'No difference in accuracy detected',
      'Felt far easier, took about 17% longer',
    ],
    links: {
      repo: 'https://github.com/EduardoRebollar/Interactivity-and-Interpretability-in-Data-Visualization-Dashboards',
      paper: '/projects/interactivity-and-interpretability/paper.pdf',
      poster: '/projects/interactivity-and-interpretability/poster.pdf',
    },
  },
  {
    slug: 'la-history',
    title: 'LA History',
    tagline:
      'A constructivist learning game across LA — Leaflet map, era unlocks, and a Socratic AI tutor.',
    year: 2026,
    tier: 'hero',
    tech: ['Python', 'Flask', 'Ollama'],
    accent: '#34d399',
    hue: 152,
    role: 'Full-stack · game design',
    // Griffith Observatory — Carol M. Highsmith, Library of Congress (public domain).
    cardImage: { src: '/projects/la-history/card.webp', fit: 'contain' },
    highlights: [
      '15 historic sites on a Leaflet map',
      'Era-unlock progression system',
      'Socratic AI tutor on Ollama',
      'LLM-scored concept maps',
    ],
    links: {
      demo: '/work/la-history/play',
      paper: '/projects/la-history/report.pdf',
    },
  },
  {
    slug: 'bilstm-vs-ffnn',
    title: 'BiLSTM vs FFNN for Toxicity Detection',
    short: 'BiLSTM vs FFNN',
    tagline:
      'Two AI models learn to spot toxic comments from the same examples. Does reading words in context help?',
    year: 2025,
    tier: 'hero',
    tech: ['Python', 'PyTorch', 'scikit-learn', 'ML'],
    accent: '#fb923c',
    hue: 28,
    role: 'ML · model evaluation',
    cardImage: { src: '/projects/bilstm-vs-ffnn/card.webp' },
    highlights: [
      'BiLSTM vs. feed-forward baseline',
      'Six-label toxicity classification',
      '529 fewer false alarms on common types',
      'Jigsaw dataset, one shared pipeline',
    ],
    links: {
      repo: 'https://github.com/EduardoRebollar/BiLSTM-vs-Feedforward-Neural-Networks-for-Toxicity-Detection',
      paper: '/projects/bilstm-vs-ffnn/paper.pdf',
    },
  },
  {
    slug: 'reddit-sentiment',
    title: 'Reddit Sentiment & Market Response',
    short: 'Reddit Sentiment',
    tagline:
      'Does Reddit’s mood tell you where a stock goes next? Gloomier weeks were followed by better ones, but only in the short run.',
    year: 2025,
    tier: 'hero',
    // statsmodels isn't used anywhere in the project.
    tech: ['Python', 'VADER', 'scikit-learn', 'yfinance'],
    accent: '#fb7185',
    hue: 350,
    role: 'NLP · quant analysis',
    // No `invert`: the jukebox rack image is already dark.
    cardImage: { src: '/projects/reddit-sentiment/card.webp' },
    highlights: [
      'About 900 posts from three subreddits',
      '23 companies, April to June 2023',
      'Checked one week and three months later',
      'VADER and RoBERTa agree only ~42%',
    ],
    links: {
      repo: 'https://github.com/EshanPrakash/reddit-stock-sentiment',
      paper: '/projects/reddit-sentiment/report.pdf',
    },
  },
  {
    slug: 'econometrics-final',
    title: 'AI & Developer Wages',
    short: 'AI & Developer Wages',
    tagline:
      'AI complements experience, not juniors: a wage regression on 17,498 developers from the 2025 Stack Overflow Survey.',
    year: 2026,
    tier: 'supporting',
    tech: ['Stata', 'Python', 'CSV pipeline'],
    accent: '#a78bfa',
    hue: 268,
    role: 'Econometrics',
    // "Colorful code" — Unsplash via Wikimedia Commons (CC0).
    cardImage: { src: '/projects/econometrics-final/card.webp' },
    highlights: [
      'AI × experience interaction',
      '3.3% vs 2.0% return per year of experience',
      'OLS · log annual salary',
      'Break-even at 11.4 years',
    ],
    links: {
      paper: '/projects/econometrics-final/paper.pdf',
    },
  },
  {
    slug: 'pac-mania',
    title: 'Pac-Mania',
    tagline:
      'A Space Invaders–style Java arcade game: feed oranges to a descending ghost fleet, dodge the strawberries they drop.',
    year: 2023,
    tier: 'supporting',
    tech: ['Java', 'Swing/AWT', 'TypeScript', 'OOP'],
    accent: '#fcd34d',
    hue: 47,
    role: 'Game dev',
    cardImage: { src: '/projects/pac-mania/card.webp' },
    highlights: [
      'Hand-coded pixel-art sprites',
      'Three escalating levels',
      'Projectile + hitbox collision system',
      'Ported to TypeScript, playable in-browser',
    ],
    game: 'pac-mania',
    links: {
      repo: 'https://github.com/EduardoRebollar/Pac-Mania',
    },
  },
];

export const heroProjects = projects.filter((p) => p.tier === 'hero');
export const supportingProjects = projects.filter((p) => p.tier === 'supporting');
