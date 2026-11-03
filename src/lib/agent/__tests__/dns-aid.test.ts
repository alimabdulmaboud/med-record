import { describe, it, expect } from "vitest";
import { DNS_AID_CONFIG, generateBindZoneRecords } from "../dns-aid";

describe("DNS for AI Discovery (DNS-AID)", () => {
  it("defines standard DNS-AID SVCB, HTTPS, and TXT records", () => {
    expect(DNS_AID_CONFIG.records.length).toBeGreaterThanOrEqual(7);

    const indexSvcbRecord = DNS_AID_CONFIG.records.find(
      (r) => r.name === "_index._agents.bseha.cc." && r.type === "SVCB"
    );
    expect(indexSvcbRecord).toBeDefined();
    expect(indexSvcbRecord?.priority).toBe(1);
    expect(indexSvcbRecord?.params?.alpn).toBe("h2,http/1.1");
    expect(indexSvcbRecord?.params?.endpoint).toBe("/.well-known/ai-catalog.json");

    const a2aSvcbRecord = DNS_AID_CONFIG.records.find(
      (r) => r.name === "_a2a._agents.bseha.cc." && r.type === "SVCB"
    );
    expect(a2aSvcbRecord).toBeDefined();
    expect(a2aSvcbRecord?.params?.alpn).toBe("a2a");
    expect(a2aSvcbRecord?.params?.endpoint).toBe("/mcp");

    const mcpSvcbRecord = DNS_AID_CONFIG.records.find(
      (r) => r.name === "_mcp._agents.bseha.cc." && r.type === "SVCB"
    );
    expect(mcpSvcbRecord).toBeDefined();
    expect(mcpSvcbRecord?.params?.alpn).toBe("mcp");

    const catalogTxtRecord = DNS_AID_CONFIG.records.find(
      (r) => r.name === "_catalog._agents.bseha.cc." && r.type === "TXT"
    );
    expect(catalogTxtRecord).toBeDefined();
    expect(catalogTxtRecord?.value).toBe("url=https://bseha.cc/.well-known/ai-catalog.json");
  });

  it("generates well-formed BIND master zone records with parameters", () => {
    const bindZone = generateBindZoneRecords();
    expect(bindZone).toContain("_index._agents.bseha.cc.");
    expect(bindZone).toContain("IN SVCB  1 bseha.cc.");
    expect(bindZone).toContain("IN HTTPS 1 bseha.cc.");
    expect(bindZone).toContain('alpn="h2,http/1.1"');
    expect(bindZone).toContain('endpoint="/.well-known/ai-catalog.json"');
    expect(bindZone).toContain("_a2a._agents.bseha.cc.");
    expect(bindZone).toContain("_mcp._agents.bseha.cc.");
    expect(bindZone).toContain("_catalog._agents.bseha.cc.");
    expect(bindZone).toContain("v=aid1;");
  });
});
