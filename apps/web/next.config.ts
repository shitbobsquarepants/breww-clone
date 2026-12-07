import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    turbo: {
      root: '.',
    },
  },
  images: {
    domains: ['localhost'],
  },
};

export default nextConfig;
