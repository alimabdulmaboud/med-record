import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createFamilyService } from "@/lib/family/service";
import type { UpdatePersonInput } from "@/types/family";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const service = createFamilyService(supabase);
  const person = await service.getPersonById(id);

  if (!person) {
    return NextResponse.json({ error: "Person not found" }, { status: 404 });
  }

  return NextResponse.json({ person });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as UpdatePersonInput & {
      action?: "archive" | "restore";
      family_id?: string;
    };
    const service = createFamilyService(supabase);

    if (body.action === "archive") {
      await service.archivePerson(id, user.id, body.family_id);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "restore") {
      await service.restorePerson(id, user.id, body.family_id);
      return NextResponse.json({ ok: true });
    }

    const updated = await service.updatePerson(id, body, user.id, body.family_id);
    return NextResponse.json({ person: updated });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Failed to update person" },
      { status: 400 }
    );
  }
}
