import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSecurityHeaders } from "@/lib/security/headers";
import { getCanonicalRedirect } from "@/lib/config/site";
import { getAgentDiscoveryLinkHeader } from "@/lib/agent/discovery";
import {
  isMarkdownRequested,
  getMarkdownForRoute,
  estimateMarkdownTokens,
} from "@/lib/agent/markdown-negotiator";
import { isSuperAdminEmail } from "@/lib/config/auth";
import { isSupabaseConfigured, isStaffRole } from "@/lib/supabase/config";

function applySecurityHeaders(res: NextResponse, headers: Record<string, string>): NextResponse {
  for (const [key, value] of Object.entries(headers)) {
    res.headers.set(key, value);
  }
  return res;
}

export async function middleware(request: NextRequest) {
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
    return applySecurityHeaders(
      NextResponse.redirect(new URL(redirectTarget), { status: 301 }),
      securityHeaders
    );
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  applySecurityHeaders(response, securityHeaders);

  const { pathname } = request.nextUrl;

  // 2. Markdown Negotiation for AI Agents (Accept: text/markdown)
  if (isMarkdownRequested(request.headers.get("accept"))) {
    const markdown = getMarkdownForRoute(pathname);
    if (markdown) {
      return new NextResponse(markdown, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "x-markdown-tokens": String(estimateMarkdownTokens(markdown)),
          "Vary": "Accept",
          "Link": getAgentDiscoveryLinkHeader(),
          ...securityHeaders,
        },
      });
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

  // 3. Protect /family paths with consent verification
  if (pathname.startsWith("/family")) {
    const consentCookie = request.cookies.get("med_consent_accepted")?.value;
    if (!consentCookie && !pathname.startsWith("/consent")) {
      const consentUrl = new URL("/consent", request.url);
      consentUrl.searchParams.set("redirect", pathname);
      return applySecurityHeaders(NextResponse.redirect(consentUrl), securityHeaders);
    }
  }

  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isProtectedClinicRoute =
    pathname.startsWith("/doctor") ||
    pathname.startsWith("/owner") ||
    pathname.startsWith("/reception");

  if (!isAdminRoute && !isProtectedClinicRoute) {
    return response;
  }

  // 4. Real Supabase SSR Session Verification (when configured)
  if (isSupabaseConfigured()) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            response = NextResponse.next({ request });
            applySecurityHeaders(response, securityHeaders);
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const clinicUrl = new URL("/clinic", request.url);
      clinicUrl.searchParams.set(
        "error",
        isAdminRoute ? "admin_required" : "session_required"
      );
      return applySecurityHeaders(NextResponse.redirect(clinicUrl), securityHeaders);
    }

    const appRole =
      (typeof user.app_metadata?.role === "string" ? user.app_metadata.role : null) ||
      (isSuperAdminEmail(user.email) ? "platform_admin" : null);

    let dbRole: string | null = appRole;
    if (!dbRole) {
      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .is("revoked_at", null)
        .limit(1)
        .maybeSingle();
      dbRole = roleRow?.role ?? null;
    }

    if (isAdminRoute) {
      if (!isSuperAdminEmail(user.email) && dbRole !== "platform_admin") {
        const clinicUrl = new URL("/clinic", request.url);
        clinicUrl.searchParams.set("error", "admin_required");
        return applySecurityHeaders(NextResponse.redirect(clinicUrl), securityHeaders);
      }
      return response;
    }

    if (isProtectedClinicRoute) {
      if (!isStaffRole(dbRole) && !isSuperAdminEmail(user.email)) {
        const clinicUrl = new URL("/clinic", request.url);
        clinicUrl.searchParams.set("error", "unauthorized_role");
        return applySecurityHeaders(NextResponse.redirect(clinicUrl), securityHeaders);
      }
      return response;
    }
  }

  // Fallback for local/test environments without Supabase env vars
  const sessionCookie = request.cookies.get("med_auth_session")?.value;
  const roleCookie = request.cookies.get("med_user_role")?.value;
  const rawEmail = request.cookies.get("med_user_email")?.value || "";
  let userEmail = "";
  try {
    userEmail = decodeURIComponent(rawEmail);
  } catch {
    userEmail = rawEmail;
  }

  if (isAdminRoute) {
    if (sessionCookie !== "active" || !isSuperAdminEmail(userEmail)) {
      const clinicUrl = new URL("/clinic", request.url);
      clinicUrl.searchParams.set("error", "admin_required");
      return applySecurityHeaders(NextResponse.redirect(clinicUrl), securityHeaders);
    }
  }

  if (isProtectedClinicRoute) {
    if (sessionCookie !== "active") {
      const clinicUrl = new URL("/clinic", request.url);
      clinicUrl.searchParams.set("error", "session_required");
      return applySecurityHeaders(NextResponse.redirect(clinicUrl), securityHeaders);
    }

    if (roleCookie === "family") {
      const clinicUrl = new URL("/clinic", request.url);
      clinicUrl.searchParams.set("error", "unauthorized_role");
      return applySecurityHeaders(NextResponse.redirect(clinicUrl), securityHeaders);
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
