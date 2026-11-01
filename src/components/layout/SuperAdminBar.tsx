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

export function SuperAdminBar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("doctor.admin@med.local");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const email = localStorage.getItem("med_user_email");
      if (email) {
        setUserEmail(email);
      }
    }
  }, []);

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
            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono hidden sm:inline">
              {userEmail}
            </span>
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

            <Link
              href="/clinic"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-all mr-auto"
              title="العودة لبوابة تسجيل الدخول"
            >
              <LogOut className="w-3 h-3" />
              <span>تسجيل خروج</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
