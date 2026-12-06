import type { NextConfig } from 'next';
import rehypeMermaid from 'rehype-mermaid';

const nextConfig: NextConfig = {
  experimental: {
    appDir: true,
    turbo: {
      root: '.',
    },
  },
  images: {
    domains: ['localhost'],
  },
};

export default nextConfig;
