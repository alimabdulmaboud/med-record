import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createFamilyService } from "@/lib/family/service";
import type { CreatePersonInput } from "@/types/family";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  let familyId = searchParams.get("familyId");

  if (!familyId) {
    const { data: membership } = await supabase
      .from("family_members")
      .select("family_id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();
    familyId = membership?.family_id ?? null;
  }

  if (!familyId) {
    return NextResponse.json({ people: [] });
  }

  const service = createFamilyService(supabase);
  const people = await service.getFamilyPersons(familyId);
  return NextResponse.json({ people });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as CreatePersonInput & { family_id?: string };
    if (!body?.name || !body?.birth_date || !body?.sex) {
      return NextResponse.json(
        { error: "name, birth_date, and sex are required" },
        { status: 400 }
      );
    }

    let familyId = body.family_id;
    if (!familyId) {
      const { data: membership } = await supabase
        .from("family_members")
        .select("family_id")
        .eq("user_id", user.id)
        .eq("role", "manager")
        .limit(1)
        .maybeSingle();
      familyId = membership?.family_id;
    }

    if (!familyId) {
      return NextResponse.json({ error: "Family space not found" }, { status: 404 });
    }

    const service = createFamilyService(supabase);
    const person = await service.createPerson(familyId, body, user.id);
    return NextResponse.json({ person }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Failed to create person" },
      { status: 400 }
    );
  }
}
