"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  verifyPrescriptionToken,
  type VerifyPrescriptionResult,
  type PrescriptionVerificationPayload,
} from '@/lib/prescription/qr-service';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Calendar,
  Clock,
  Printer,
  User,
  Stethoscope,
  Phone,
  MapPin,
  Pill,
  FileText,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import Link from 'next/link';

export default function PrescriptionVerificationPage() {
  const params = useParams();
  const token = params?.token as string;

  const [isLoading, setIsLoading] = useState(true);
  const [result, setResult] = useState<VerifyPrescriptionResult | null>(null);

  useEffect(() => {
    if (token) {
      setIsLoading(true);
      const res = verifyPrescriptionToken(token);
      setResult(res);
      setIsLoading(false);
    }
  }, [token]);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir="rtl">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-600">جارٍ التحقق من صحة الروشتة الطبية...</p>
        </div>
      </div>
    );
  }

  if (!result || !result.success || !result.prescription) {
    const isRevoked = result?.errorCode === 'REVOKED';
    const isTampered = result?.errorCode === 'TAMPERED';

    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans" dir="rtl">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-6 text-center">
          <div
            className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${
              isRevoked
                ? 'bg-amber-100 text-amber-600'
                : isTampered
                ? 'bg-red-100 text-red-600'
                : 'bg-rose-100 text-rose-600'
            }`}
          >
            {isRevoked ? (
              <AlertTriangle className="w-8 h-8" />
            ) : isTampered ? (
              <ShieldAlert className="w-8 h-8" />
            ) : (
              <ShieldAlert className="w-8 h-8" />
            )}
          </div>

          <h1 className="text-xl font-bold text-slate-900 mb-2">
            {isRevoked
              ? 'روشتة ملغاة رسمياً'
              : isTampered
              ? 'تنبيه أمان: روشتة غير معتمدة'
              : 'الروشتة غير موجودة'}
          </h1>

          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            {result?.errorAr || 'تعذر التحقق من صحة هذه الروشتة في السجل الطبي.'}
          </p>

          <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-500 font-mono mb-6">
            رمز التحقق: {token || 'مفقود'}
          </div>

          <p className="text-xs text-slate-400">
            يرجى مراجعة العيادة أو الطبيب المعالج للتأكد من تفاصيل الخطة العلاجية.
          </p>
        </div>
      </div>
    );
  }

  const rx = result.prescription;

  return (
    <div
      className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 font-sans text-slate-900 print:bg-white print:p-0"
      dir="rtl"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <div className="max-w-2xl mx-auto">
        {/* Verification Status Header Banner (Web Only) */}
        <div className="bg-emerald-600 text-white rounded-2xl p-4 shadow-lg mb-4 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight">روشتة طبية موثقة ومعتمدة إلكترونياً</h2>
              <p className="text-xs text-emerald-100 mt-0.5">
                تم التحقق من مطابقة هذه الروشتة مباشرة مع سجل الطبيب في منصة Med
              </p>
            </div>
          </div>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-emerald-800 font-bold text-xs hover:bg-emerald-50 transition shadow-xs shrink-0"
          >
            <Printer className="w-4 h-4" />
            طباعة
          </button>
        </div>

        {/* Prescription Card View (A4/A5 Printable Area) */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden print:border-none print:shadow-none print:rounded-none">
          {/* 1. Official Letterhead */}
          <header className="p-6 border-b-2 border-slate-800 bg-slate-50/50">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  {rx.letterhead.doctorName}
                </h1>
                <p className="text-xs font-bold text-blue-700 mt-0.5">
                  {rx.letterhead.title} — {rx.letterhead.specialty}
                </p>
                <div className="flex items-center gap-3 text-[11px] text-slate-600 mt-2">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {rx.letterhead.phone}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {rx.letterhead.address}
                  </span>
                </div>
              </div>

              <div className="text-left shrink-0">
                <span className="inline-block px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold mb-1">
                  {rx.letterhead.clinicName}
                </span>
                <span className="block text-[10px] text-slate-400 font-mono">
                  معتمد برقم: #{rx.token.slice(0, 10).toUpperCase()}
                </span>
              </div>
            </div>
          </header>

          {/* 2. Patient Demographics & Encounter Info */}
          <section className="px-6 py-3.5 bg-slate-100/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4">
              <span className="font-bold text-slate-800 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-500" />
                المريض: <strong className="text-slate-900">{rx.patient.name}</strong>
              </span>
              {rx.patient.age && (
                <span className="text-slate-600">
                  العمر: <strong className="text-slate-800">{rx.patient.age}</strong>
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-slate-600">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                تاريخ الكشف: {new Date(rx.visitDate).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            </div>
          </section>

          {/* 3. Diagnosis (if available) */}
          {rx.diagnosis && (
            <div className="px-6 py-2.5 bg-blue-50/50 border-b border-blue-100 text-xs text-blue-900 flex items-center gap-2">
              <strong className="font-bold">التشخيص الطبي:</strong>
              <span>{rx.diagnosis}</span>
            </div>
          )}

          {/* 4. Medications (Rx items) */}
          <main className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <Pill className="w-4 h-4 text-blue-600" />
                العلاج الموصوف (الروشتة):
              </h3>
              <span className="text-[11px] text-slate-500">
                عدد الأصناف: {rx.items.length}
              </span>
            </div>

            <div className="space-y-4">
              {rx.items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 relative overflow-hidden"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-base font-bold text-blue-950 font-sans">
                        {item.medicationName}
                      </span>
                      {item.dose && (
                        <span className="text-xs px-2.5 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-slate-700">
                          {item.dose}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-600">
                      {item.frequency} {item.duration ? `— لمدة ${item.duration}` : ''}
                    </div>
                  </div>

                  {item.instructions && (
                    <p className="text-xs text-slate-700 mt-2 pr-7 font-medium leading-relaxed">
                      • {item.instructions}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Advice & Recommendations */}
            {rx.advice && rx.advice.trim() !== '' && (
              <div className="mt-6 p-4 rounded-xl border border-slate-200 bg-amber-50/40">
                <h4 className="text-xs font-bold text-amber-900 mb-1 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-700" />
                  إرشادات وتعليمات الطبيب:
                </h4>
                <p className="text-xs text-slate-800 leading-relaxed font-medium">
                  {rx.advice}
                </p>
              </div>
            )}
          </main>

          {/* 5. Follow-up & Integrity Footer */}
          <footer className="p-6 bg-slate-50 border-t-2 border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-blue-800 block">
                  موعد الاستشارة والمتابعة القادمة:
                </span>
                <span className="text-sm font-black text-slate-900 mt-0.5 block">
                  {rx.followUpDate
                    ? new Date(rx.followUpDate).toLocaleDateString('ar-EG', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : 'بعد أسبوع من تاريخه'}
                </span>
              </div>

              <div className="text-left font-mono text-[10px] text-slate-500">
                <span className="flex items-center gap-1 text-emerald-700 font-bold mb-0.5">
                  <Lock className="w-3 h-3 text-emerald-600 inline" />
                  بصمة التحقق الرقمي:
                </span>
                <span className="block">{rx.checksum}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 text-center text-[10px] text-slate-500">
              هذه الوثيقة صادرة ومعتمدة إلكترونياً من منصة Med • صالحة للصرف في جميع الصيدليات المعتمدة
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
