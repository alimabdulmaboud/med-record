"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  Stethoscope,
  Building2,
  BarChart3,
  Users,
  Tv,
  ChevronDown,
  ChevronUp,
  Sparkles,
  LogOut,
} from "lucide-react";

export interface SuperAdminVisibilityParams {
  pathname: string;
  email: string | null;
  role: string | null;
  hasSession: boolean;
}

const PUBLIC_EXCLUDED_ROUTES = [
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

/**
 * Pure helper determining whether the Super Admin floating toolbar should be visible.
 * Non-negotiable security:
 * 1. Never on public landing pages or public legal/marketing pages.
 * 2. Never for unauthenticated/incognito visitors without an active session.
 * 3. Never for normal patients or standard staff.
 * 4. Only for authenticated platform admins / super admins reviewing internal portals.
 */
export function shouldShowSuperAdminBar({
  pathname,
  email,
  role,
  hasSession,
}: SuperAdminVisibilityParams): boolean {
  // 1. Never show on public routes or landing page
  if (!pathname || PUBLIC_EXCLUDED_ROUTES.includes(pathname)) {
    return false;
  }

  // 2. Must have an active authenticated session
  if (!hasSession) {
    return false;
  }

  // 3. Must be super admin or platform admin
  const normalizedEmail = (email || "").trim().toLowerCase();
  const normalizedRole = (role || "").trim().toLowerCase();

  const isSuperAdmin =
    normalizedEmail === "doctor.admin@med.local" ||
    normalizedEmail === "admin@med.local" ||
    normalizedRole === "platform_admin";

  if (!isSuperAdmin) {
    return false;
  }

  // 4. Must be on internal management or clinical portal routes
  const allowedPortals = [
    "/doctor",
    "/admin",
    "/owner",
    "/reception",
    "/queue",
  ];

  return allowedPortals.some(
    (portal) => pathname === portal || pathname.startsWith(portal + "/")
  );
}

export function SuperAdminBar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("");
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === "undefined") return;

    const email = localStorage.getItem("med_user_email");
    const role = localStorage.getItem("med_user_role");
    const hasSession = document.cookie.includes("med_auth_session=active");

    const visible = shouldShowSuperAdminBar({
      pathname: pathname || "/",
      email,
      role,
      hasSession,
    });

    setIsVisible(visible);
    if (visible && email) {
      setUserEmail(email);
    }
  }, [pathname]);

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("med_user_email");
      localStorage.removeItem("med_user_role");
      document.cookie =
        "med_auth_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      window.location.href = "/clinic";
    }
  };

  if (!mounted || !isVisible) {
    return null;
  }

  const navItems = [
    {
      href: "/doctor",
      label: "الكشف والتخصصات الطبية",
      icon: Stethoscope,
      activeColor: "bg-teal-600 text-white shadow-sm",
    },
    {
      href: "/admin",
      label: "إدارة المنصة والعيادات",
      icon: Building2,
      activeColor: "bg-blue-600 text-white shadow-sm",
    },
    {
      href: "/owner/reports",
      label: "تقارير الإيرادات والمالك",
      icon: BarChart3,
      activeColor: "bg-indigo-600 text-white shadow-sm",
    },
    {
      href: "/reception",
      label: "الاستقبال وحجز الطابور",
      icon: Users,
      activeColor: "bg-emerald-600 text-white shadow-sm",
    },
    {
      href: "/queue/tv",
      label: "شاشة الانتظار TV",
      icon: Tv,
      activeColor: "bg-purple-600 text-white shadow-sm",
    },
  ];

  return (
    <div
      dir="rtl"
      className="fixed bottom-3 inset-x-3 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 z-50 transition-all duration-200"
    >
      <div className="bg-slate-900/95 text-white backdrop-blur-md border border-slate-700/80 rounded-2xl shadow-2xl p-2.5 max-w-4xl">
        {/* Header Strip */}
        <div className="flex items-center justify-between gap-3 px-2 pb-1.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>وضع المشرف العام (Super Admin Review)</span>
            </div>
            {userEmail && (
              <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono hidden sm:inline">
                {userEmail}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              جميع التخصصات مفعّلة
            </span>
            <button
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              title={isCollapsed ? "توسيع شريط المشرف" : "تصغير شريط المشرف"}
            >
              {isCollapsed ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Action Buttons Strip */}
        {!isCollapsed && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? item.activeColor
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-all mr-auto"
              title="تسجيل الخروج والعودة لبوابة الدخول"
            >
              <LogOut className="w-3 h-3" />
              <span>تسجيل خروج</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
