/**
 * Centralized Site and Brand Configuration
 * Single source of truth for domain, canonical URLs, and branding.
 */

const rawEnvUrl = (process.env.NEXT_PUBLIC_APP_URL || "")
  .replace(/^\uFEFF/, "")
  .trim()
  .replace(/\/$/, "");

export const SITE_URL =
  rawEnvUrl && !rawEnvUrl.includes("myseha.cc")
    ? rawEnvUrl
    : "https://bseha.cc";

export const BRAND_NAME_AR = "بصحة — Bseha";
export const BRAND_NAME_EN = "Bseha";
export const BRAND_SHORT = "بصحة";
export const BRAND_SLOGAN_AR = "منصة بصحة للسجل الطبي الموحد وإدارة العيادات";

/**
 * Returns an absolute URL for a given pathname.
 * Ensures consistent leading slash and removes redundant slashes.
 */
export function absoluteUrl(path: string = "/"): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (cleanPath === "/") return SITE_URL;
  return `${SITE_URL}${cleanPath}`;
}

/**
 * Returns a canonical URL for a given path.
 */
export function canonicalUrl(path: string = "/"): string {
  return absoluteUrl(path);
}

/**
 * Evaluates whether an incoming host requires a permanent 301 redirect
 * to the canonical apex origin (https://bseha.cc).
 * - Redirects *.vercel.app to https://bseha.cc
 * - Redirects www.bseha.cc to https://bseha.cc
 * - Redirects myseha.cc and www.myseha.cc to https://bseha.cc
 * - Leaves localhost/127.0.0.1 alone for local development
 */
export function getCanonicalRedirect(
  host: string,
  pathname: string = "/",
  search: string = ""
): string | null {
  if (!host) return null;
  const cleanHost = host.toLowerCase().split(":")[0];
  const isLocal = cleanHost === "localhost" || cleanHost === "127.0.0.1";
  if (isLocal) return null;

  if (
    cleanHost.endsWith(".vercel.app") ||
    cleanHost === "www.bseha.cc" ||
    cleanHost === "myseha.cc" ||
    cleanHost === "www.myseha.cc"
  ) {
    const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
    return `https://bseha.cc${cleanPath}${search}`;
  }

  return null;
}
