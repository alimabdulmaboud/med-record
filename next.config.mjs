/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async rewrites() {
    return [
      {
        source: '/.well-known/api-catalog.json',
        destination: '/.well-known/api-catalog',
      },
    ];
  },
};

export default nextConfig;
