import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/config/site";

export const runtime = "edge";

export async function GET() {
  const oidcConfig = {
    issuer: SITE_URL,
    authorization_endpoint: `${SITE_URL}/login`,
    token_endpoint: `${SITE_URL}/api/auth/token`,
    userinfo_endpoint: `${SITE_URL}/api/auth/userinfo`,
    jwks_uri: `${SITE_URL}/.well-known/jwks.json`,
    scopes_supported: ["openid", "profile", "email", "health_records:read"],
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: ["client_secret_post", "client_secret_basic", "none"],
    code_challenge_methods_supported: ["S256"],
    subject_types_supported: ["public"],
    id_token_signing_alg_values_supported: ["RS256"],
    service_documentation: `${SITE_URL}/services`,
  };

  return NextResponse.json(oidcConfig, {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
