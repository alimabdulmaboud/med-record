import type { FamilyInvitation, FamilyMember, FamilyRole } from "@/types/family";
import { createAuditLogger } from "./audit";

const INVITATIONS_STORAGE_KEY = "med_family_invitations";
const MEMBERS_STORAGE_KEY = "med_family_members";
const DEFAULT_EXPIRY_DAYS = 7;

export interface CreateInvitationInput {
  familyId: string;
  invitedBy: string;
  invitedEmail: string;
  invitedLabel?: string;
  role?: FamilyRole;
  expiryDays?: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates email format and role for a family invitation.
 */
export function validateInvitationInput(
  email: string,
  role: FamilyRole = "manager"
): ValidationResult {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { valid: false, error: "يرجى إدخال بريد إلكتروني صحيح" };
  }
  if (role !== "manager" && role !== "viewer") {
    return { valid: false, error: "الصلاحية المختارة غير صالحة" };
  }
  return { valid: true };
}

/**
 * Checks whether an invitation is still pending, unrevoked, and unexpired.
 */
export function isInvitationActive(
  invitation: Pick<FamilyInvitation, "status" | "revoked_at" | "expires_at">,
  now: Date = new Date()
): boolean {
  if (invitation.status !== "pending" || invitation.revoked_at) {
    return false;
  }
  return new Date(invitation.expires_at).getTime() > now.getTime();
}

/**
 * Generates a URL-safe random invitation token.
 */
export function generateInvitationToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `inv-${crypto.randomUUID().replace(/-/g, "")}`;
  }
  return `inv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Supabase-backed invitations service for family co-managers & viewers.
 */
export function createInvitationsService(supabaseClient: any) {
  const auditLogger = createAuditLogger(supabaseClient);

  return {
    async listInvitations(familyId: string): Promise<FamilyInvitation[]> {
      try {
        const { data, error } = await supabaseClient
          .from("family_invitations")
          .select("*")
          .eq("family_id", familyId)
          .is("revoked_at", null)
          .order("created_at", { ascending: false });

        if (error || !data) return [];
        return data as FamilyInvitation[];
      } catch {
        return [];
      }
    },

    async createInvitation(
      input: CreateInvitationInput
    ): Promise<{ invitation: FamilyInvitation | null; error?: string }> {
      const role = input.role ?? "manager";
      const validation = validateInvitationInput(input.invitedEmail, role);
      if (!validation.valid) {
        return { invitation: null, error: validation.error };
      }

      const now = new Date();
      const expiresAt = new Date(
        now.getTime() + (input.expiryDays ?? DEFAULT_EXPIRY_DAYS) * 86400_000
      ).toISOString();
      const token = generateInvitationToken();

      try {
        const { data, error } = await supabaseClient
          .from("family_invitations")
          .insert({
            family_id: input.familyId,
            invited_by: input.invitedBy,
            invited_email: input.invitedEmail.trim().toLowerCase(),
            invited_label: input.invitedLabel?.trim() || null,
            role,
            token,
            status: "pending",
            expires_at: expiresAt,
          })
          .select("*")
          .single();

        if (error || !data) {
          return { invitation: null, error: error?.message || "تعذر إنشاء الدعوة" };
        }

        await auditLogger.logEvent({
          actorId: input.invitedBy,
          action: "invitation_created",
          entityType: "family_invitation",
          familyId: input.familyId,
          metadata: { role, invitationId: data.id },
        });

        return { invitation: data as FamilyInvitation };
      } catch {
        return { invitation: null, error: "حدث خطأ غير متوقع أثناء إنشاء الدعوة" };
      }
    },

    async revokeInvitation(
      invitationId: string,
      familyId: string,
      actorId: string
    ): Promise<boolean> {
      try {
        const now = new Date().toISOString();
        const { error } = await supabaseClient
          .from("family_invitations")
          .update({
            status: "revoked",
            revoked_at: now,
            revoked_by: actorId,
            updated_at: now,
          })
          .eq("id", invitationId)
          .eq("family_id", familyId);

        if (error) return false;

        await auditLogger.logEvent({
          actorId,
          action: "invitation_revoked",
          entityType: "family_invitation",
          familyId,
          metadata: { invitationId },
        });

        return true;
      } catch {
        return false;
      }
    },

    async acceptInvitation(
      token: string
    ): Promise<{ ok: boolean; familyId?: string; role?: FamilyRole; error?: string }> {
      try {
        const { data, error } = await supabaseClient.rpc("accept_family_invitation", {
          invite_token: token,
        });
        if (error || !data) {
          return { ok: false, error: error?.message || "رابط الدعوة غير صالح أو منتهي الصلاحية" };
        }
        return {
          ok: true,
          familyId: data.family_id,
          role: data.role as FamilyRole,
        };
      } catch {
        return { ok: false, error: "تعذر قبول الدعوة" };
      }
    },
  };
}

// ============================================================================
// LocalStorage helpers for client-side / demo mode parity
// ============================================================================

export function getStoredInvitations(): FamilyInvitation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(INVITATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FamilyInvitation[];
    return parsed.filter((inv) => !inv.revoked_at);
  } catch {
    return [];
  }
}

export function saveStoredInvitations(invitations: FamilyInvitation[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(INVITATIONS_STORAGE_KEY, JSON.stringify(invitations));
}

export function getStoredFamilyMembers(): Array<
  FamilyMember & { email?: string; label?: string }
> {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(MEMBERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function createStoredInvitation(input: {
  invitedEmail: string;
  invitedLabel?: string;
  role?: FamilyRole;
  invitedByEmail?: string;
  familyId?: string;
}): { invitation: FamilyInvitation | null; error?: string } {
  const role = input.role ?? "manager";
  const validation = validateInvitationInput(input.invitedEmail, role);
  if (!validation.valid) {
    return { invitation: null, error: validation.error };
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + DEFAULT_EXPIRY_DAYS * 86400_000).toISOString();
  const invitation: FamilyInvitation = {
    id: `inv-id-${Date.now().toString(36)}`,
    family_id: input.familyId || "fam-default",
    invited_by: input.invitedByEmail || "owner",
    invited_email: input.invitedEmail.trim().toLowerCase(),
    invited_label: input.invitedLabel?.trim() || null,
    role,
    token: generateInvitationToken(),
    status: "pending",
    accepted_by: null,
    accepted_at: null,
    revoked_at: null,
    revoked_by: null,
    expires_at: expiresAt,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  };

  const existing = (() => {
    try {
      const raw = localStorage.getItem(INVITATIONS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as FamilyInvitation[]) : [];
    } catch {
      return [];
    }
  })();

  saveStoredInvitations([invitation, ...existing]);
  return { invitation };
}

export function revokeStoredInvitation(invitationId: string, actorEmail: string = "owner"): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(INVITATIONS_STORAGE_KEY);
    const existing: FamilyInvitation[] = raw ? JSON.parse(raw) : [];
    const now = new Date().toISOString();
    const updated = existing.map((inv) =>
      inv.id === invitationId
        ? { ...inv, status: "revoked" as const, revoked_at: now, revoked_by: actorEmail, updated_at: now }
        : inv
    );
    saveStoredInvitations(updated);
    return true;
  } catch {
    return false;
  }
}

export function findStoredInvitationByToken(token: string): FamilyInvitation | null {
  const all = getStoredInvitations();
  return all.find((inv) => inv.token === token) ?? null;
}

export function acceptStoredInvitation(
  token: string,
  userEmail: string
): { ok: boolean; invitation?: FamilyInvitation; error?: string } {
  if (typeof window === "undefined") {
    return { ok: false, error: "غير متاح خارج المتصفح" };
  }
  const normalizedEmail = userEmail.trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, error: "يرجى إدخال بريد إلكتروني صحيح" };
  }

  try {
    const raw = localStorage.getItem(INVITATIONS_STORAGE_KEY);
    const existing: FamilyInvitation[] = raw ? JSON.parse(raw) : [];
    const target = existing.find((inv) => inv.token === token);

    if (!target || !isInvitationActive(target)) {
      return { ok: false, error: "رابط الدعوة غير صالح أو منتهي الصلاحية" };
    }

    if (target.invited_email.toLowerCase() !== normalizedEmail) {
      return {
        ok: false,
        error: `هذه الدعوة مخصصة للبريد الإلكتروني (${target.invited_email})`,
      };
    }

    const now = new Date().toISOString();
    const updatedInv: FamilyInvitation = {
      ...target,
      status: "accepted",
      accepted_by: normalizedEmail,
      accepted_at: now,
      updated_at: now,
    };

    const nextInvitations = existing.map((inv) => (inv.id === target.id ? updatedInv : inv));
    saveStoredInvitations(nextInvitations);

    const members = getStoredFamilyMembers();
    const filteredMembers = members.filter((m) => m.email?.toLowerCase() !== normalizedEmail);
    filteredMembers.push({
      id: `mem-${Date.now().toString(36)}`,
      family_id: target.family_id,
      user_id: normalizedEmail,
      email: normalizedEmail,
      label: target.invited_label || undefined,
      role: target.role,
      created_at: now,
      updated_at: now,
    });
    localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(filteredMembers));

    // Set active session for the invited user so they can immediately access /family
    localStorage.setItem("med_user_email", normalizedEmail);
    localStorage.setItem("med_user_role", "family");
    localStorage.setItem("med_family_role", target.role);
    document.cookie = `med_user_email=${encodeURIComponent(normalizedEmail)}; path=/; max-age=86400; SameSite=Lax`;
    document.cookie = "med_user_role=family; path=/; max-age=86400; SameSite=Lax";
    document.cookie = "med_auth_session=active; path=/; max-age=86400; SameSite=Lax";

    return { ok: true, invitation: updatedInv };
  } catch {
    return { ok: false, error: "حدث خطأ أثناء قبول الدعوة" };
  }
}
