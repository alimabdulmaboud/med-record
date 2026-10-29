import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ShieldCheck,
  Lock,
  FileText,
  UserCheck,
  Server,
  Trash2,
  Download,
  AlertTriangle,
  Mail,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { canonicalUrl, BRAND_NAME_AR, BRAND_NAME_EN, SITE_URL } from "@/lib/config/site";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: `سياسة الخصوصية وحماية البيانات الشخصية — ${BRAND_NAME_AR} (${BRAND_NAME_EN})`,
  description:
    "سياسة الخصوصية لمنصة MySeha وفق أحكام قانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020 ولائحته التنفيذية رقم 816 لسنة 2025.",
  alternates: {
    canonical: canonicalUrl("/privacy"),
  },
};

export default function PrivacyPage() {
  const lastUpdated = "أكتوبر 2026";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col" dir="rtl">
      {/* Header / Nav */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-teal-600 text-white font-bold text-base flex items-center justify-center shadow-sm">
              M
            </span>
            <span className="font-bold text-slate-900 dark:text-white text-base">
              {BRAND_NAME_AR}
            </span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/terms"
              className="text-slate-600 dark:text-slate-300 hover:text-teal-600 font-medium transition-colors"
            >
              شروط الاستخدام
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
        {/* Title Badge & Hero */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span>الامتثال لقانون حماية البيانات الشخصية رقم 151 لسنة 2020</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            سياسة الخصوصية وحماية البيانات الشخصية
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            تلتزم منصة <strong>MySeha (سجلي الطبي)</strong> بحماية خصوصيتك ومعاملة بياناتك الصحية والشخصية بأعلى معايير الأمان والشفافية القانونية وفقاً للقوانين المصرية واللوائح المنظمة.
          </p>
          <p className="text-[11px] text-slate-400">
            تاريخ التحديث: {lastUpdated} · الإصدار القانوني 1.2
          </p>
        </div>

        {/* Legal Basis Banner */}
        <div className="p-5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900/60 text-teal-950 dark:text-teal-100 space-y-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-bold text-teal-900 dark:text-teal-200">
            <Lock className="w-4 h-4 text-teal-600 shrink-0" />
            <span>الأساس التشريعي للمعالجة</span>
          </div>
          <p className="leading-relaxed text-teal-900/90 dark:text-teal-100/90">
            تخضع معالجة البيانات الشخصية والصحية على هذه المنصة لأحكام <strong>قانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020</strong>، ولائحته التنفيذية الصادرة بقرار رئيس مجلس الوزراء رقم <strong>816 لسنة 2025</strong>. يتم جمع ومعالجة البيانات بناءً على موافقتك الصريحة الحرة والمستنيرة، ولا تتم مشاركة بياناتك الصحية إطلاقاً لأغراض تجارية أو إعلانية.
          </p>
        </div>

        {/* Section 1: Data Controller */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              1
            </span>
            <span>الجهة المتحكمة بالبيانات (Data Controller)</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            الجهة المتحكمة في معالجة بياناتك هي إدارة <strong>منصة MySeha (سجلي الطبي)</strong>، الكائن مقرها التشغيلي في القاهرة، جمهورية مصر العربية.
          </p>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 text-xs space-y-1.5">
            <p><strong>البريد الإلكتروني لمسؤول حماية البيانات (DPO):</strong> privacy@myseha.cc</p>
            <p><strong>بوابة استقبال طلبات أصحاب البيانات:</strong> <Link href="/data-requests" className="text-teal-600 font-semibold hover:underline">صفحة تقديم طلبات حقوق البيانات</Link></p>
          </div>
        </section>

        {/* Section 2: Data Categories */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              2
            </span>
            <span>فئات البيانات التي نقوم بجمعها</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            نقوم بجمع نوعين من البيانات وفق تصنيف القانون المصري للبيانات الشخصية:
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-teal-600" />
                <span>أ. بيانات شخصية عامة</span>
              </h3>
              <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-disc list-inside">
                <li>الاسم الكامل لصاحب الحساب وأفراد الأسرة.</li>
                <li>عنوان البريد الإلكتروني ورقم الهاتف.</li>
                <li>تاريخ الميلاد، والنوع (ذكر/أنثى)، وصلة القرابة.</li>
                <li>بيانات جهات الاتصال في حالات الطوارئ.</li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 space-y-2">
              <h3 className="font-bold text-xs sm:text-sm text-rose-900 dark:text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>ب. بيانات شخصية حساسة (بيانات صحية)</span>
              </h3>
              <ul className="text-xs text-rose-900/90 dark:text-rose-200/90 space-y-1.5 list-disc list-inside">
                <li>القياسات الحيوية (ضغط الدم، السكر، الحرارة، الوزن، الطول).</li>
                <li>سجلات التطعيمات والجرعات وتواريخها.</li>
                <li>قوائم الحساسية الدوائية والغذائية والأمراض المزمنة.</li>
                <li>مستندات وتقارير التحاليل الطبية والأشعة المرفوعة من قِبلكم.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 3: Legal Basis & Minor Protection */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              3
            </span>
            <span>الأساس القانوني وحماية بيانات الأطفال (القُصّر)</span>
          </h2>
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-3">
            <p>
              تنص المادة (12) من القانون 151 لسنة 2020 على حظر معالجة البيانات الحساسة إلا بموافقة كتابية أو إلكترونية صريحة من صاحب البيانات. عند إنشائك حساباً على MySeha، فإنك تمنح هذه الموافقة الصريحة لغرض حفظ ومتابعة سجلاتك الصحية فقط.
            </p>
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
              <h4 className="font-bold text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>إلزامية موافقة الولي الشرعي للأطفال دون 18 عاماً (المادة 13):</span>
              </h4>
              <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                لا يجوز معالجة أي بيانات صحية أو شخصية لطفل أو قاصر دون سن الثامنة عشرة إلا بموافقة الولي الطبيعي (الأب أو الأم) أو الوصي القانوني. توفر المنصة إقراراً صريحاً عند إضافة ملف أي طفل، ويتحمل منشئ الحساب مسؤولية كونه الولي الشرعي على التابعين المسجلين.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Storage & Cross-Border Transfer */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              4
            </span>
            <span>موقع تخزين البيانات والنقل عبر الحدود (المادة 14)</span>
          </h2>
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-3">
            <p>
              انطلاقاً من مبدأ الشفافية والأمانة التامة مع مستخدمينا، نوضح الآتي بشأن البنية التحتية:
            </p>
            <ul className="space-y-2 list-disc list-inside text-xs">
              <li>
                <strong>موقع الخوادم:</strong> تستضيف المنصة قواعد بياناتها السحابية المشفرة لدى موفر بنية تحتية سحابية رائد عالمياً في منطقة <strong>فرانكفورت بألمانيا (الاتحاد الأوروبي - EU Central)</strong>.
              </li>
              <li>
                <strong>مستوى الحماية:</strong> تخضع مراكز البيانات تلك للائحة العامة الأوروبية لحماية البيانات (GDPR) وتتمتع بشهادات أمان عالمية تشمل ISO/IEC 27001، وSOC 2 Type II، وتوفر مستوى حماية لا يقل عن الحماية المنصوص عليها في القانون المصري رقم 151 لسنة 2020 وفق ضوابط النقل عبر الحدود (المادة 14).
              </li>
              <li>
                <strong>التشفير الصارم:</strong> يتم تشفير كافة البيانات أثناء انتقالها عبر الإنترنت باستخدام بروتوكول TLS 1.3 المتطور، كما يتم تشفير كافة البيانات أثناء استقرارها في قواعد البيانات باستخدام معيار AES-256.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 5: Access Control & Privacy Architecture */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              5
            </span>
            <span>هندسة العزل البرمجي وأذونات الوصول (RLS)</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            تعتمد المنصة مبدأ "الخصوصية في التصميم" (Privacy by Design) عبر قواعد أمان مستوى الصف في قاعدة البيانات (Row Level Security):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 text-xs space-y-1">
              <strong className="text-teal-700 dark:text-teal-400 block font-bold">عزل بيانات الأسر</strong>
              <span className="text-slate-600 dark:text-slate-400">لا يمكن لأي حساب عائلي الاطلاع على بيانات أو أفراد أي عائلة أخرى.</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 text-xs space-y-1">
              <strong className="text-teal-700 dark:text-teal-400 block font-bold">عزل العيادات</strong>
              <span className="text-slate-600 dark:text-slate-400">بيانات كشوفات وتذاكر كل عيادة معزولة تماماً عن العيادات والمراكز الأخرى.</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 text-xs space-y-1">
              <strong className="text-teal-700 dark:text-teal-400 block font-bold">حظر السكرتارية والمدراء</strong>
              <span className="text-slate-600 dark:text-slate-400">موظفو الاستقبال ومدراء المنصة محظورون برمجياً من قراءة السجلات السريرية.</span>
            </div>
          </div>
        </section>

        {/* Section 6: Data Subject Rights */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              6
            </span>
            <span>حقوقك القانونية السبعة كصاحب بيانات</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            يضمن لك القانون المصري رقم 151 لسنة 2020 واللائحة 816 لسنة 2025 الحقوق التالية، ونلتزم بالرد عليها خلال مدة أقصاها <strong>30 يوماً عمل</strong>:
          </p>

          <div className="space-y-3 pt-2 text-xs">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold text-slate-900 dark:text-white">1. حق العلم والإحاطة:</strong> الإحاطة بنوعية البيانات المجمعة وأسباب المعالجة ومواقع التخزين.
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <Download className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold text-slate-900 dark:text-white">2. حق نقل البيانات وتنزيلها (Data Portability):</strong> تنزيل نسخة رقمية كاملة من ملفات وسجلات أسرتك بتنسيقي JSON أو CSV في أي وقت من إعدادات حسابك.
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <FileText className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold text-slate-900 dark:text-white">3. حق التصحيح والتعديل:</strong> تعديل أي بيانات شخصية أو صحية غير دقيقة مباشرة من الواجهة أو بطلب رسمي.
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <Trash2 className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold text-slate-900 dark:text-white">4. حق المحو والحذف الكامل (الحق في النسيان):</strong> حذف حسابك وسجلاتك بالكامل بنقرة زر واحدة أو بتقديم طلب رسمي، ويتم مسح البيانات من كافة قواعد البيانات فوراً.
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold text-slate-900 dark:text-white">5. حق الاعتراض وسحب الموافقة:</strong> يمكنك سحب موافقتك على معالجة بياناتك الصحية في أي وقت وإيقاف استخدام المنصة.
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: Retention & Data Requests CTA */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
              7
            </span>
            <span>فترة الاحتفاظ بالبيانات وآلية ممارسة حقوقك</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            نحتفظ ببياناتك طالما أن حسابك مفعّل. عند قيامك بطلب حذف الحساب من شاشة الإعدادات، يتم فوراً شطب البيانات نهائياً. لممارسة أي حق من حقوقك المقررة قانوناً، يُرجى استخدام بوابتنا الرسمية المخصصة:
          </p>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <Link
              href="/data-requests"
              className="py-3 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>تقديم طلب رسمي لممارسة حقوق البيانات</span>
            </Link>
            <Link
              href="/family/settings"
              className="py-3 px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>تصدير البيانات أو حذف الحساب مباشرة من الإعدادات</span>
            </Link>
          </div>
        </section>

        {/* Contact DPO Card */}
        <div className="p-6 rounded-3xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <Mail className="w-6 h-6 text-teal-600 mx-auto" />
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            هل لديك أي استفسار قانوني حول خصوصيتك؟
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            فريق الامتثال وحماية البيانات لدينا جاهز للرد على استفساراتك عبر البريد:{" "}
            <a href="mailto:privacy@myseha.cc" className="text-teal-600 font-bold hover:underline">
              privacy@myseha.cc
            </a>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
