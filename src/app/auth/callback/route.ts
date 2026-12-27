import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error_description") || searchParams.get("error");
  const next = searchParams.get("next") || "/family";

  // Prevent open-redirect: only allow relative internal paths
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/family";

  if (oauthError) {
    const errUrl = new URL("/login", origin);
    errUrl.searchParams.set("error", "auth_callback_failed");
    errUrl.searchParams.set("message", oauthError);
    return NextResponse.redirect(errUrl);
  }

  if (code && isSupabaseConfigured()) {
    const redirectResponse = NextResponse.redirect(`${origin}${safeNext}`);

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
            cookiesToSet.forEach(({ name, value, options }) => {
              redirectResponse.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      redirectResponse.cookies.set("med_auth_session", "active", {
        path: "/",
        maxAge: 86400,
        sameSite: "lax",
      });
      redirectResponse.cookies.set("med_user_role", "family", {
        path: "/",
        maxAge: 86400,
        sameSite: "lax",
      });
      if (data.user.email) {
        redirectResponse.cookies.set("med_user_email", data.user.email, {
          path: "/",
          maxAge: 86400,
          sameSite: "lax",
        });
      }
      return redirectResponse;
    }

    const errUrl = new URL("/login", origin);
    errUrl.searchParams.set("error", "auth_callback_failed");
    if (error?.message) {
      errUrl.searchParams.set("message", error.message);
    }
    return NextResponse.redirect(errUrl);
  }

  const fallbackUrl = new URL("/login", origin);
  fallbackUrl.searchParams.set("error", "auth_callback_failed");
  fallbackUrl.searchParams.set("message", "missing_code");
  return NextResponse.redirect(fallbackUrl);
}
