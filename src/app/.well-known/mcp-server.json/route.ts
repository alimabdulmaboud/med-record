import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/config/site";

export const runtime = "edge";

export async function GET() {
  const card = {
    $schema: "https://modelcontextprotocol.io/schema/server-card.json",
    name: "myseha",
    title: "MySeha MCP Server",
    description: "Model Context Protocol server for MySeha: search clinical documentation, access public health tracking features, and retrieve clinic services.",
    version: "1.0.0",
    homepage: SITE_URL,
    transport: {
      type: "http",
      url: `${SITE_URL}/mcp`,
    },
    capabilities: {
      tools: {
        listChanged: false,
      },
      resources: {
        subscribe: false,
        listChanged: false,
      },
      prompts: {
        listChanged: false,
      },
    },
  };

  return NextResponse.json(card, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
