import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSecurityHeaders } from "@/lib/security/headers";
import { getCanonicalRedirect } from "@/lib/config/site";
import { getAgentDiscoveryLinkHeader } from "@/lib/agent/discovery";
import {
  isMarkdownRequested,
  getMarkdownForRoute,
  estimateMarkdownTokens,
} from "@/lib/agent/markdown-negotiator";
import { isSuperAdminEmail } from "@/lib/config/auth";

export function middleware(request: NextRequest) {
  const securityHeaders = getSecurityHeaders();

  // 1. Permanent 301 Canonical Redirect (legacy vercel domains, myseha.cc & www -> https://bseha.cc)
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    request.nextUrl.host ||
    "";
  const redirectTarget = getCanonicalRedirect(
    host,
    request.nextUrl.pathname,
    request.nextUrl.search
  );

  if (redirectTarget) {
    const redirectResponse = NextResponse.redirect(new URL(redirectTarget), {
      status: 301,
    });
    for (const [key, value] of Object.entries(securityHeaders)) {
      redirectResponse.headers.set(key, value);
    }
    return redirectResponse;
  }

  const response = NextResponse.next();

  // Apply non-negotiable security headers
  for (const [key, value] of Object.entries(securityHeaders)) {
    response.headers.set(key, value);
  }

  const { pathname } = request.nextUrl;

  // 2. Markdown Negotiation for AI Agents (Accept: text/markdown)
  if (isMarkdownRequested(request.headers.get("accept"))) {
    const markdown = getMarkdownForRoute(pathname);
    if (markdown) {
      const markdownResponse = new NextResponse(markdown, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "x-markdown-tokens": String(estimateMarkdownTokens(markdown)),
          "Vary": "Accept",
          "Link": getAgentDiscoveryLinkHeader(),
          ...securityHeaders,
        },
      });
      return markdownResponse;
    }
  }

  // Apply RFC 8288 Link header for Agent Discovery on homepage & public pages
  if (
    pathname === "/" ||
    pathname === "/services" ||
    pathname === "/faq" ||
    pathname === "/privacy" ||
    pathname === "/terms" ||
    pathname === "/data-requests"
  ) {
    response.headers.set("Link", getAgentDiscoveryLinkHeader());
    response.headers.set("Vary", "Accept");
  }

  // Protect /family paths with consent verification
  if (pathname.startsWith("/family")) {
    const consentCookie = request.cookies.get("med_consent_accepted")?.value;
    if (!consentCookie && !pathname.startsWith("/consent")) {
      // In web flow, redirect to consent if consent cookie is missing
      const consentUrl = new URL("/consent", request.url);
      consentUrl.searchParams.set("redirect", pathname);
      const redirectResponse = NextResponse.redirect(consentUrl);
      for (const [key, value] of Object.entries(securityHeaders)) {
        redirectResponse.headers.set(key, value);
      }
      return redirectResponse;
    }
  }

  // Protect /admin routes - strictly restricted to Super Admin
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const sessionCookie = request.cookies.get("med_auth_session")?.value;
    const rawEmail = request.cookies.get("med_user_email")?.value || "";
    let userEmail = "";
    try {
      userEmail = decodeURIComponent(rawEmail);
    } catch {
      userEmail = rawEmail;
    }

    if (sessionCookie !== "active" || !isSuperAdminEmail(userEmail)) {
      const clinicUrl = new URL("/clinic", request.url);
      clinicUrl.searchParams.set("error", "admin_required");
      const redirectResponse = NextResponse.redirect(clinicUrl);
      for (const [key, value] of Object.entries(securityHeaders)) {
        redirectResponse.headers.set(key, value);
      }
      return redirectResponse;
    }
  }

  // Protect clinical and staff portal routes (/doctor, /owner, /reception)
  const isProtectedClinicRoute =
    pathname.startsWith("/doctor") ||
    pathname.startsWith("/owner") ||
    pathname.startsWith("/reception");

  if (isProtectedClinicRoute) {
    const sessionCookie = request.cookies.get("med_auth_session")?.value;
    const roleCookie = request.cookies.get("med_user_role")?.value;

    if (sessionCookie !== "active") {
      const clinicUrl = new URL("/clinic", request.url);
      clinicUrl.searchParams.set("error", "session_required");
      const redirectResponse = NextResponse.redirect(clinicUrl);
      for (const [key, value] of Object.entries(securityHeaders)) {
        redirectResponse.headers.set(key, value);
      }
      return redirectResponse;
    }

    // Role boundary: family accounts cannot access staff and clinical portals
    if (roleCookie === "family") {
      const clinicUrl = new URL("/clinic", request.url);
      clinicUrl.searchParams.set("error", "unauthorized_role");
      const redirectResponse = NextResponse.redirect(clinicUrl);
      for (const [key, value] of Object.entries(securityHeaders)) {
        redirectResponse.headers.set(key, value);
      }
      return redirectResponse;
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files with extensions
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
