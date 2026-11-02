"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  ShieldCheck,
  ArrowLeft,
  Sparkles,
  Lock,
  Globe,
  Calendar,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";

export default function EntryScreen() {
  const [lang, setLang] = useState<"ar" | "en">("ar");

  const toggleLanguage = () => {
    setLang(lang === "ar" ? "en" : "ar");
  };

  const isAr = lang === "ar";

  return (
    <div
      className="min-h-screen bg-gradient-to-b from-slate-50 via-teal-50/20 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between"
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* Top Bar */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-600 flex items-center justify-center text-white shadow-md shadow-teal-600/20 font-black text-xl">
            B
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg md:text-xl tracking-tight text-teal-950 dark:text-teal-100">
                {isAr ? "بصحة — Bseha" : "Bseha"}
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                Bseha
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? "منظومة السجلات الصحية للعائلة والعيادات"
                : "Health Records System for Families & Clinics"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/services"
            className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 transition-colors py-2 px-1 focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:outline-none rounded-lg"
          >
            {isAr ? "الخدمات" : "Services"}
          </Link>
          <Link
            href="/faq"
            className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 transition-colors py-2 px-1 focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:outline-none rounded-lg"
          >
            {isAr ? "الأسئلة الشائعة" : "FAQ"}
          </Link>
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={isAr ? "التبديل إلى اللغة الإنجليزية" : "Switch to English"}
            className="flex items-center gap-2 px-3 py-2 min-h-[44px] text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:outline-none"
          >
            <Globe className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
            <span>{isAr ? "English" : "العربية"}</span>
          </button>
        </div>
      </header>

      {/* Main Choice Section */}
      <main className="max-w-4xl w-full mx-auto px-4 py-8 md:py-16 flex-1 flex flex-col justify-center">
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-100/80 dark:bg-teal-950/80 text-teal-800 dark:text-teal-200 text-xs font-bold mb-3 border border-teal-200 dark:border-teal-800">
            <Sparkles className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span>{isAr ? "مرحباً بك في منصة بصحة (Bseha)" : "Welcome to Bseha"}</span>
          </div>
          <h1 className="text-2xl md:text-4xl font-extrabold text-slate-900 dark:text-white mb-3">
            {isAr
              ? "اختر مسار الدخول المناسب لك"
              : "Choose your path to enter"}
          </h1>
          <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {isAr
              ? "نوفر فضاءً خاصاً بالعائلات لحفظ ومتابعة السجلات الصحية، وبوابة مغلقة مخصصة للكوادر الطبية والعيادات."
              : "We provide a private space for families to track health records, and an invitation-only gateway for clinics."}
          </p>
        </div>

        {/* The Two Portals Section with Question Headings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mb-12">
          
          {/* 1. Family Portal */}
          <section className="relative group bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border-2 border-teal-500/30 hover:border-teal-500 shadow-xl shadow-teal-500/5 transition-all flex flex-col justify-between">
            <div>
              <div className="w-14 h-14 rounded-2xl bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                <Users className="w-7 h-7" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {isAr ? "فضاء العائلة الصحي" : "Family Health Space"}
                </h2>
              </div>
              <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                {isAr
                  ? "حساب مجاني يتيح لك تسجيل ومتابعة القياسات الحيوية لأسرتك، ومراقبة نمو الأطفال بمعايير منظمة الصحة العالمية (WHO)، وحفظ الفحوصات والروشتات بأمان عبر قواعد عزل مستقلة في قاعدة البيانات."
                  : "Free account to log vitals, track child growth using official WHO standards, and securely store medical records with isolated database access rules."}
              </p>

              <div className="space-y-2 mb-8 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  <span>{isAr ? "عزل بيانات كل عائلة بقواعد وصول مستقلة" : "Isolated database access rules per family"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  <span>{isAr ? "متابعة أفراد الأسرة وإضافة بيانات الطوارئ" : "Emergency contacts & child profiles"}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Link
                href="/signup"
                className="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md shadow-teal-600/20 flex items-center justify-center gap-2 transition-all"
              >
                <span>{isAr ? "إنشاء حساب عائلي (مجاناً)" : "Create Family Account (Free)"}</span>
                <ArrowLeft className={`w-4 h-4 ${isAr ? "" : "rotate-180"}`} />
              </Link>
              <Link
                href="/login"
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 font-semibold text-xs text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors"
              >
                <span>{isAr ? "لدي حساب بالفعل · تسجيل الدخول" : "Already have an account · Sign In"}</span>
              </Link>
            </div>
          </section>

          {/* 2. Clinic Gateway */}
          <section className="relative group bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 hover:border-slate-400 shadow-sm transition-all flex flex-col justify-between">
            <div>
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                <Building2 className="w-7 h-7" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {isAr ? "بوابة الكوادر الطبية والعيادات" : "Clinic & Medical Gateway"}
                </h2>
              </div>
              <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                {isAr
                  ? "بوابة مخصصة للمراكز والعيادات الطبية بتسجيل دخول عبر الدعوات المعتمدة فقط، لتنظيم المواعيد ومتابعة زيارات المرضى مع فصل كامل ومستقل عن سجلات العائلات."
                  : "Dedicated gateway for medical practices via verified invitations, managing appointments and patient visits with complete segregation from family records."}
              </p>

              <div className="space-y-2 mb-8 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-indigo-600" />
                  <span>{isAr ? "الدخول بالدعوات المعتمدة فقط" : "Access strictly via verified invitations"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-indigo-600" />
                  <span>{isAr ? "فصل كامل ومستقل عن سجلات العائلات" : "Completely separate from family records"}</span>
                </div>
              </div>
            </div>

            <div>
              <Link
                href="/clinic"
                className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                <span>{isAr ? "دخول العيادات (بالدعوة)" : "Enter Clinic (Invite Only)"}</span>
                <ArrowLeft className={`w-4 h-4 ${isAr ? "" : "rotate-180"}`} />
              </Link>
              <div className="text-center text-[11px] text-slate-400 dark:text-slate-500 mt-3">
                {isAr ? "نظام العيادات مخصص للكوادر الطبية والمراكز الصحية" : "Dedicated to healthcare professionals"}
              </div>
            </div>
          </section>

        </div>

        {/* Section 3: Definition & Core Value */}
        <section className="mb-8 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white mb-2">
            {isAr
              ? "عن منصة بصحة — Bseha"
              : "About Bseha (Family Health Records)"}
          </h2>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {isAr
              ? "منصة بصحة (Bseha) صُممت لمساعدة الأسر في توحيد وحفظ تاريخهم الصحي، وتتبع نمو الأطفال وتطعيماتهم، مع توفير أدوات مساندة للعيادات لتسهيل المتابعة الطبية."
              : "Bseha is designed to help families unify and preserve their health history, track pediatric growth and vaccinations, while providing specialized clinical tools for healthcare practices."}
          </p>
        </section>

        {/* Section 4: Security & Privacy */}
        <section className="mb-8 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white mb-2">
            {isAr
              ? "كيف تحمي منصة بصحة (Bseha) خصوصية وسرية السجلات الطبية؟"
              : "How does Bseha protect health data privacy?"}
          </h2>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {isAr
              ? "تعتمد المنصة قواعد وصول صارمة على مستوى قاعدة البيانات (Row Level Security). بيانات كل أسرة معزولة تماماً، وفي جانب العيادات يتم حجب السجلات السريرية برمجياً عن موظفي الاستقبال لضمان الخصوصية."
              : "The platform enforces strict database-level access rules (Row Level Security). Each family's data is completely isolated, and within clinics, clinical records are restricted strictly to doctors to safeguard medical confidentiality."}
          </p>
        </section>

        {/* Section 5: Pricing */}
        <section className="mb-8 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white mb-2">
            {isAr
              ? "ما هي خطط التسعير في منصة بصحة (Bseha)؟"
              : "What are Bseha pricing plans?"}
          </h2>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {isAr
              ? "فضاء العائلة متاح مجاناً للأسر لحفظ السجلات ومتابعة المؤشرات الحيوية ونمو الأطفال. أما بوابة العيادات والمراكز الطبية فتتوفر باشتراكات مخصصة (تواصل معنا للتفاصيل)."
              : "The Family Space is free for families to track vitals, growth curves, and health records. The Clinic Practice gateway is available via tailored subscriptions (contact us for details)."}
          </p>
        </section>

        {/* Non-Diagnostic Tool Notice */}
        <div className="mt-8 text-center max-w-xl mx-auto p-4 rounded-2xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-sm">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {isAr
              ? "تنبيه: تطبيق بصحة (Bseha) أداة لحفظ ومتابعة السجلات الصحية الشخصية، وليس بديلاً عن الاستشارة أو التشخيص الطبي المتخصص."
              : "Important: Bseha is a personal health tracking and record-keeping tool, not a diagnostic instrument or substitute for professional medical care."}
          </p>
        </div>

        {/* Declarative WebMCP Tool Form for Browser Agents */}
        <form
          action="/services"
          method="GET"
          className="sr-only"
          aria-hidden="true"
          {...{
            toolname: "search_medical_services",
            tooldescription:
              "Search clinical specialties, services, and doctor profiles on Bseha",
          }}
        >
          <input
            type="text"
            name="q"
            defaultValue=""
            {...{
              toolparamdescription:
                "Search keyword or clinical specialty (e.g. pediatrics, cardiology, nutrition)",
            }}
          />
          <button type="submit">Search</button>
        </form>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
