"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, Sparkles, CheckCircle2 } from "lucide-react";
import { SITE_URL } from "@/lib/config/site";

interface GooglePreferredSourceProps {
  variant?: "badge" | "card" | "banner";
  className?: string;
  domain?: string;
}

export function GooglePreferredSource({
  variant = "badge",
  className = "",
  domain = "bseha.cc",
}: GooglePreferredSourceProps) {
  const preferredUrl = `https://google.com/preferences/source?q=${domain}`;

  // Multicolor Google "G" Icon
  const GoogleIcon = () => (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );

  if (variant === "badge") {
    return (
      <a
        href={preferredUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-sm hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 transition-all group ${className}`}
        title="أضف منصة بصحة كمصدرك المفضل على بحث Google"
      >
        <GoogleIcon />
        <span>تابعنا كمصدر مفضل على Google</span>
        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-teal-600 transition-colors" />
        {/* Google native button hook for automatic enhancement when publisher.js is active */}
        <div google-add-preferred-source-btn="" className="hidden" />
      </a>
    );
  }

  if (variant === "banner") {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 bg-gradient-to-l from-teal-50 via-white to-emerald-50 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/40 border border-teal-200/70 dark:border-teal-900/60 shadow-sm ${className}`}
        dir="rtl"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200/60 dark:border-slate-700/60 shrink-0 mt-0.5 sm:mt-0">
              <GoogleIcon />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                  اجعل بصحة (Bseha) مصدرك الطبي المعتمد على Google
                </h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                  Google Preferred Source
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                احصل على أدلة التغذية العلاجية، ومخططات نمو منظمة الصحة العالمية (WHO)، والروشتات الرقمية فوراً وبتمييز خاص داخل نتائج البحث والذكاء الاصطناعي (AI Overviews).
              </p>
            </div>
          </div>

          <a
            href={preferredUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-600/20 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-200" />
            <span>إضافة كمصدر مفضل بنقرة واحدة</span>
            <ExternalLink className="w-3 h-3 text-teal-200" />
            <div google-add-preferred-source-btn="" className="hidden" />
          </a>
        </div>
      </div>
    );
  }

  // Card variant
  return (
    <div
      className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-3 ${className}`}
      dir="rtl"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <GoogleIcon />
          <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
            مصدر طبي مفضل على Google
          </h4>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800/50">
          مُعتمد
        </span>
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        أضف منصة بصحة كـ <strong>Preferred Source</strong> على حسابك في Google لتظهر لك استشاراتنا ونماذج العيادات بعلامة التمييز الرسمية في نتائج البحث والذكاء الاصطناعي.
      </p>

      <a
        href={preferredUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-teal-50 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-800 hover:text-teal-800 dark:text-slate-200 dark:hover:text-teal-200 text-xs font-bold transition-all border border-slate-200/60 dark:border-slate-700 w-full justify-center group"
      >
        <GoogleIcon />
        <span>تفضيل المنصة على Google</span>
        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-teal-600 transition-colors" />
        <div google-add-preferred-source-btn="" className="hidden" />
      </a>
    </div>
  );
}
