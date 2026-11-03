import { describe, it, expect } from "vitest";
import { GET } from "../ai-catalog.json/route";
import { getArdManifest } from "@/lib/agent/ard-catalog";

describe("Agentic Resource Discovery (ARD) Manifest", () => {
  it("generates an ARD manifest with specVersion, host, and urn:air entries", () => {
    const manifest = getArdManifest();
    expect(manifest.specVersion).toBe("1.0");
    expect(manifest.host.name).toContain("Bseha");
    expect(manifest.host.displayName).toContain("Bseha");
    expect(manifest.host.identifier).toBe("did:web:bseha.cc");
    expect(manifest.host.url).toBe("https://bseha.cc");
    expect(Array.isArray(manifest.entries)).toBe(true);
    expect(manifest.entries.length).toBeGreaterThanOrEqual(5);

    for (const entry of manifest.entries) {
      expect(entry.identifier).toMatch(/^urn:air:bseha\.cc:[a-z0-9_-]+:[a-z0-9_-]+$/);
      expect(entry.id).toMatch(/^urn:air:bseha\.cc:[a-z0-9_-]+:[a-z0-9_-]+$/);
      expect(entry.displayName).toBeDefined();
      expect(entry.type).toBeDefined();
      expect(entry.url).toMatch(/^https:\/\/bseha\.cc/);
      expect(entry.representativeQueries.length).toBeGreaterThanOrEqual(2);
      expect(entry.representativeQueries.length).toBeLessThanOrEqual(5);
    }
  });

  it("serves /.well-known/ai-catalog.json with CORS and application/json", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");

    const json = await res.json();
    expect(json.specVersion).toBe("1.0");
    expect(json.entries.some((e: any) => e.id.includes("mcp:server-card"))).toBe(true);
    expect(json.entries.some((e: any) => e.id.includes("skills:agent-skills-index"))).toBe(true);
  });
});
