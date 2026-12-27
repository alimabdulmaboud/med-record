import { describe, it, expect, vi } from "vitest";
import {
  validateInvitationInput,
  isInvitationActive,
  generateInvitationToken,
  createInvitationsService,
} from "../invitations-service";
import type { FamilyInvitation } from "@/types/family";

describe("invitations-service", () => {
  describe("validateInvitationInput", () => {
    it("accepts a valid email and manager/viewer roles", () => {
      expect(validateInvitationInput("wife@example.com", "manager")).toEqual({ valid: true });
      expect(validateInvitationInput("  Wife@Example.COM ", "viewer")).toEqual({ valid: true });
    });

    it("rejects invalid emails and unknown roles", () => {
      expect(validateInvitationInput("not-an-email", "manager").valid).toBe(false);
      expect(validateInvitationInput("", "manager").valid).toBe(false);
      expect(validateInvitationInput("wife@example.com", "admin" as any).valid).toBe(false);
    });
  });

  describe("isInvitationActive", () => {
    const future = new Date(Date.now() + 86400_000).toISOString();
    const past = new Date(Date.now() - 86400_000).toISOString();

    it("returns true only for pending, unrevoked, unexpired invitations", () => {
      const base: Pick<FamilyInvitation, "status" | "revoked_at" | "expires_at"> = {
        status: "pending",
        revoked_at: null,
        expires_at: future,
      };
      expect(isInvitationActive(base)).toBe(true);
      expect(isInvitationActive({ ...base, revoked_at: new Date().toISOString() })).toBe(false);
      expect(isInvitationActive({ ...base, status: "accepted" })).toBe(false);
      expect(isInvitationActive({ ...base, expires_at: past })).toBe(false);
    });
  });

  describe("generateInvitationToken", () => {
    it("generates unique inv- prefixed tokens", () => {
      const t1 = generateInvitationToken();
      const t2 = generateInvitationToken();
      expect(t1.startsWith("inv-")).toBe(true);
      expect(t1).not.toBe(t2);
    });
  });

  describe("createInvitationsService", () => {
    it("creates an invitation and writes an audit_log entry", async () => {
      const auditInserts: any[] = [];
      const mockInvitation: FamilyInvitation = {
        id: "inv-1",
        family_id: "fam-1",
        invited_by: "user-owner",
        invited_email: "wife@example.com",
        invited_label: "الزوجة",
        role: "manager",
        token: "inv-abc",
        status: "pending",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === "family_invitations") {
            return {
              insert: vi.fn(() => ({
                select: vi.fn(() => ({
                  single: vi.fn().mockResolvedValue({ data: mockInvitation, error: null }),
                })),
              })),
            };
          }
          if (table === "audit_log") {
            return {
              insert: vi.fn((payload: any) => {
                auditInserts.push(payload);
                return Promise.resolve({ error: null });
              }),
            };
          }
          return {};
        }),
      };

      const service = createInvitationsService(mockSupabase);
      const res = await service.createInvitation({
        familyId: "fam-1",
        invitedBy: "user-owner",
        invitedEmail: "Wife@Example.com",
        invitedLabel: "الزوجة",
        role: "manager",
      });

      expect(res.invitation).toEqual(mockInvitation);
      expect(auditInserts.length).toBe(1);
      expect(auditInserts[0].action).toBe("invitation_created");
      expect(auditInserts[0].family_id).toBe("fam-1");
    });

    it("accepts an invitation via RPC", async () => {
      const mockSupabase = {
        rpc: vi.fn().mockResolvedValue({
          data: { family_id: "fam-1", role: "manager", status: "accepted" },
          error: null,
        }),
      };

      const service = createInvitationsService(mockSupabase);
      const res = await service.acceptInvitation("inv-abc");
      expect(res).toEqual({ ok: true, familyId: "fam-1", role: "manager" });
      expect(mockSupabase.rpc).toHaveBeenCalledWith("accept_family_invitation", {
        invite_token: "inv-abc",
      });
    });
  });
});
