import createMDX from '@next/mdx';
import bundleAnalyzer from '@next/bundle-analyzer';

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

const withMDX = createMDX({
  // MDX plugins (remark-gfm, etc.) are added in Step 8 using Turbopack-
  // compatible string-reference form (Next 16 cannot serialize function
  // plugin refs).
});

const isDev = process.env.NODE_ENV === 'development';

/** In development, React rebuilds error messages with eval and Vercel loads debug analytics. */
const devScripts = isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : '';

/** Vercel's comment toolbar, which it adds to preview deployments only. */
const toolbar =
  process.env.VERCEL_ENV === 'preview'
    ? ' https://vercel.live https://vercel.com https://assets.vercel.com wss://ws-us3.pusher.com blob:'
    : '';

/**
 * Where a page may load things from. A new outside address (a map, a video, a
 * script) has to be added here. Fonts, video files and requests use default-src.
 *
 * 'unsafe-inline' scripts: Next writes scripts into the HTML of every page. A nonce
 * for them would mean building each page again on every visit, instead of serving
 * the finished file. script-src-attr still refuses onclick="…" and onerror="…",
 * which is how code in injected HTML usually runs.
 */
const contentSecurityPolicy = [
  `default-src 'self'${toolbar}`,
  `script-src 'self' 'unsafe-inline'${devScripts}${toolbar}`,
  `script-src-attr 'none'`,
  `style-src 'self' 'unsafe-inline'${toolbar}`,
  `img-src 'self' data: https://server.arcgisonline.com https://img.youtube.com${toolbar}`,
  `frame-src https://www.youtube-nocookie.com${toolbar}`,
  `object-src 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `frame-ancestors 'none'`,
].join('; ');

/** Vercel adds Strict-Transport-Security by itself. */
const securityHeaders = [
  // Report-Only: the browser lists what the policy would block, but blocks nothing.
  { key: 'Content-Security-Policy-Report-Only', value: contentSecurityPolicy },
  // Report-Only can't stop other sites from framing a page, so this does.
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Don't go stricter: YouTube's player refuses to play when it can't see the site's address.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // The microphone is for voice input in the LA History game.
  {
    key: 'Permissions-Policy',
    value: 'camera=(), display-capture=(), geolocation=(), microphone=(self), payment=(), usb=()',
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  // Barrel-import tree-shaking: only pull the icons/charts/motion helpers each
  // module actually uses, instead of the package's full index. No behavior
  // change — purely a smaller-bundle hint.
  experimental: {
    optimizePackageImports: [
      'motion',
      'lucide-react',
    ],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    // Next 16 only honors `quality` values listed here (default is [75]).
    // 95 is used for the Journey photos so the optimizer doesn't add
    // recompression softness on top of modest-res source shots.
    qualities: [75, 95],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default withBundleAnalyzer(withMDX(nextConfig));
