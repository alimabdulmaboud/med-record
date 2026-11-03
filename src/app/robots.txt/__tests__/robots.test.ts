import { describe, it, expect } from "vitest";
import { GET } from "../route";

describe("robots.txt Content Signals & Directives", () => {
  it("serves robots.txt with Content-Signal directive and header", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/plain");
    expect(res.headers.get("Content-Signal")).toBe(
      "ai-train=no, search=yes, ai-input=no"
    );

    const text = await res.text();
    expect(text).toContain(
      "Content-Signal: ai-train=no, search=yes, ai-input=no"
    );
    expect(text).toContain("User-agent: *");
    expect(text).toContain("Allow: /services");
    expect(text).toContain("Disallow: /admin/");
    expect(text).toContain("Disallow: /clinic/");
    expect(text).toContain("Disallow: /doctor/");
    expect(text).toContain("Sitemap: https://bseha.cc/sitemap.xml");
    expect(text).toContain("Agentmap: https://bseha.cc/.well-known/ai-catalog.json");
  });
});
