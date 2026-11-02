import { describe, it, expect } from "vitest";
import { DNS_AID_CONFIG, generateBindZoneRecords } from "../dns-aid";

describe("DNS for AI Discovery (DNS-AID)", () => {
  it("defines standard DNS-AID HTTPS and TXT records", () => {
    expect(DNS_AID_CONFIG.records).toHaveLength(3);

    const indexRecord = DNS_AID_CONFIG.records.find(
      (r) => r.name === "_index._agents.bseha.cc."
    );
    expect(indexRecord).toBeDefined();
    expect(indexRecord?.type).toBe("HTTPS");
    expect(indexRecord?.priority).toBe(1);
    expect(indexRecord?.params?.alpn).toBe("h2,h3");
    expect(indexRecord?.params?.endpoint).toBe("/.well-known/ai-catalog.json");

    const a2aRecord = DNS_AID_CONFIG.records.find(
      (r) => r.name === "_a2a._agents.bseha.cc."
    );
    expect(a2aRecord).toBeDefined();
    expect(a2aRecord?.type).toBe("HTTPS");
    expect(a2aRecord?.params?.endpoint).toBe("/mcp");
  });

  it("generates well-formed BIND master zone records with parameters", () => {
    const bindZone = generateBindZoneRecords();
    expect(bindZone).toContain("_index._agents.bseha.cc.");
    expect(bindZone).toContain("IN HTTPS 1 bseha.cc.");
    expect(bindZone).toContain('alpn="h2,h3"');
    expect(bindZone).toContain('endpoint="/.well-known/ai-catalog.json"');
    expect(bindZone).toContain("_a2a._agents.bseha.cc.");
    expect(bindZone).toContain("_agents.bseha.cc.");
    expect(bindZone).toContain("v=aid1;");
  });
});
