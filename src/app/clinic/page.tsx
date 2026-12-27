"use client";

import React, { useState, Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { CLINIC_ROUTING_ROLES, getClinicRoleDetails } from "./roles";
import { Footer } from "@/components/layout/Footer";
import { isSuperAdminEmail } from "@/lib/config/auth";
import { createClient } from "@/lib/supabase/client";
import {
  getClinicPortalTarget,
  isStaffRole,
  isSupabaseConfigured,
} from "@/lib/supabase/config";

function ClinicGatewayContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedRole, setSelectedRole] = useState<string>("doctor");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [clinicName, setClinicName] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const roleDetails = getClinicRoleDetails(selectedRole);

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam === "admin_required" || errorParam === "unauthorized") {
      setErrorMessage("عذراً، مسار الإدارة محصور بالمشرف العام فقط. يرجى تسجيل الدخول بحساب المشرف المصرح له.");
    } else if (errorParam === "session_required" || errorParam === "unauthenticated") {
      setErrorMessage("يرجى تسجيل الدخول أولاً للوصول إلى مساحة العمل الخاصة بك.");
    } else if (errorParam === "unauthorized_role") {
      setErrorMessage("عذراً، حساب العائلة غير مصرح له بالدخول إلى بوابات الكوادر الطبية والعيادات.");
    }
  }, [searchParams]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoginLoading(true);

    const cleanEmail = (email || "").trim().toLowerCase();

    if (!cleanEmail || !password) {
      setErrorMessage("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      setLoginLoading(false);
      return;
    }

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error || !data.user) {
          setErrorMessage("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
          setLoginLoading(false);
          return;
        }

        let resolvedRole: string | null =
          typeof data.user.app_metadata?.role === "string"
            ? data.user.app_metadata.role
            : null;

        if (!resolvedRole && isSuperAdminEmail(data.user.email)) {
          resolvedRole = "platform_admin";
        }

        if (!resolvedRole) {
          const { data: roleRow } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", data.user.id)
            .is("revoked_at", null)
            .limit(1)
            .maybeSingle();
          resolvedRole = roleRow?.role ?? null;
        }

        if (!isStaffRole(resolvedRole) && !isSuperAdminEmail(data.user.email)) {
          await supabase.auth.signOut();
          setErrorMessage("عذراً، هذا الحساب غير مصرح له بالدخول إلى بوابات الكوادر الطبية والعيادات.");
          setLoginLoading(false);
          return;
        }

        const effectiveRole = resolvedRole || selectedRole;
        localStorage.setItem("med_user_email", cleanEmail);
        localStorage.setItem("med_user_role", effectiveRole);
        document.cookie = `med_user_email=${encodeURIComponent(cleanEmail)}; path=/; max-age=86400; SameSite=Lax`;
        document.cookie = `med_user_role=${encodeURIComponent(effectiveRole)}; path=/; max-age=86400; SameSite=Lax`;
        document.cookie = "med_auth_session=active; path=/; max-age=86400; SameSite=Lax";
        document.cookie = "med_consent_accepted=true; path=/; max-age=86400; SameSite=Lax";

        router.push(getClinicPortalTarget(effectiveRole));
        return;
      } catch {
        setErrorMessage("حدث خطأ أثناء الاتصال بخدمة المصادقة. يرجى المحاولة مرة أخرى.");
        setLoginLoading(false);
        return;
      }
    }

    // Local/test fallback only when Supabase env is not configured (never allow hardcoded passwords)
    if (isSuperAdminEmail(cleanEmail)) {
      setErrorMessage("يتطلب دخول المشرف العام تفعيل مصادقة Supabase في البيئة الحالية.");
      setLoginLoading(false);
      return;
    }

    if (password.length < 6) {
      setErrorMessage("كلمة المرور غير صحيحة.");
      setLoginLoading(false);
      return;
    }

    localStorage.setItem("med_user_email", cleanEmail);
    localStorage.setItem("med_user_role", selectedRole);
    document.cookie = `med_user_email=${encodeURIComponent(cleanEmail)}; path=/; max-age=86400; SameSite=Lax`;
    document.cookie = `med_user_role=${encodeURIComponent(selectedRole)}; path=/; max-age=86400; SameSite=Lax`;
    document.cookie = "med_auth_session=active; path=/; max-age=86400; SameSite=Lax";
    document.cookie = "med_consent_accepted=true; path=/; max-age=86400; SameSite=Lax";

    const target = getClinicPortalTarget(
      cleanEmail.includes("owner")
        ? "clinic_owner"
        : cleanEmail.includes("reception")
          ? "receptionist"
          : selectedRole
    );

    router.push(target);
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
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-8 flex flex-col justify-center">
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 md:p-10">
          
          {/* Security Banner */}
          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 mb-8 flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm md:text-base">
                  بوابة الكوادر الطبية والمشرفين (Staff & Admin Gateway)
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                الدخول مخصص للكوادر الطبية المعتمدة عبر الدعوات الرسمية، وللمشرف العام على المنصة بكلمة المرور المعتمدة.
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="mb-6 flex items-center gap-2.5 p-3.5 text-sm text-rose-800 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl">
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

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
                  * ملاحظة أمنية: الدخول متاح فقط من خلال حساب المشرف العام المعتمد أو عبر رابط الدعوة الصادر من إدارة العيادة.
                </p>
              </div>
            </div>

            {/* Login Form Column */}
            <div className="flex flex-col justify-between border-t md:border-t-0 md:border-r border-slate-200 dark:border-slate-800 pt-6 md:pt-0 md:pr-8">
              <div>
                <h3 className="text-base font-bold mb-1">تسجيل الدخول</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                  أدخل بيانات الحساب المعتمد للمتابعة:
                </p>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      البريد الإلكتروني المعتمد
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your.email@example.com"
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
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <span>تسجيل الدخول</span>
                    )}
                  </button>
                </form>
              </div>

              {/* Onboarding Invitation Callout */}
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  <ShieldAlert className="w-4 h-4 text-teal-600" />
                  <span>هل تود ربط عيادتك بمنظومة بصحة؟</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
                  الانضمام للعيادات متاح حصرياً عبر دعوات المنصة المعتمدة. تواصل مع الدعم الفني لإصدار دعوة رسمية لعيادتك.
                </p>
                <button
                  type="button"
                  onClick={() => setIsContactModalOpen(true)}
                  className="w-full py-2 px-3 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-slate-500" />
                  <span>طلب دعوة أو استفسار للعيادة</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Contact Support Modal */}
      {isContactModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800">
            <h3 className="font-bold text-base mb-2">طلب دعوة لعيادة جديدة</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              أدخل بيانات عيادتك للتواصل وموافاتكم برابط التفعيل المباشر:
            </p>

            {contactSuccess ? (
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 rounded-xl text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <div className="font-bold text-sm text-emerald-900 dark:text-emerald-200">
                  تم استلام طلبكم بنجاح
                </div>
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  سيقوم مسؤول الدعم بالتواصل معكم وإصدار رابط الدعوة المعتمد.
                </p>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1">اسم العيادة أو المركز</label>
                  <input
                    type="text"
                    required
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="مثال: مركز الحياة الطبي"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">رقم الهاتف / واتساب</label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+20 100 000 0000"
                    dir="ltr"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-medium"
                  >
                    إرسال الطلب
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsContactModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default function ClinicGatewayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <span className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ClinicGatewayContent />
    </Suspense>
  );
}
