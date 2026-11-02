export const DEFAULT_SUPER_ADMIN_EMAIL = "alim7md44@gmail.com";

/**
 * Returns the configured Super Admin email address.
 * Defaults to alim7md44@gmail.com unless explicitly overridden by environment variable.
 */
export function getSuperAdminEmail(): string {
  const envEmail =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_SUPER_ADMIN_EMAIL || process.env.SUPER_ADMIN_EMAIL
      : undefined;

  return (envEmail || DEFAULT_SUPER_ADMIN_EMAIL).trim().toLowerCase();
}

/**
 * Checks whether the given email belongs to the platform Super Admin.
 * Case-insensitive comparison against the designated Super Admin account.
 */
export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  const superAdmin = getSuperAdminEmail();
  return clean === superAdmin;
}
