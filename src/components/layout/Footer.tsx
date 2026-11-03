import React from "react";
import Link from "next/link";
import { ShieldCheck, PhoneCall, Heart } from "lucide-react";
import { BRAND_NAME_AR, BRAND_NAME_EN } from "@/lib/config/site";
import { GooglePreferredSource } from "@/components/common/GooglePreferredSource";

interface FooterProps {
  className?: string;
}

export function Footer({ className = "" }: FooterProps) {
  return (
    <footer
      className={`border-t border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 backdrop-blur-sm text-slate-600 dark:text-slate-400 py-10 px-4 sm:px-6 lg:px-8 text-xs ${className}`}
      dir="rtl"
    >
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Grid: Links and Brand Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Brand & Identity */}
          <div className="space-y-3 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-teal-600 text-white font-bold text-base flex items-center justify-center shadow-sm">
                B
              </span>
              <span className="font-bold text-slate-900 dark:text-white text-base">
                {BRAND_NAME_AR}
              </span>
            </Link>
            <p className="text-slate-500 leading-relaxed text-xs">
              سجلك الطبي العائلي الموحد، ونظام متخصص لإدارة العيادات في مصر وفق أعلى معايير الخصوصية والأمان.
            </p>
            <div className="flex items-center gap-1.5 text-teal-700 dark:text-teal-400 text-[11px] font-medium pt-1">
              <ShieldCheck className="w-4 h-4 shrink-0 text-teal-600" />
              <span>متوافق مع قانون حماية البيانات المصري 151/2020</span>
            </div>
          </div>

          {/* Col 2: Public Navigation */}
          <div>
            <h4 className="font-bold text-slate-900 dark:text-white mb-3 text-xs uppercase tracking-wider">
              صفحات المنصة
            </h4>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="hover:text-teal-600 transition-colors">
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-teal-600 transition-colors">
                  دليل الخدمات وحلول العيادات
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-teal-600 transition-colors">
                  الأسئلة الشائعة والإجابات
                </Link>
              </li>
              <li>
                <Link href="/clinic" className="hover:text-teal-600 transition-colors">
                  بوابة الأطباء والعيادات
                </Link>
              </li>
              <li>
                <Link href="/family" className="hover:text-teal-600 transition-colors">
                  دخول فضاء العائلة
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Legal & Privacy Rights */}
          <div>
            <h4 className="font-bold text-slate-900 dark:text-white mb-3 text-xs uppercase tracking-wider">
              الخصوصية والامتثال القانوني
            </h4>
            <ul className="space-y-2">
              <li>
                <Link href="/privacy" className="hover:text-teal-600 transition-colors">
                  سياسة الخصوصية وحماية البيانات
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-teal-600 transition-colors">
                  شروط الاستخدام وإخلاء المسؤولية
                </Link>
              </li>
              <li>
                <Link href="/data-requests" className="hover:text-teal-600 transition-colors font-medium text-teal-700 dark:text-teal-400">
                  طلبات حقوق البيانات وتصدير/حذف الحساب
                </Link>
              </li>
              <li>
                <Link href="/consent" className="hover:text-teal-600 transition-colors">
                  إقرار الاستخدام الطبي
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Medical Disclaimer & Emergency Notice */}
          <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300 text-xs">
              <PhoneCall className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>طوارئ الإسعاف المصرية</span>
            </div>
            <p className="text-[11px] text-amber-800 dark:text-amber-200/90 leading-relaxed">
              تطبيق بصحة (Bseha) أداة توثيق شخصية وليس بديلاً عن الطبيب. في الحالات الحرجة اتصل فوراً بالإسعاف على الرقم <strong className="font-bold text-amber-900 dark:text-amber-100">123</strong> أو توجه لأقرب طوارئ.
            </p>
          </div>
        </div>

        {/* Google Preferred Source Integration */}
        <div className="pt-2">
          <GooglePreferredSource variant="banner" domain="bseha.cc" />
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} منصة {BRAND_NAME_AR} ({BRAND_NAME_EN}) · جميع الحقوق محفوظة · القاهرة، جمهورية مصر العربية
          </div>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:underline">
              الخصوصية
            </Link>
            <span>·</span>
            <Link href="/terms" className="hover:underline">
              الشروط
            </Link>
            <span>·</span>
            <Link href="/data-requests" className="hover:underline">
              حقوق البيانات
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
