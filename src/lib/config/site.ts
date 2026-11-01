/**
 * Centralized Site and Brand Configuration
 * Single source of truth for domain, canonical URLs, and branding.
 */

const rawSiteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://bseha.cc";

export const SITE_URL = rawSiteUrl
  .replace(/^\uFEFF/, "")
  .trim()
  .replace(/\/$/, "");

export const BRAND_NAME_AR = "سجلي الطبي — BSeha";
export const BRAND_NAME_EN = "BSeha";
export const BRAND_SHORT = "BSeha";
export const BRAND_SLOGAN_AR = "السجل الطبي الموحد للأسرة وإدارة العيادات";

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
