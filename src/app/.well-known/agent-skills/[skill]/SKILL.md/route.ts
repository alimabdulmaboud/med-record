import { NextResponse } from "next/server";
import { SKILL_DOCS } from "@/lib/agent/skills-catalog";

export const runtime = "edge";

interface RouteParams {
  params: Promise<{
    skill: string;
  }>;
}

export async function GET(request: Request, context: RouteParams) {
  const { skill } = await context.params;
  const doc = SKILL_DOCS[skill as keyof typeof SKILL_DOCS];

  if (!doc) {
    return new NextResponse("Skill not found", { status: 404 });
  }

  return new NextResponse(doc, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
