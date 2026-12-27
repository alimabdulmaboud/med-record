/**
 * Checks whether real Supabase environment variables are configured
 * (as opposed to build-time placeholders).
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return false;
  if (url.includes("placeholder.supabase.co")) return false;
  if (key === "placeholder-anon-key") return false;
  return true;
}

export type PortalRole =
  | "platform_admin"
  | "clinic_owner"
  | "doctor"
  | "receptionist"
  | "family";

const STAFF_ROLES = new Set<string>([
  "platform_admin",
  "clinic_owner",
  "doctor",
  "receptionist",
  "manager",
]);

export function isStaffRole(role?: string | null): boolean {
  if (!role) return false;
  return STAFF_ROLES.has(role.trim().toLowerCase());
}

/**
 * Resolves the target dashboard path for a staff/admin role.
 */
export function getClinicPortalTarget(role?: string | null): string {
  const normalized = (role || "").trim().toLowerCase();
  if (normalized === "platform_admin") return "/admin";
  if (normalized === "clinic_owner" || normalized === "manager") return "/owner/reports";
  if (normalized === "receptionist") return "/reception";
  return "/doctor";
}
