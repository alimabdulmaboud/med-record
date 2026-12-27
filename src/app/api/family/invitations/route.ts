import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createInvitationsService,
  validateInvitationInput,
} from "@/lib/family/invitations-service";
import type { FamilyRole } from "@/types/family";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const familyId = searchParams.get("familyId");

  if (!familyId) {
    return NextResponse.json({ error: "familyId is required" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const service = createInvitationsService(supabase);
  const invitations = await service.listInvitations(familyId);
  return NextResponse.json({ invitations });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      familyId,
      invitedEmail,
      invitedLabel,
      role = "manager",
    }: {
      familyId?: string;
      invitedEmail?: string;
      invitedLabel?: string;
      role?: FamilyRole;
    } = body;

    if (!familyId || !invitedEmail) {
      return NextResponse.json(
        { error: "familyId and invitedEmail are required" },
        { status: 400 }
      );
    }

    const validation = validateInvitationInput(invitedEmail, role);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const service = createInvitationsService(supabase);
    const result = await service.createInvitation({
      familyId,
      invitedBy: user.id,
      invitedEmail,
      invitedLabel,
      role,
    });

    if (!result.invitation) {
      return NextResponse.json(
        { error: result.error || "Failed to create invitation" },
        { status: 400 }
      );
    }

    return NextResponse.json({ invitation: result.invitation }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const invitationId = searchParams.get("id");
  const familyId = searchParams.get("familyId");

  if (!invitationId || !familyId) {
    return NextResponse.json(
      { error: "id and familyId are required" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const service = createInvitationsService(supabase);
  const ok = await service.revokeInvitation(invitationId, familyId, user.id);

  if (!ok) {
    return NextResponse.json(
      { error: "Failed to revoke invitation" },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
