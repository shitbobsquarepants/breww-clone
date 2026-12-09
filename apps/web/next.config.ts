import type { NextConfig } from 'next';
import rehypeMermaid from 'rehype-mermaid';

const nextConfig: NextConfig = {
  images: {
    domains: ['localhost'],
  },
};

export default nextConfig;
