import { describe, it, expect } from "vitest";
import { GET as getAuthMd } from "../route";
import { GET as getOauthServer } from "../../.well-known/oauth-authorization-server/route";

describe("Auth.md & Agent Auth Metadata Verification", () => {
  it("serves valid /auth.md with registration instructions and endpoints", async () => {
    const res = await getAuthMd();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/markdown");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");

    const text = await res.text();
    expect(text).toContain("# auth.md");
    expect(text).toContain("https://bseha.cc/.well-known/oauth-authorization-server");
    expect(text).toContain("https://bseha.cc/.well-known/oauth-protected-resource");
    expect(text).toContain("https://bseha.cc/invite/accept");
    expect(text).toContain("Row Level Security");
  });

  it("includes agent_auth block in /.well-known/oauth-authorization-server", async () => {
    const res = await getOauthServer();
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.agent_auth).toBeDefined();
    expect(json.agent_auth.skill).toBe("https://bseha.cc/auth.md");
    expect(json.agent_auth.auth_md).toBe("https://bseha.cc/auth.md");
    expect(json.agent_auth.register_uri).toBe("https://bseha.cc/invite/accept");
    expect(json.agent_auth.claim_uri).toBe("https://bseha.cc/invite/accept");
    expect(json.agent_auth.identity_types_supported).toContain("identity_assertion");
    expect(json.agent_auth.identity_types_supported).toContain("anonymous");
    expect(json.agent_auth.identity_assertion.assertion_types_supported).toContain("urn:ietf:params:oauth:token-type:id-jag");
    expect(json.agent_auth.supported_identity_types).toContain("bearer_jwt");
    expect(json.agent_auth.supported_credential_types).toContain("token");
  });
});
