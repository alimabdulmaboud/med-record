import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/config/site";

export const runtime = "edge";

export async function GET() {
  const linkset = {
    linkset: [
      {
        anchor: `${SITE_URL}/api`,
        "service-desc": [
          {
            href: `${SITE_URL}/openapi.yaml`,
            type: "application/yaml",
          },
          {
            href: `${SITE_URL}/openapi.json`,
            type: "application/vnd.oai.openapi+json",
          },
        ],
        "service-doc": [
          {
            href: `${SITE_URL}/services`,
            type: "text/html",
          },
        ],
      },
    ],
  };

  return NextResponse.json(linkset, {
    status: 200,
    headers: {
      "Content-Type": "application/linkset+json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
