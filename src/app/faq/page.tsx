import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, HelpCircle, Calendar } from "lucide-react";

import { canonicalUrl } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "الأسئلة الشائعة — MySeha | كل ما تحتاج معرفته عن المنصة",
  description: "إجابات مباشرة ومفصلة حول منصة MySeha: فضاء العائلة، وآلية عمل بوابة العيادات، وحماية وسرية السجلات الطبية وفق معايير الأمان.",
  alternates: {
    canonical: canonicalUrl("/faq"),
  },
};

const faqData = [
  {
    q: "ما هي منصة MySeha (سجلي الطبي) وما الهدف منها؟",
    a: "منصة MySeha منصة صحية تهدف لمساعدة الأسر في توحيد وحفظ تاريخهم الصحي، وتتبع نمو الأطفال وتطعيماتهم، مع توفير أدوات مساندة للعيادات لتسهيل المتابعة الطبية.",
  },
  {
    q: "كم تبلغ تكلفة استخدام منصة MySeha للأسر والعيادات؟",
    a: "فضاء العائلة مجاني للأسر لحفظ ومتابعة المؤشرات الصحية ونمو الأطفال والوثائق. أما بوابة العيادات والمراكز الطبية فتتوفر باشتراكات مخصصة وفق حجم العمل والكوادر الطبية (تواصل معنا للاستفسار).",
  },
  {
    q: "كيف تحمي منصة MySeha خصوصية وسرية السجلات الطبية؟",
    a: "تعتمد المنصة قواعد وصول صارمة على مستوى قاعدة البيانات (Row Level Security - RLS)، تضمن عزل بيانات كل أسرة، وحجب التفاصيل السريرية برمجياً عن موظفي الاستقبال وإداريي المنصة، مع منح المريض التحكم الكامل في مشاركة ملفه.",
  },
  {
    q: "كيف تنضم العيادات والمراكز الطبية إلى بوابة MySeha Clinic؟",
    a: "تعمل بوابة العيادات حالياً بنظام الدعوات المعتمدة للمؤسسات والكوادر الطبية في مرحلتها التجريبية. يمكن للعيادات الراغبة في الانضمام التواصل لطلب تفعيل البوابة.",
  },
  {
    q: "ما هي المعايير الطبية المعتمدة لمتابعة نمو الأطفال؟",
    a: "تعتمد المنصة جداول منظمة الصحة العالمية الرسمية (WHO Child Growth Standards) من الولادة حتى 5 سنوات لمقاييس الوزن والطول ومحيط الرأس، والمراجع حتى سن 19 عاماً لحساب كتلة الجسم والـ Z-score بدقة رياضية.",
  },
  {
    q: "هل يمكن للمريض مشاركة سجله الطبي بأمان مع طبيب أو استشاري خارجي؟",
    a: "نعم، تتيح المنصة خاصية المشاركة الآمنة المؤقتة عبر رابط مشفر أو رمز QR مع رقم سري ينتهي تلقائياً بعد فترة محددة، مما يسمح للطبيب المعالج بالاطلاع على الفحوصات والتحاليل دون الحاجة لإرسالها عبر تطبيقات غير مخصصة للبيانات الطبية.",
  },
];

export default function FAQPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqData.map((item) => ({
      "@type": "Question",
      "name": item.q,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": item.a,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-12 px-4" dir="rtl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="max-w-3xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-teal-600 hover:text-teal-700 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>العودة للرئيسية</span>
            </Link>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
              الأسئلة الشائعة حول منصة MySeha
            </h1>
          </div>
        </div>

        <div className="space-y-6">
          {faqData.map((item, index) => (
            <article
              key={index}
              className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm"
            >
              <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-start gap-2.5">
                <HelpCircle className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                <span>{item.q}</span>
              </h2>
              <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 leading-relaxed pr-7">
                {item.a}
              </p>
            </article>
          ))}
        </div>

        <footer className="mt-12 text-center text-xs text-slate-400 space-y-1">
          <div>MySeha Platform · أسئلة وأجوبة شائعة</div>
        </footer>
      </div>
    </div>
  );
}
