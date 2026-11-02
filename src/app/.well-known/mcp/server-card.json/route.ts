import { NextResponse } from "next/server";
import { getMcpServerCard } from "@/lib/agent/mcp-card";

export const runtime = "edge";

export async function GET() {
  const card = getMcpServerCard();

  return NextResponse.json(card, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
