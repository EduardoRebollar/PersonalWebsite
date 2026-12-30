import type { Metadata, Viewport } from 'next';
import { fontClassNames } from './fonts';
import { DeviceDetector } from '@/components/a11y/DeviceDetector';
import { Nav } from '@/components/ui/nav/Nav';
import { Footer } from '@/components/ui/primitives/Footer';
import { SPLASH_SCRIPT } from '@/components/ui/backgrounds/SplashCover';
import { RouteTransition } from '@/components/ui/RouteTransition';
import { SkipToContent } from '@/components/a11y/SkipToContent';
import { site } from '@/content/data/site';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

/** The homepage's picture when it's shared, made by `scripts/share-images.mjs`. */
const shareImage = {
  url: '/og/home.jpg',
  width: 1200,
  height: 630,
  type: 'image/jpeg',
  alt: `${site.name}, above the openings of five case studies`,
};

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — Computer Science & Economics Student`,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  keywords: [
    'Eduardo Rebollar',
    'portfolio',
    'machine learning',
    'data science',
    'web development',
    'Occidental College',
    'Computer Science',
    'Economics',
  ],
  alternates: {
    canonical: '/',
  },
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: site.url,
    siteName: site.name,
    title: `${site.name} — Computer Science & Economics Student`,
    description: site.description,
    images: [shareImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${site.name} — Computer Science & Economics Student`,
    description: site.description,
    images: [shareImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#0a1018',
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontClassNames} suppressHydrationWarning>
      <head>
        {/* Puts the homepage's splash up before the first paint (SplashCover.tsx). */}
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
        <noscript>
          <style>{`
            [style*="opacity:0;"], [style*="opacity: 0;"],
            [style$="opacity:0"], [style$="opacity: 0"] { opacity: 1 !important; }
            [style*="transform:"] { transform: none !important; }
            [style*="clip-path:"] { clip-path: none !important; }
            [style*="filter:blur"] { filter: none !important; }
            /* Without a script this bar never moves, and the rule above fills it. */
            .lah-cs-progress { display: none !important; }
            /* The bar normally gets its background once the page has scrolled. */
            header.fixed { background: color-mix(in srgb, var(--color-base) 88%, transparent); }
            /* Homepage pieces that home.css hides until a script reveals them. */
            .hero-role-space { visibility: visible !important; }
            .about-reveal .tm-panel::before, .about-reveal .tm-panel::after { content: none !important; }
            .tm-comment, .about-side, .tm-char,
            .sk-head, .sk-marquee, .sk-orbit > h3,
            .jr-card, .jr-media, .jr-head, .jr-title, .jr-sub, .jr-year, .jr-dot, .jr-ring,
            .jr-bullet, .jr-pill,
            .prod-feat, .prod-feat-top, .prod-feat-foot, .prod-index-head, .bf-filter,
            .prod-index-foot, .prod-item, .prod-vis-no,
            .cc8-head, .cc8-panel, .cc8-fhead, .cc8-field, .cc8-submit, .cc8-rlabel, .cc8-foot,
            .cc8-row, .cc8-divider, .cc8-bar .sq, .cc8-bar .path,
            .cc8-bar .ic, .cc8-bar .sep, .cc8-w {
              opacity: 1 !important; transform: none !important; clip-path: none !important;
            }
          `}</style>
        </noscript>
      </head>
      <body className="font-sans" suppressHydrationWarning>
        <DeviceDetector />
        <SkipToContent />
        <Nav />
        <main id="content" className="relative z-10">
          {children}
        </main>
        <Footer />
        <RouteTransition />
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
