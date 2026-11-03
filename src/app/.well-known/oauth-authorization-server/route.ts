import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/config/site";

export const runtime = "edge";

export async function GET() {
  const oauthConfig = {
    issuer: SITE_URL,
    authorization_endpoint: `${SITE_URL}/login`,
    token_endpoint: `${SITE_URL}/api/auth/token`,
    jwks_uri: `${SITE_URL}/.well-known/jwks.json`,
    scopes_supported: ["openid", "profile", "email", "health_records:read"],
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: ["client_secret_post", "client_secret_basic", "none"],
    code_challenge_methods_supported: ["S256"],
    service_documentation: `${SITE_URL}/services`,
    agent_auth: {
      skill: `${SITE_URL}/auth.md`,
      auth_md: `${SITE_URL}/auth.md`,
      register_uri: `${SITE_URL}/invite/accept`,
      claim_uri: `${SITE_URL}/invite/accept`,
      claim_endpoint: `${SITE_URL}/invite/accept`,
      identity_endpoint: `${SITE_URL}/api/auth/token`,
      revocation_uri: `${SITE_URL}/api/auth/token`,
      revocation_endpoint: `${SITE_URL}/api/auth/token`,
      identity_types_supported: ["identity_assertion", "anonymous"],
      supported_identity_types: [
        "identity_assertion",
        "anonymous",
        "bearer_jwt",
        "client_credentials",
        "api_key",
      ],
      identity_assertion: {
        assertion_types_supported: [
          "urn:ietf:params:oauth:token-type:id-jag",
          "verified_email",
        ],
      },
      anonymous: {
        credential_types_supported: ["token", "api_key"],
      },
      credential_types_supported: ["token", "api_key"],
      supported_credential_types: ["token", "api_key"],
      events_supported: [
        "https://schemas.openid.net/secevent/oauth/event-type/token-revocation",
      ],
    },
  };

  return NextResponse.json(oauthConfig, {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
