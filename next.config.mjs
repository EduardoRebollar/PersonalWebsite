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

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
};

export default withBundleAnalyzer(withMDX(nextConfig));
