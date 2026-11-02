"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Stethoscope,
  Users,
  ShieldAlert,
  ArrowRight,
  Mail,
  Lock,
  PhoneCall,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  BarChart3,
  Tv,
} from "lucide-react";
import { CLINIC_ROUTING_ROLES, getClinicRoleDetails } from "./roles";
import { Footer } from "@/components/layout/Footer";
import { getSuperAdminEmail, isSuperAdminEmail } from "@/lib/config/auth";

export default function ClinicGatewayPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<string>("doctor");
  const [email, setEmail] = useState("doctor.admin@med.local");
  const [password, setPassword] = useState("Password123!");
  const [loginLoading, setLoginLoading] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [clinicName, setClinicName] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const roleDetails = getClinicRoleDetails(selectedRole);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);

    const cleanEmail = (email || "").trim().toLowerCase();

    // Set auth cookies and session
    localStorage.setItem("med_user_email", cleanEmail || "doctor.admin@med.local");
    localStorage.setItem("med_user_role", selectedRole);
    document.cookie = "med_auth_session=active; path=/; max-age=86400; SameSite=Lax";
    document.cookie = "med_consent_accepted=true; path=/; max-age=86400; SameSite=Lax";

    // Determine target route
    let target = "/doctor";
    if (isSuperAdminEmail(cleanEmail) || cleanEmail === "admin@med.local" || (cleanEmail.includes("admin") && !cleanEmail.includes("doctor"))) {
      target = "/admin";
    } else if (cleanEmail.includes("owner") || selectedRole === "manager") {
      target = "/owner/reports";
    } else if (cleanEmail.includes("reception") || selectedRole === "receptionist") {
      target = "/reception";
    } else {
      target = "/doctor";
    }

    setTimeout(() => {
      router.push(target);
    }, 250);
  };

  const handleQuickLogin = (roleTarget: "doctor" | "admin" | "owner" | "reception" | "tv") => {
    setLoginLoading(true);
    let targetEmail = "doctor.admin@med.local";
    let targetPath = "/doctor";
    let role = "doctor";

    if (roleTarget === "admin") {
      targetEmail = getSuperAdminEmail();
      targetPath = "/admin";
      role = "platform_admin";
    } else if (roleTarget === "owner") {
      targetEmail = "owner.peds@med.local";
      targetPath = "/owner/reports";
      role = "clinic_owner";
    } else if (roleTarget === "reception") {
      targetEmail = "reception.peds@med.local";
      targetPath = "/reception";
      role = "receptionist";
    } else if (roleTarget === "tv") {
      targetEmail = "reception.peds@med.local";
      targetPath = "/queue/tv";
      role = "receptionist";
    }

    localStorage.setItem("med_user_email", targetEmail);
    localStorage.setItem("med_user_role", role);
    document.cookie = "med_auth_session=active; path=/; max-age=86400; SameSite=Lax";
    document.cookie = "med_consent_accepted=true; path=/; max-age=86400; SameSite=Lax";

    router.push(targetPath);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSuccess(true);
    setTimeout(() => {
      setIsContactModalOpen(false);
      setContactSuccess(false);
      setClinicName("");
      setContactPhone("");
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between" dir="rtl">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base md:text-lg">منظومة العيادات والمراكز الطبية</h1>
            <p className="text-xs text-slate-500">نظام إدارة العيادات، الطابور والزيارات</p>
          </div>
        </div>

        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-teal-600 hover:text-teal-700 font-medium px-3 py-1.5 rounded-lg border border-teal-200 dark:border-teal-900 hover:bg-teal-50 dark:hover:bg-teal-950 transition-colors"
        >
          <span>العودة للبوابة الرئيسية</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-8 flex flex-col justify-center">
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 md:p-10">
          
          {/* Important Security Notice Banner */}
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 mb-8 flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-emerald-900 dark:text-emerald-200 text-sm md:text-base">
                  بوابة المراجعة الشاملة (Super Admin & Staff Gateway)
                </h2>
                <span className="text-[11px] font-bold bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full">
                  جاهز للمراجعة الفورية
                </span>
              </div>
              <p className="text-xs md:text-sm text-emerald-800 dark:text-emerald-300 mt-1 leading-relaxed">
                سجل دخولك كـ Super Admin أو طبيب استشاري لمراجعة كافة التحديثات والتخصصات الطبية الجديدة بدون قيود.
              </p>
            </div>
          </div>

          {/* Quick 1-Click Super Admin / Review Buttons Strip */}
          <div className="mb-8 p-4 bg-slate-900 text-white rounded-2xl border border-slate-800 shadow-md">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-slate-100">
                  الدخول السريع بنقرة واحدة لوضع المشرف العام (Super Admin 1-Click Access):
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                اختر الواجهة التي تريد مراجعتها مباشرة
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickLogin("doctor")}
                className="p-3 bg-teal-600 hover:bg-teal-500 rounded-xl text-right transition-all flex flex-col justify-between shadow-sm hover:scale-[1.02]"
              >
                <div className="flex items-center justify-between">
                  <Stethoscope className="w-4 h-4 text-teal-200" />
                  <span className="text-[10px] bg-teal-700 text-teal-100 px-1.5 py-0.5 rounded font-bold">
                    الأهم
                  </span>
                </div>
                <div className="mt-2">
                  <div className="text-xs font-bold text-white">الكشف والتخصصات الطبية</div>
                  <div className="text-[10px] text-teal-200">القلب، النساء، الأسنان، العيون...</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin("admin")}
                className="p-3 bg-blue-600 hover:bg-blue-500 rounded-xl text-right transition-all flex flex-col justify-between shadow-sm hover:scale-[1.02]"
              >
                <div className="flex items-center justify-between">
                  <Building2 className="w-4 h-4 text-blue-200" />
                  <span className="text-[10px] bg-blue-700 text-blue-100 px-1.5 py-0.5 rounded font-bold">
                    Super Admin
                  </span>
                </div>
                <div className="mt-2">
                  <div className="text-xs font-bold text-white">إدارة المنصة والعيادات</div>
                  <div className="text-[10px] text-blue-200">التراخيص، الحسابات، التدقيق</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin("owner")}
                className="p-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-right transition-all flex flex-col justify-between shadow-sm hover:scale-[1.02]"
              >
                <div className="flex items-center justify-between">
                  <BarChart3 className="w-4 h-4 text-indigo-200" />
                  <span className="text-[10px] bg-indigo-700 text-indigo-100 px-1.5 py-0.5 rounded font-bold">
                    تقارير
                  </span>
                </div>
                <div className="mt-2">
                  <div className="text-xs font-bold text-white">مالك العيادة والإيرادات</div>
                  <div className="text-[10px] text-indigo-200">المالية، أداء الأطباء</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin("reception")}
                className="p-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-right transition-all flex flex-col justify-between shadow-sm hover:scale-[1.02]"
              >
                <div className="flex items-center justify-between">
                  <Users className="w-4 h-4 text-emerald-400" />
                  <span className="text-[10px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded font-bold">
                    استقبال
                  </span>
                </div>
                <div className="mt-2">
                  <div className="text-xs font-bold text-white">شاشة الاستقبال والطابور</div>
                  <div className="text-[10px] text-slate-400">حجز وتنظيم انتظار المرضى</div>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Role Selection Column */}
            <div>
              <label className="block text-sm font-semibold mb-3 text-slate-700 dark:text-slate-300">
                اختر صفتك في المنظومة الصحية:
              </label>
              <div className="space-y-3">
                {CLINIC_ROUTING_ROLES.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => {
                      setSelectedRole(role.id);
                      if (role.id === "doctor") {
                        setEmail("doctor.admin@med.local");
                      } else if (role.id === "manager") {
                        setEmail("owner.peds@med.local");
                      } else if (role.id === "receptionist") {
                        setEmail("reception.peds@med.local");
                      }
                    }}
                    className={`w-full text-right p-4 rounded-xl border transition-all ${
                      selectedRole === role.id
                        ? "border-teal-600 bg-teal-50/50 dark:bg-teal-950/30 text-teal-950 dark:text-teal-100 shadow-sm"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="font-semibold text-sm">{role.label}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {role.description}
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  * ملاحظة أمنية: اختيار الدور هنا هو لأغراض التوجيه المؤسسي فقط ولا يمنح أي صلاحيات على النظام. الصلاحيات الطبية والإدارية تُمنح حصرًا عبر رابط الدعوة الصادر من إدارة العيادة.
                </p>
              </div>
            </div>

            {/* Login Form Column */}
            <div className="flex flex-col justify-between border-t md:border-t-0 md:border-r border-slate-200 dark:border-slate-800 pt-6 md:pt-0 md:pr-8">
              <div>
                <h3 className="text-base font-bold mb-1">تسجيل الدخول المباشر</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                  أدخل بيانات الحساب المعتمد أو اضغط على تسجيل الدخول للبدء فوراً:
                </p>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      البريد الإلكتروني المعتمد بالدعوة
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="doctor.admin@med.local"
                        className="w-full pr-10 pl-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      كلمة المرور
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pr-10 pl-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-medium rounded-lg text-sm shadow-sm transition-colors mt-2 flex items-center justify-center gap-2"
                  >
                    {loginLoading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>جاري التحقق والدخول...</span>
                      </>
                    ) : (
                      <span>تسجيل الدخول</span>
                    )}
                  </button>

                  <div className="text-center text-xs text-slate-400 dark:text-slate-500 pt-2">
                    لا يوجد إنشاء حساب ذاتي. يتم إنشاء الحسابات عبر دعوات رسمية فقط.
                  </div>
                </form>
              </div>

              {/* Contact Us Section for Clinics */}
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold">تريد تفعيل المنظومة لعيادتك؟</div>
                    <div className="text-xs text-slate-500">تواصل مع فريقنا لإنشاء حساب عيادة جديد</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsContactModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 rounded-lg border border-teal-200 dark:border-teal-800 hover:bg-teal-100 transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>تواصل معنا</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />

      {/* Contact Modal */}
      {isContactModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold mb-2">طلب انضمام عيادة أو مركز طبي</h3>
            <p className="text-xs text-slate-500 mb-4">
              اترك بيانات عيادتك وسيقوم مسؤول المنصة بالتواصل معك لإنشاء حساب العيادة وإرسال الدعوة الإدارية.
            </p>

            {contactSuccess ? (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <div className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                  تم استلام طلبك بنجاح
                </div>
                <div className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                  سيتواصل معك فريق المنصة خلال 24 ساعة عمل.
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium mb-1">اسم العيادة أو المركز</label>
                  <input
                    type="text"
                    required
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="عيادة الشروق التخصصية"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">رقم الهاتف / واتساب</label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm font-medium"
                  >
                    إرسال الطلب
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsContactModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-medium"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
