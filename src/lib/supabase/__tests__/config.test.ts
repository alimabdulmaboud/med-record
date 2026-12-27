import { describe, it, expect, afterEach } from "vitest";
import {
  isSupabaseConfigured,
  isStaffRole,
  getClinicPortalTarget,
} from "../config";

describe("supabase auth config helpers", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;

    if (originalKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
  });

  it("detects placeholder vs real Supabase configuration", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect(isSupabaseConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://placeholder.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "placeholder-anon-key";
    expect(isSupabaseConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://realproject.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.real";
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("distinguishes staff roles from family/unknown roles", () => {
    expect(isStaffRole("platform_admin")).toBe(true);
    expect(isStaffRole("clinic_owner")).toBe(true);
    expect(isStaffRole("doctor")).toBe(true);
    expect(isStaffRole("receptionist")).toBe(true);
    expect(isStaffRole("manager")).toBe(true);
    expect(isStaffRole("family")).toBe(false);
    expect(isStaffRole(null)).toBe(false);
    expect(isStaffRole("")).toBe(false);
  });

  it("maps staff roles to the correct clinic portal route", () => {
    expect(getClinicPortalTarget("platform_admin")).toBe("/admin");
    expect(getClinicPortalTarget("clinic_owner")).toBe("/owner/reports");
    expect(getClinicPortalTarget("manager")).toBe("/owner/reports");
    expect(getClinicPortalTarget("receptionist")).toBe("/reception");
    expect(getClinicPortalTarget("doctor")).toBe("/doctor");
  });
});
