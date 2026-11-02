import { SITE_URL, BRAND_NAME_AR, BRAND_NAME_EN } from "@/lib/config/site";

export interface ArdHost {
  name: string;
  url: string;
  description: string;
  contact?: string;
}

export interface ArdEntry {
  id: string; // urn:air:<domain>:<namespace>:<name>
  displayName: string;
  type: string; // IANA media type
  description: string;
  url: string;
  representativeQueries: string[];
}

export interface ArdManifest {
  specVersion: string;
  host: ArdHost;
  entries: ArdEntry[];
}

export function getArdManifest(): ArdManifest {
  return {
    specVersion: "1.0",
    host: {
      name: `${BRAND_NAME_AR} (${BRAND_NAME_EN})`,
      url: SITE_URL,
      description:
        "Multi-clinic SaaS platform for specialized clinical workflows and patient health record management.",
      contact: "support@bseha.cc",
    },
    entries: [
      {
        id: "urn:air:bseha.cc:mcp:server-card",
        displayName: "Bseha Model Context Protocol (MCP) Server",
        type: "application/json",
        description:
          "Standardized MCP Server Card (SEP-1649) advertising available tools, clinical scoring engines, and public medical queries.",
        url: `${SITE_URL}/.well-known/mcp/server-card.json`,
        representativeQueries: [
          "Connect to Bseha MCP server",
          "Search clinic tools and diagnostic engines",
          "Use Bseha medical tools in Claude or Cursor",
        ],
      },
      {
        id: "urn:air:bseha.cc:api:openapi-spec",
        displayName: "Bseha OpenAPI 3.0 Specification",
        type: "application/vnd.oai.openapi+json",
        description:
          "OpenAPI 3.0 REST API catalog covering clinic services, public verification, and authentication endpoints.",
        url: `${SITE_URL}/openapi.json`,
        representativeQueries: [
          "REST API documentation for Bseha",
          "Fetch OpenAPI JSON schema for clinical endpoints",
          "Integrate with clinic booking and queue API",
        ],
      },
      {
        id: "urn:air:bseha.cc:skills:agent-skills-index",
        displayName: "Bseha Agent Skills Directory",
        type: "application/json",
        description:
          "Agent Skills RFC discovery index for clinical workflows, growth evaluation, and digital prescription checks.",
        url: `${SITE_URL}/.well-known/agent-skills/index.json`,
        representativeQueries: [
          "Find Bseha AI agent skills",
          "WHO growth chart calculation skills",
          "Verify digital prescription QR authenticity",
        ],
      },
      {
        id: "urn:air:bseha.cc:auth:oauth-protected-resource",
        displayName: "Bseha OAuth 2.0 Protected Resource Metadata",
        type: "application/json",
        description:
          "RFC 9728 metadata detailing resource identifiers, authorization servers, and supported OAuth scopes.",
        url: `${SITE_URL}/.well-known/oauth-protected-resource`,
        representativeQueries: [
          "How to authenticate with Bseha API",
          "OAuth scopes supported by Bseha",
          "Agent onboarding and token acquisition",
        ],
      },
      {
        id: "urn:air:bseha.cc:docs:auth-md",
        displayName: "Bseha Agent Auth.md Specification",
        type: "text/markdown",
        description:
          "Human and machine-readable instructions for agent registration, zero-trust clinical privacy, and invitation claiming.",
        url: `${SITE_URL}/auth.md`,
        representativeQueries: [
          "Agent registration guidelines",
          "Bseha clinic invitation-only security model",
          "Machine-to-machine client credentials onboarding",
        ],
      },
    ],
  };
}
