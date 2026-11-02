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

    it("never shows bar on public routes even if localStorage retains an old email without session", () => {
      const publicRoutes = ["/", "/clinic", "/login", "/signup", "/consent", "/privacy", "/terms", "/about", "/services", "/contact"];
      for (const route of publicRoutes) {
        const show = shouldShowSuperAdminBar({
          pathname: route,
          email: "doctor.admin@med.local",
          role: "platform_admin",
          hasSession: true,
        });
        expect(show).toBe(false);
      }
    });

    it("never shows bar on public landing page under any circumstances", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/",
        email: "doctor.admin@med.local",
        role: "platform_admin",
        hasSession: true,
      });
      expect(show).toBe(false);
    });
  });

  describe("Role and portal restrictions", () => {
    it("never shows bar for regular family/patient users in clinical portals", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/family/dashboard",
        email: "user@family.local",
        role: "patient",
        hasSession: true,
      });
      expect(show).toBe(false);
    });

    it("never shows bar for staff who are not super admin / platform admin", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/reception",
        email: "reception.peds@med.local",
        role: "receptionist",
        hasSession: true,
      });
      expect(show).toBe(false);
    });

    it("shows bar ONLY for authenticated super admin on clinical/management portals", () => {
      const portals = ["/doctor", "/admin", "/owner/reports", "/reception", "/queue/tv"];
      for (const portal of portals) {
        const show = shouldShowSuperAdminBar({
          pathname: portal,
          email: "doctor.admin@med.local",
          role: "platform_admin",
          hasSession: true,
        });
        expect(show).toBe(true);
      }
    });

    it("shows bar for admin@med.local when session is active on internal portals", () => {
      const show = shouldShowSuperAdminBar({
        pathname: "/admin",
        email: "admin@med.local",
        role: "platform_admin",
        hasSession: true,
      });
      expect(show).toBe(true);
    });
  });
});
