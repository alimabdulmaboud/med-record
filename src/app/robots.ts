import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config/site";

export const runtime = "edge";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/services",
          "/faq",
          "/privacy",
          "/terms",
          "/data-requests",
          "/llms.txt",
          "/manifest.json",
          "/.well-known/",
          "/mcp",
          "/openapi.yaml",
          "/openapi.json",
        ],
        disallow: [
          "/api/",
          "/family/",
          "/clinic/",
          "/doctor/",
          "/reception/",
          "/owner/",
          "/admin/",
          "/patients/",
          "/documents/",
          "/share/",
          "/emergency/",
          "/invite/",
          "/report/",
          "/login",
          "/signup",
          "/reset-password",
        ],
      },
      {
        userAgent: [
          "GPTBot",
          "ChatGPT-User",
          "Google-Extended",
          "GoogleOther",
          "PerplexityBot",
          "ClaudeBot",
          "anthropic-ai",
          "Applebot-Extended",
          "cohere-ai",
          "CCBot",
        ],
        allow: [
          "/",
          "/services",
          "/faq",
          "/llms.txt",
          "/.well-known/",
          "/mcp",
          "/openapi.yaml",
          "/openapi.json",
        ],
        disallow: [
          "/api/",
          "/family/",
          "/clinic/",
          "/doctor/",
          "/reception/",
          "/owner/",
          "/admin/",
          "/patients/",
          "/documents/",
          "/share/",
          "/emergency/",
          "/invite/",
          "/report/",
          "/login",
          "/signup",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
