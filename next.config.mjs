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
      {
        source: '/.well-known/oauth-protected-resource.json',
        destination: '/.well-known/oauth-protected-resource',
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/',
        headers: [
          {
            key: 'Link',
            value:
              '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json", </.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/json", </services>; rel="service-doc"; type="text/html", </openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json", </.well-known/mcp/server-card.json>; rel="mcp-server-card"; type="application/json", </.well-known/oauth-protected-resource>; rel="oauth-protected-resource"; type="application/json", </.well-known/agent-skills/index.json>; rel="agent-skills"; type="application/json", </auth.md>; rel="author-authorization"; type="text/markdown"',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
