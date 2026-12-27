import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createFamilyService } from "@/lib/family/service";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ authenticated: false });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ authenticated: false });
    }

    // Check existing family membership
    const { data: memberships } = await supabase
      .from("family_members")
      .select("family_id, role, families(id, name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1);

    let familyId: string | null = memberships?.[0]?.family_id ?? null;
    let role: string = memberships?.[0]?.role ?? "manager";
    const familyObj = memberships?.[0]?.families as { id?: string; name?: string } | null;
    let familyName: string = familyObj?.name || "عائلتي";

    // Auto-provision a family space for newly signed-up users
    if (!familyId) {
      const displayName =
        typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()
          ? `عائلة ${user.user_metadata.full_name.trim()}`
          : "عائلتي";

      const { data: createdFamily, error: famErr } = await supabase
        .from("families")
        .insert({ name: displayName })
        .select("id, name")
        .single();

      if (famErr || !createdFamily) {
        return NextResponse.json(
          { authenticated: true, error: "تعذر تهيئة فضاء العائلة" },
          { status: 500 }
        );
      }

      const { error: memErr } = await supabase.from("family_members").insert({
        family_id: createdFamily.id,
        user_id: user.id,
        role: "manager",
      });

      if (memErr) {
        return NextResponse.json(
          { authenticated: true, error: "تعذر ربط العضوية بفضاء العائلة" },
          { status: 500 }
        );
      }

      familyId = createdFamily.id;
      familyName = createdFamily.name;
      role = "manager";
    }

    const service = createFamilyService(supabase);
    const people = await service.getFamilyPersons(familyId!);

    return NextResponse.json({
      authenticated: true,
      userId: user.id,
      email: user.email,
      familyId,
      familyName,
      role,
      people,
    });
  } catch {
    return NextResponse.json({ authenticated: false });
  }
}
