import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/config/site";

export const runtime = "edge";

export async function GET() {
  const metadata = {
    resource: `${SITE_URL}/api`,
    authorization_servers: [SITE_URL],
    scopes_supported: [
      "openid",
      "profile",
      "email",
      "clinic:public:read",
      "health_records:read",
    ],
    bearer_methods_supported: ["header"],
    resource_signing_alg_values_supported: ["RS256", "ES256"],
    resource_documentation: `${SITE_URL}/services`,
    service_documentation: `${SITE_URL}/services`,
  };

  return NextResponse.json(metadata, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
