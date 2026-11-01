import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  FileText,
  AlertTriangle,
  ShieldCheck,
  Stethoscope,
  PhoneCall,
  UserCheck,
  Building2,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { canonicalUrl, BRAND_NAME_AR, BRAND_NAME_EN } from "@/lib/config/site";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: `شروط الاستخدام وإخلاء المسؤولية الطبية — ${BRAND_NAME_AR} (${BRAND_NAME_EN})`,
  description:
    "شروط استخدام منصة بصحة (Bseha) وإخلاء المسؤولية الطبية القانوني وفقاً للأنظمة والقوانين السارية في جمهورية مصر العربية.",
  alternates: {
    canonical: canonicalUrl("/terms"),
  },
};

export default function TermsPage() {
  const lastUpdated = "أكتوبر 2026";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col" dir="rtl">
      {/* Header / Nav */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-teal-600 text-white font-bold text-base flex items-center justify-center shadow-sm">
              B
            </span>
            <span className="font-bold text-slate-900 dark:text-white text-base">
              {BRAND_NAME_AR}
            </span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/privacy"
              className="text-slate-600 dark:text-slate-300 hover:text-teal-600 font-medium transition-colors"
            >
              سياسة الخصوصية
            </Link>
            <Link
              href="/data-requests"
              className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
            >
              طلبات حقوق البيانات
            </Link>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <span>الرئيسية</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10">
        {/* Hero */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold">
            <FileText className="w-4 h-4 text-amber-600" />
            <span>اتفاقية الاستخدام وإخلاء المسؤولية الطبية</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            شروط الاستخدام وإخلاء المسؤولية الطبية
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            يُرجى قراءة هذه الشروط بعناية قبل استخدام منصة <strong>بصحة — Bseha</strong>. يُعد استخدامك للمنصة أو التسجيل فيها موافقة صريحة وغير مشروطة على الالتزام بكافة بنود هذه الاتفاقية.
          </p>
          <p className="text-[11px] text-slate-400">
            تاريخ التحديث: {lastUpdated} · الإصدار 1.2
          </p>
        </div>

        {/* CRITICAL MEDICAL DISCLAIMER BOX */}
        <div className="p-6 rounded-3xl bg-rose-50/90 dark:bg-rose-950/40 border-2 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100 space-y-4 shadow-sm">
          <div className="flex items-center gap-2 font-bold text-sm sm:text-base text-rose-800 dark:text-rose-300">
            <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0" />
            <span>إخلاء مسؤولية طبي قاطع وطوارئ الرعاية الصحية</span>
          </div>
          <div className="text-xs sm:text-sm leading-relaxed space-y-2.5 text-rose-950/90 dark:text-rose-100/90">
            <p>
              <strong>منصة بصحة (Bseha) هي أداة تقنية وبرمجية لحفظ السجلات الصحية وتوثيق قياسات النمو وجداول التطعيمات وإدارة طوابير العيادات، وليست بديلاً بأي شكل من الأشكال عن الاستشارة الطبية أو الفحص السريري أو التشخيص من قِبل طبيب مرخص.</strong>
            </p>
            <ul className="space-y-1.5 list-disc list-inside pt-1">
              <li>أي مؤشرات أو تنبيهات أو رسوم بيانية تظهر في التطبيق مخصصة فقط لأغراض المتابعة والاسترشاد الشخصي.</li>
              <li>يحظر تماماً استخدام المنصة لوصف علاج ذاتي، أو تغيير جرعات أدوية دون استشارة طبيبك المعالج مباشرة.</li>
              <li>
                <strong>في حالات الطوارئ الطبية الحرجة:</strong> يجب الاتصال فوراً بهيئة الإسعاف المصرية على الرقم <strong className="font-bold underline text-rose-900 dark:text-rose-200">123</strong> أو التوجه فوراً لأقرب قسم طوارئ في مستشفى معتمد.
              </li>
            </ul>
          </div>
        </div>

        {/* Section 1: Definitions & Scope */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              1
            </span>
            <span>التعريفات وطبيعة الخدمة</span>
          </h2>
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-2">
            <p>
              <strong>المنصة:</strong> تشمل موقع الويب وتطبيقات الويب التابعة لـ بصحة (Bseha) على النطاق الرسمي <code>bseha.cc</code> وكافة الأنظمة الفرعية التابعة لها.
            </p>
            <p>
              <strong>فضاء العائلة (Family Space):</strong> فضاء مخصص للمستخدمين وأولياء الأمور لتسجيل وحفظ مؤشرات الصحة لأفراد أسرتهم ومتابعة تطعيماتهم ومنحنيات النمو.
            </p>
            <p>
              <strong>منظومة العيادات (Clinic Gateway):</strong> برمجيات إدارة العيادات، وتنسيق طابور الانتظار، وطباعة الروشتات الرقمية المصرح باستخدامها للأطباء وموظفي العيادات المرخصين عبر الدعوات الرسمية.
            </p>
          </div>
        </section>

        {/* Section 2: Eligibility & Minor Protection */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              2
            </span>
            <span>الأهلية القانونية ومسؤولية أولياء الأمور (القُصّر)</span>
          </h2>
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-3">
            <p>
              يجب ألا يقل عمر منشئ الحساب الأساسي عن 18 عاماً ميلادياً ويتمتع بالأهلية القانونية الكاملة لإبرام العقود الإلكترونية.
            </p>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <strong className="text-slate-900 dark:text-white block font-bold">
                تسجيل بيانات الأطفال القُصّر (المادة 13 من قانون 151 لسنة 2020):
              </strong>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                يقر المستخدم المسجل بأنه الولي الطبيعي أو الوصي القانوني الشرعي على أي طفل قاصر (أقل من 18 عاماً) يتم تسجيل ملفه الصحي في حسابه، ويتحمل كامل المسؤولية القانونية عن دقة هذا الإقرار والتفويض بمعالجة البيانات الصحية للقاصر.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: User Responsibilities */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              3
            </span>
            <span>مسؤوليات والتزامات المستخدم</span>
          </h2>
          <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <span><strong>دقة البيانات:</strong> يتحمل المستخدم منفرداً مسؤولية صحة ودقة القياسات والملفات والمستندات التي يدخلها في حسابه.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <span><strong>أمان الحساب:</strong> يلتزم المستخدم بالحفاظ على سرية كلمة المرور وعدم مشاركتها مع أطراف غير مصرح لها، وإخطارنا فوراً عند أي اشتباه باختراق حسابه.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <span><strong>الاستخدام المشروع:</strong> يحظر استخدام المنصة في أي أنشطة تخالف القوانين المصرية أو الإضرار بالبنية البرمجية أو محاولة اختراق خوادم المنصة.</span>
            </div>
          </div>
        </section>

        {/* Section 4: Clinic Regulations */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              4
            </span>
            <span>شروط منظومة العيادات والكوادر الطبية</span>
          </h2>
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-2">
            <p>
              يقتصر الوصول لمنظومة العيادات على الأطباء والمنشآت الطبية المرخصة رسمياً من وزارة الصحة ونقابة الأطباء في مصر.
            </p>
            <ul className="space-y-1.5 list-disc list-inside text-xs">
              <li>يتم فتح الحسابات والعيادات بنظام <strong>الدعوات الرسمية فقط</strong>، ولا يوجد تسجيل مفتوح أو عشوائي.</li>
              <li>يلتزم الطبيب بكافة أصول المهنة الطبية والقوانين المنظمة لمزاولة مهنة الطب والسرية المهنية الطبية.</li>
              <li>الروشتات والتقارير الصادرة من العيادة عبر المنصة تصدر تحت مسؤولية الطبيب المعالج وترخيصه المهني الكامل.</li>
            </ul>
          </div>
        </section>

        {/* Section 5: Termination & Governing Law */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              5
            </span>
            <span>إنهاء الحساب والقانون الواجب التطبيق</span>
          </h2>
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-3">
            <p>
              <strong>حق الحذف والإنهاء:</strong> يحق للمستخدم إنهاء حسابه في أي وقت وحذف بياناته نهائياً من شاشة <Link href="/family/settings" className="text-teal-600 font-bold hover:underline">إعدادات الحساب</Link> أو عبر بوابة <Link href="/data-requests" className="text-teal-600 font-bold hover:underline">طلبات حقوق البيانات</Link>.
            </p>
            <p>
              <strong>القانون الساري والاختصاص القضائي:</strong> تخضع هذه الاتفاقية وتفسر وفقاً للقوانين السارية في <strong>جمهورية مصر العربية</strong>. وتختص المحاكم المصرية في محافظة القاهرة بنظر أي نزاع قد ينشأ عن استخدام المنصة.
            </p>
          </div>
        </section>

        {/* Links to Privacy and Requests */}
        <div className="p-6 rounded-3xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <ShieldCheck className="w-6 h-6 text-teal-600 mx-auto" />
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            اطلع على سياسة الخصوصية وحماية البيانات
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            توضح سياسة الخصوصية تفاصيل تشفير البيانات، ومواقع الخوادم، وحقوقك بموجب القانون رقم 151 لسنة 2020.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/privacy"
              className="py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-colors"
            >
              قراءة سياسة الخصوصية
            </Link>
            <Link
              href="/data-requests"
              className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 font-semibold text-xs transition-colors"
            >
              تقديم طلب بيانات رسمي
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
