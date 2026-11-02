import { describe, it, expect } from "vitest";
import { GET } from "../oauth-protected-resource/route";

describe("OAuth 2.0 Protected Resource Metadata (RFC 9728)", () => {
  it("serves valid RFC 9728 metadata with required fields", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");

    const json = await res.json();
    expect(json.resource).toBe("https://bseha.cc/api");
    expect(json.authorization_servers).toContain("https://bseha.cc");
    expect(Array.isArray(json.scopes_supported)).toBe(true);
    expect(json.scopes_supported).toContain("health_records:read");
    expect(json.bearer_methods_supported).toContain("header");
    expect(json.resource_documentation).toBe("https://bseha.cc/services");
  });
});
