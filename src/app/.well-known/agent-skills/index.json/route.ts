import { NextResponse } from "next/server";
import { getAgentSkillsIndex } from "@/lib/agent/skills-catalog";

export const runtime = "edge";

export async function GET() {
  const index = getAgentSkillsIndex();

  return NextResponse.json(index, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
