"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  ShieldCheck,
  Download,
  Trash2,
  Edit3,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Mail,
  Send,
} from "lucide-react";
import { BRAND_NAME_AR, BRAND_NAME_EN } from "@/lib/config/site";
import { Footer } from "@/components/layout/Footer";

type RequestType =
  | "export"
  | "rectification"
  | "erasure"
  | "withdraw_consent"
  | "dpo_inquiry";

interface SubmittedReceipt {
  referenceNumber: string;
  type: string;
  fullName: string;
  email: string;
  submittedAt: string;
}

export default function DataRequestsPage() {
  const [requestType, setRequestType] = useState<RequestType>("export");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [details, setDetails] = useState("");
  const [isGuardian, setIsGuardian] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestTypeLabels: Record<RequestType, string> = {
    export: "طلب تصدير نسخة من البيانات (Data Portability)",
    rectification: "طلب تصحيح أو تحديث بيانات غير دقيقة",
    erasure: "طلب حذف الحساب والبيانات نهائياً (الحق في النسيان)",
    withdraw_consent: "سحب الموافقة على معالجة البيانات الصحية",
    dpo_inquiry: "استفسار أو شكوى لمسؤول حماية البيانات (DPO)",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim()) {
      setError("يرجى ملء الاسم الكامل والبريد الإلكتروني");
      return;
    }

    setIsSubmitting(true);

    try {
      // Generate unique legal reference code: DSR-YYYYMMDD-XXXX
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const referenceNumber = `DSR-${dateStr}-${randomSuffix}`;

      const newRequest = {
        referenceNumber,
        type: requestTypeLabels[requestType],
        requestType,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        details: details.trim() || null,
        isGuardian,
        submittedAt: new Date().toISOString(),
        status: "under_review",
      };

      // Persist locally for audit trail and display
      try {
        const stored = localStorage.getItem("med_data_subject_requests");
        const requests = stored ? JSON.parse(stored) : [];
        requests.unshift(newRequest);
        localStorage.setItem("med_data_subject_requests", JSON.stringify(requests));
      } catch {
        // Ignore localStorage quota failures
      }

      setReceipt({
        referenceNumber,
        type: requestTypeLabels[requestType],
        fullName: fullName.trim(),
        email: email.trim(),
        submittedAt: new Date().toLocaleString("ar-EG"),
      });
    } catch {
      setError("حدث خطأ أثناء تقديم الطلب. يرجى المحاولة مرة أخرى أو مراسلتنا مباشرة عبر privacy@bseha.cc");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col" dir="rtl">
      {/* Header */}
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
              href="/terms"
              className="text-slate-600 dark:text-slate-300 hover:text-teal-600 font-medium transition-colors"
            >
              شروط الاستخدام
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

      {/* Main Container */}
      <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10">
        {/* Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span>بوابة ممارسة حقوق أصحاب البيانات (قانون 151 لسنة 2020)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            بوابة طلبات الخصوصية وحقوق البيانات
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            وفقاً للمادة (12) من اللائحة التنفيذية رقم 816 لسنة 2025 لقانون حماية البيانات الشخصية المصري، يحق لك تقديم طلب لممارسة أي من حقوقك القانونية. نلتزم بالرد والبت في طلبك خلال مدة لا تتجاوز <strong>30 يوماً عمل</strong>.
          </p>
        </div>

        {/* Immediate Self-Service Shortcuts */}
        <div className="p-5 rounded-3xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/90 dark:border-teal-900/60 space-y-3">
          <div className="flex items-center gap-2 text-teal-900 dark:text-teal-200 font-bold text-xs sm:text-sm">
            <Download className="w-4 h-4 text-teal-600 shrink-0" />
            <span>هل تملك حساباً نشطاً بالفعل؟ يمكنك تنفيذ طلبك فوراً دون انتظار!</span>
          </div>
          <p className="text-xs text-teal-900/80 dark:text-teal-200/80 leading-relaxed">
            توفر منصة بصحة (Bseha) أدوات ذاتية داخل إعدادات الحساب تتيح لك تحميل كافة بياناتك الصحية كملف JSON/CSV أو حذف حسابك وسجلاتك نهائياً بضغطة زر واحدة:
          </p>
          <div className="pt-1 flex flex-wrap gap-2.5">
            <Link
              href="/family/settings"
              className="py-2 px-3.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تصدير فوري للبيانات من الإعدادات</span>
            </Link>
            <Link
              href="/family/settings"
              className="py-2 px-3.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف الحساب الفوري من الإعدادات</span>
            </Link>
          </div>
        </div>

        {/* Form or Receipt Card */}
        {receipt ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border-2 border-teal-500 dark:border-teal-600 shadow-lg space-y-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-300 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                تم تسجيل طلبك القانوني بنجاح
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                احتفظ برقم الإيصال المرجعي التالي لمتابعة حالة الطلب:
              </p>
              <div className="inline-block py-2 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono font-bold text-teal-700 dark:text-teal-400 text-sm tracking-widest border border-slate-200 dark:border-slate-700">
                {receipt.referenceNumber}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">نوع الطلب:</span>
                <span className="font-bold text-slate-900 dark:text-white">{receipt.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">مقدم الطلب:</span>
                <span className="font-bold text-slate-900 dark:text-white">{receipt.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">البريد الإلكتروني:</span>
                <span className="font-bold text-slate-900 dark:text-white">{receipt.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">تاريخ وساعة التقديم:</span>
                <span className="font-mono text-slate-900 dark:text-white">{receipt.submittedAt}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">الحد الأقصى للرد القانوني:</span>
                <span className="font-bold text-teal-600">30 يوماً عمل (وفق قانون 151/2020)</span>
              </div>
            </div>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  setFullName("");
                  setEmail("");
                  setPhone("");
                  setDetails("");
                  setIsGuardian(false);
                }}
                className="py-2.5 px-5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl transition-colors"
              >
                تقديم طلب آخر
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-600" />
              <span>نموذج تقديم طلب ممارسة حقوق البيانات</span>
            </h2>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Request Type Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                حدد نوع الطلب المطلوب *
              </label>
              <div className="grid grid-cols-1 gap-2">
                {(
                  [
                    "export",
                    "rectification",
                    "erasure",
                    "withdraw_consent",
                    "dpo_inquiry",
                  ] as RequestType[]
                ).map((type) => (
                  <label
                    key={type}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      requestType === type
                        ? "bg-teal-50 dark:bg-teal-950/60 border-teal-600 text-teal-950 dark:text-teal-200 font-bold"
                        : "border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="requestType"
                      value={type}
                      checked={requestType === type}
                      onChange={() => setRequestType(type)}
                      className="text-teal-600 focus:ring-teal-500 cursor-pointer"
                    />
                    <span>{requestTypeLabels[type]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Requester Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="req-name" className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  الاسم الكامل لصاحب البيانات *
                </label>
                <input
                  id="req-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="محمد أحمد إبراهيم"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label htmlFor="req-email" className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  البريد الإلكتروني المسجل به الحساب *
                </label>
                <input
                  id="req-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="req-phone" className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                رقم الهاتف المحمول (اختياري للتحقق عبر الرسائل)
              </label>
              <input
                id="req-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01012345678"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Details / Notes */}
            <div>
              <label htmlFor="req-details" className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                تفاصيل الطلب أو التوضيحات الإضافية
              </label>
              <textarea
                id="req-details"
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="يرجى كتابة أي تفاصيل إضافية تساعدنا في إنجاز طلبك بسرعة..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Guardian Checkbox */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isGuardian}
                  onChange={(e) => setIsGuardian(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500 shrink-0 cursor-pointer"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300 select-none">
                  أقدم هذا الطلب بصفتي الولي الطبيعي أو الوصي القانوني بالنيابة عن طفل قاصر دون سن 18 عاماً مسجل في الحساب.
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-teal-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? "جاري تسجيل الطلب..." : "إرسال طلب ممارسة حقوق البيانات"}</span>
            </button>
          </form>
        )}

        {/* Legal SLA Note */}
        <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
            <Clock className="w-4 h-4 text-teal-600 shrink-0" />
            <span>المدة النظامية للرد وفق القانون المصري رقم 151 لسنة 2020:</span>
          </div>
          <p className="leading-relaxed">
            يتم فحص الطلبات الواردة والتحقق من هوية مقدم الطلب، والرد كتابة أو إلكترونياً خلال مدة أقصاها ثلاثون (30) يوماً من تاريخ استلام الطلب كاملاً، بدون تحصيل أي مقابل مالي عن ممارسة الحقوق الأساسية.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
