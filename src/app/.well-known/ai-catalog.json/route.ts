import { NextResponse } from "next/server";
import { getArdManifest } from "@/lib/agent/ard-catalog";

export const runtime = "edge";

export async function GET() {
  const manifest = getArdManifest();

  return NextResponse.json(manifest, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
