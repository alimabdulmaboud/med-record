import { describe, it, expect } from "vitest";
import {
  AGENT_DISCOVERY_LINKS,
  formatRfc8288LinkHeader,
  getAgentDiscoveryLinkHeader,
} from "../discovery";

describe("Agent Discovery & RFC 8288 Link Headers", () => {
  it("contains all critical agent-readiness link relations", () => {
    const rels = AGENT_DISCOVERY_LINKS.map((link) => link.rel);

    // Verify presence of required relations
    expect(rels).toContain("api-catalog");
    expect(rels).toContain("ai-catalog");
    expect(rels).toContain("service-doc");
    expect(rels).toContain("service-desc");
    expect(rels).toContain("mcp-server-card");
    expect(rels).toContain("oauth-protected-resource");
    expect(rels).toContain("agent-skills");
    expect(rels).toContain("author-authorization");
  });

  it("formats valid RFC 8288 Link header syntax with uri-reference, rel and type", () => {
    const header = getAgentDiscoveryLinkHeader();
    expect(header).toContain('</.well-known/api-catalog>; rel="api-catalog"');
    expect(header).toContain('</.well-known/ai-catalog.json>; rel="ai-catalog"');
    expect(header).toContain('</services>; rel="service-doc"');
    expect(header).toContain('</openapi.json>; rel="service-desc"');
    expect(header).toContain('</.well-known/mcp/server-card.json>; rel="mcp-server-card"');
    expect(header).toContain('</.well-known/oauth-protected-resource>; rel="oauth-protected-resource"');
    expect(header).toContain('</.well-known/agent-skills/index.json>; rel="agent-skills"');
    expect(header).toContain('</auth.md>; rel="author-authorization"');
  });

  it("handles custom link arrays gracefully", () => {
    const custom = formatRfc8288LinkHeader([
      { href: "/custom", rel: "custom-rel", type: "text/plain" },
    ]);
    expect(custom).toBe('</custom>; rel="custom-rel"; type="text/plain"');
  });
});
