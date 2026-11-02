import { SITE_URL } from "@/lib/config/site";

export interface AgentDiscoveryLink {
  href: string;
  rel: string;
  type?: string;
  title?: string;
}

export const AGENT_DISCOVERY_LINKS: AgentDiscoveryLink[] = [
  {
    href: "/.well-known/api-catalog",
    rel: "api-catalog",
    type: "application/linkset+json",
    title: "Bseha API Catalog",
  },
  {
    href: "/.well-known/ai-catalog.json",
    rel: "ai-catalog",
    type: "application/json",
    title: "Bseha Agentic Resource Discovery (ARD) Manifest",
  },
  {
    href: "/services",
    rel: "service-doc",
    type: "text/html",
    title: "Bseha Services & Clinical API Documentation",
  },
  {
    href: "/openapi.json",
    rel: "service-desc",
    type: "application/vnd.oai.openapi+json",
    title: "Bseha OpenAPI 3.0 Specification",
  },
  {
    href: "/.well-known/mcp/server-card.json",
    rel: "mcp-server-card",
    type: "application/json",
    title: "Bseha Model Context Protocol (MCP) Server Card",
  },
  {
    href: "/.well-known/oauth-protected-resource",
    rel: "oauth-protected-resource",
    type: "application/json",
    title: "Bseha OAuth 2.0 Protected Resource Metadata (RFC 9728)",
  },
  {
    href: "/.well-known/agent-skills/index.json",
    rel: "agent-skills",
    type: "application/json",
    title: "Bseha Agent Skills Discovery Index",
  },
  {
    href: "/auth.md",
    rel: "author-authorization",
    type: "text/markdown",
    title: "Bseha Agent Authentication & Registration Guide",
  },
];

/**
 * Formats an array of link targets into an RFC 8288 compliant Link header string.
 * Example: </.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"
 */
export function formatRfc8288LinkHeader(
  links: AgentDiscoveryLink[] = AGENT_DISCOVERY_LINKS
): string {
  return links
    .map((link) => {
      let entry = `<${link.href}>; rel="${link.rel}"`;
      if (link.type) entry += `; type="${link.type}"`;
      if (link.title) entry += `; title="${link.title}"`;
      return entry;
    })
    .join(", ");
}

export function getAgentDiscoveryLinkHeader(): string {
  return formatRfc8288LinkHeader(AGENT_DISCOVERY_LINKS);
}
