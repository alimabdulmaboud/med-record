import { describe, it, expect } from "vitest";
import { shouldShowSuperAdminBar } from "../SuperAdminBar";

describe("SuperAdminBar visibility and gating rules", () => {
  describe("Incognito / unauthenticated visitor protection", () => {
    it("never shows bar for incognito or unauthenticated visitor on homepage", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/",
        email: null,
        role: null,
        hasSession: false,
      });
      expect(show).toBe(false);
    });

    it("never shows bar for incognito visitor on clinic login portal", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/clinic",
        email: null,
        role: null,
        hasSession: false,
      });
      expect(show).toBe(false);
    });

    it("never shows bar on public routes even if localStorage retains Super Admin email", () => {
      const publicRoutes = [
        "/",
        "/clinic",
        "/login",
        "/signup",
        "/consent",
        "/privacy",
        "/terms",
        "/about",
        "/services",
        "/contact",
      ];
      for (const route of publicRoutes) {
        const show = shouldShowSuperAdminBar({
          pathname: route,
          email: "alim7md44@gmail.com",
          role: "platform_admin",
          hasSession: true,
        });
        expect(show).toBe(false);
      }
    });

    it("never shows bar on public landing page under any circumstances", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/",
        email: "alim7md44@gmail.com",
        role: "platform_admin",
        hasSession: true,
      });
      expect(show).toBe(false);
    });
  });

  describe("Personal Super Admin (alim7md44@gmail.com) and portal restrictions", () => {
    it("never shows bar for regular family/patient users in clinical portals", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/family/dashboard",
        email: "user@family.local",
        role: "patient",
        hasSession: true,
      });
      expect(show).toBe(false);
    });

    it("never shows bar for staff or legacy test accounts (e.g. doctor.admin@med.local)", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/doctor",
        email: "doctor.admin@med.local",
        role: "doctor",
        hasSession: true,
      });
      expect(show).toBe(false);
    });

    it("never shows bar for receptionist", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/reception",
        email: "reception.peds@med.local",
        role: "receptionist",
        hasSession: true,
      });
      expect(show).toBe(false);
    });

    it("shows bar ONLY for personal Super Admin (alim7md44@gmail.com) on internal portals", () => {
      const portals = ["/doctor", "/admin", "/owner/reports", "/reception", "/queue/tv"];
      for (const portal of portals) {
        const show = shouldShowSuperAdminBar({
          pathname: portal,
          email: "alim7md44@gmail.com",
          role: "platform_admin",
          hasSession: true,
        });
        expect(show).toBe(true);
      }
    });

    it("handles uppercase/mixed-case email correctly", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/admin",
        email: "ALIM7MD44@GMAIL.COM",
        role: "platform_admin",
        hasSession: true,
      });
      expect(show).toBe(true);
    });
  });
});
