"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, CheckCircle2, AlertCircle, UserCheck } from "lucide-react";
import type { FamilyInvitation } from "@/types/family";
import {
  acceptStoredInvitation,
  findStoredInvitationByToken,
  isInvitationActive,
} from "@/lib/family/invitations-service";

export default function AcceptFamilyInvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params?.token || "";

  const [invitation, setInvitation] = useState<FamilyInvitation | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    try {
      const found = findStoredInvitationByToken(token);
      setInvitation(found);
      const savedEmail = localStorage.getItem("med_user_email");
      if (savedEmail) {
        setEmailInput(savedEmail);
      } else if (found?.invited_email) {
        setEmailInput(found.invited_email);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      // Try local invitation acceptance first (for client/demo parity)
      const localResult = acceptStoredInvitation(token, emailInput);
      if (localResult.ok) {
        setAccepted(true);
        setTimeout(() => {
          router.push("/family");
        }, 1200);
        return;
      }

      // Fallback to Supabase-backed API if invitation lives in DB
      const res = await fetch("/api/family/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      if (res.ok) {
        setAccepted(true);
        setTimeout(() => {
          router.push("/family");
        }, 1200);
        return;
      }

      const body = await res.json().catch(() => ({}));
      setError(localResult.error || body?.error || "تعذر قبول الدعوة");
    } catch {
      setError("حدث خطأ غير متوقع أثناء قبول الدعوة");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500" dir="rtl">
        جاري التحقق من رابط الدعوة...
      </div>
    );
  }

  const isActive = invitation ? isInvitationActive(invitation) : true;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center px-4 py-12" dir="rtl">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-7 border border-slate-200 dark:border-slate-800 shadow-lg space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold">دعوة للانضمام إلى فضاء العائلة</h1>
            <p className="text-xs text-slate-500">منصة بصحة — سجل صحي عائلي خاص</p>
          </div>
        </div>

        {accepted ? (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>تم قبول الدعوة بنجاح! جاري تحويلك إلى فضاء العائلة...</span>
          </div>
        ) : !isActive ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>عذراً، رابط الدعوة غير صالح أو تم إلغاؤه أو انتهت صلاحيته.</span>
            </div>
            <Link
              href="/family"
              className="block w-full text-center py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              العودة إلى فضاء العائلة
            </Link>
          </div>
        ) : (
          <form onSubmit={handleAccept} className="space-y-4">
            {invitation && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                <p>
                  <span className="text-slate-500">الصفة:</span>{" "}
                  <span className="font-bold">{invitation.invited_label || "عضو مشارك"}</span>
                </p>
                <p>
                  <span className="text-slate-500">الصلاحية الممنوحة:</span>{" "}
                  <span className="font-bold text-teal-700 dark:text-teal-300">
                    {invitation.role === "manager"
                      ? "مدير مشارك (متابعة وتعديل حالات الأولاد)"
                      : "مشاهد فقط (عرض السجلات)"}
                  </span>
                </p>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                تأكيد البريد الإلكتروني المدعو
              </label>
              <input
                type="email"
                required
                dir="ltr"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="wife@example.com"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-600/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>{submitting ? "جاري الانضمام..." : "قبول الدعوة والدخول لفضاء العائلة"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
