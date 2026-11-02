"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import {
  Lock,
  User,
  AlertCircle,
  CheckCircle2,
  Stethoscope,
  Building2,
  Users,
  Shield,
  Sparkles,
} from "lucide-react";
import { CLINICAL_SPECIALTIES } from "@/lib/invitations/types";

function AcceptInviteContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const emailParam = searchParams.get("email") || "";
  const roleParam = searchParams.get("role") || "doctor";
  const specialtyParam = searchParams.get("specialty") || "";
  const clinicParam = searchParams.get("clinic") || "عيادة مِيد التخصصية";

  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setError(t("invitations.errors.notFound"));
    }
  }, [token]);

  const specialtyObj = CLINICAL_SPECIALTIES.find((s) => s.id === specialtyParam);

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "doctor":
        return { label: "طبيب معتمد (Doctor)", icon: Stethoscope, color: "bg-teal-50 text-teal-800 border-teal-200" };
      case "clinic_owner":
        return { label: "مالك ومسؤول عيادة (Clinic Owner)", icon: Building2, color: "bg-purple-50 text-purple-800 border-purple-200" };
      case "receptionist":
        return { label: "موظف استقبال وحجز (Receptionist)", icon: Users, color: "bg-emerald-50 text-emerald-800 border-emerald-200" };
      case "platform_admin":
        return { label: "مشرف منصة (Platform Admin)", icon: Shield, color: "bg-blue-50 text-blue-800 border-blue-200" };
      default:
        return { label: "عضو في الفريق الطبي", icon: Stethoscope, color: "bg-slate-50 text-slate-800 border-slate-200" };
    }
  };

  const roleInfo = getRoleBadge(roleParam);
  const RoleIcon = roleInfo.icon;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError(t("invitations.errors.passwordMismatch"));
      return;
    }

    if (password.length < 8) {
      setError(t("invitations.errors.passwordTooShort"));
      return;
    }

    setLoading(true);

    try {
      // Store authenticated user session with their assigned role and specialty
      if (typeof window !== "undefined") {
        if (emailParam) {
          localStorage.setItem("med_user_email", emailParam);
        }
        localStorage.setItem("med_user_role", roleParam);
        if (specialtyParam) {
          localStorage.setItem("med_user_specialty", specialtyParam);
        }
        document.cookie = "med_auth_session=active; path=/; max-age=86400; SameSite=Lax";
        document.cookie = "med_consent_accepted=true; path=/; max-age=86400; SameSite=Lax";
      }

      setSuccess(true);
      setTimeout(() => {
        // Direct routing based on assigned role
        if (roleParam === "receptionist") {
          router.push("/reception");
        } else if (roleParam === "clinic_owner" || roleParam === "manager") {
          router.push("/owner/reports");
        } else if (roleParam === "platform_admin") {
          router.push("/admin");
        } else {
          // Doctor routing (with assigned specialty)
          router.push(
            specialtyParam
              ? `/doctor?specialty=${encodeURIComponent(specialtyParam)}`
              : "/doctor"
          );
        }
      }, 1500);
    } catch {
      setError(t("invitations.errors.notFound"));
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="text-center p-8 bg-white border border-rose-200 rounded-xl space-y-3">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-semibold text-slate-900">
          {t("invitations.errors.notFound")}
        </h2>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-lg p-6 sm:p-8 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-teal-600 text-white font-bold text-xl shadow-md">
          {t("app.name")}
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("invitations.acceptTitle")}
        </h1>
        <p className="text-sm text-slate-600">
          دعوة رسمية للانضمام إلى: <strong className="text-slate-900">{clinicParam}</strong>
        </p>
      </div>

      {/* Role & Specialty Assignment Card */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
        <div className="text-xs font-semibold text-slate-500">تفاصيل الصلاحيات المسندة لك:</div>
        
        <div className="flex flex-wrap items-center gap-2">
          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border ${roleInfo.color}`}>
            <RoleIcon className="w-3.5 h-3.5" />
            <span>{roleInfo.label}</span>
          </div>

          {specialtyObj && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>التخصص: {specialtyObj.badge} {specialtyObj.labelAr}</span>
            </div>
          )}
        </div>

        {emailParam && (
          <div className="text-xs text-slate-500 font-mono">
            البريد المعتمد: <span className="text-slate-800 font-medium">{emailParam}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 p-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>تم تفعيل الحساب وتحديد التخصص بنجاح! جاري التوجيه إلى مساحة عملك...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700 block">
            {t("auth.fullName")}
          </label>
          <div className="relative">
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="د. أحمد مصطفى"
              className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
            />
            <User className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700 block">
            {t("auth.password")}
          </label>
          <div className="relative">
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
              placeholder="••••••••"
              className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all font-mono"
            />
            <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700 block">
            {t("auth.confirmPassword")}
          </label>
          <div className="relative">
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              dir="ltr"
              placeholder="••••••••"
              className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all font-mono"
            />
            <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || success}
          className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        >
          {loading ? t("invitations.activating") : "تفعيل الحساب وبدء العمل"}
        </button>
      </form>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
      <Suspense
        fallback={
          <div className="text-center p-8 bg-white border border-slate-200 rounded-xl">
            {t("common.loading")}
          </div>
        }
      >
        <AcceptInviteContent />
      </Suspense>
    </div>
  );
}
