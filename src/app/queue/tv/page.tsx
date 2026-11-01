"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  extractTvQueueState,
  maskPatientNameForTv,
  shouldTriggerChime,
  playHospitalChime,
  type TvPrivacyMode,
} from './tv-helpers';
import type { QueueClinicSettings, QueueEntry } from '@/lib/queue/types';
import {
  Clock,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Radio,
  Users,
  Stethoscope,
  ShieldCheck,
  Sparkles,
  Flame,
  CheckCircle2,
  Bell,
  Eye,
  Settings2,
} from 'lucide-react';

export default function WaitingRoomTvPage() {
  // Clinic Settings
  const [settings] = useState<QueueClinicSettings>({
    arrive_before_minutes: 15,
    skip_alert_minutes: 60,
    urgent_enabled: true,
    urgent_fee_multiplier: 3,
    end_of_day_time: '22:00',
  });

  // Available clinic doctors
  const doctors = useMemo(
    () => [
      { id: 'doc-1', name: 'د. تامر الشناوي', room: 'عيادة أطفال 1' },
      { id: 'doc-2', name: 'د. سارة محمود', room: 'عيادة تغذية 2' },
    ],
    []
  );

  // Live Queue Entries
  const [queueEntries, setQueueEntries] = useState<QueueEntry[]>([
    {
      id: 'q-101',
      clinicId: 'clinic-1',
      patientId: 'pat-1',
      patientName: 'عمر أحمد خليل',
      doctorId: 'doc-1',
      appointmentId: 'apt-1',
      scheduledTime: '2026-11-01T10:00:00Z',
      arrivalTime: '2026-11-01T09:45:00Z',
      calledTime: '2026-11-01T10:15:00Z',
      consultationStartTime: '2026-11-01T10:15:00Z',
      completedTime: null,
      leftTime: null,
      state: 'in_consultation',
      priority: 'normal',
      orderIndex: 0,
      autoClosed: false,
      urgentMultiplier: 1,
      createdAt: '2026-11-01T09:45:00Z',
      updatedAt: '2026-11-01T10:15:00Z',
    },
    {
      id: 'q-102',
      clinicId: 'clinic-1',
      patientId: 'pat-2',
      patientName: 'ياسين كريم شريف',
      doctorId: 'doc-1',
      appointmentId: null,
      scheduledTime: null,
      arrivalTime: '2026-11-01T10:05:00Z',
      calledTime: null,
      consultationStartTime: null,
      completedTime: null,
      leftTime: null,
      state: 'waiting',
      priority: 'normal',
      orderIndex: 1,
      autoClosed: false,
      urgentMultiplier: 1,
      createdAt: '2026-11-01T10:05:00Z',
      updatedAt: '2026-11-01T10:05:00Z',
    },
    {
      id: 'q-103',
      clinicId: 'clinic-1',
      patientId: 'pat-3',
      patientName: 'نور أحمد خليل',
      doctorId: 'doc-1',
      appointmentId: 'apt-2',
      scheduledTime: '2026-11-01T10:30:00Z',
      arrivalTime: '2026-11-01T10:10:00Z',
      calledTime: null,
      consultationStartTime: null,
      completedTime: null,
      leftTime: null,
      state: 'waiting',
      priority: 'urgent',
      orderIndex: 2,
      autoClosed: false,
      urgentMultiplier: 3,
      createdAt: '2026-11-01T10:10:00Z',
      updatedAt: '2026-11-01T10:10:00Z',
    },
    {
      id: 'q-104',
      clinicId: 'clinic-1',
      patientId: 'pat-4',
      patientName: 'سيف محمود عبد الرحمن',
      doctorId: 'doc-2',
      appointmentId: 'apt-3',
      scheduledTime: '2026-11-01T10:45:00Z',
      arrivalTime: '2026-11-01T10:20:00Z',
      calledTime: null,
      consultationStartTime: null,
      completedTime: null,
      leftTime: null,
      state: 'waiting',
      priority: 'normal',
      orderIndex: 3,
      autoClosed: false,
      urgentMultiplier: 1,
      createdAt: '2026-11-01T10:20:00Z',
      updatedAt: '2026-11-01T10:20:00Z',
    },
  ]);

  // TV Configuration State
  const [doctorFilter, setDoctorFilter] = useState<string>('all');
  const [privacyMode, setPrivacyMode] = useState<TvPrivacyMode>('first_name');
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDateAr, setCurrentDateAr] = useState<string>('');
  const [lastChimedId, setLastChimedId] = useState<string | null>(null);
  const [flashAlert, setFlashAlert] = useState<string | null>(null);

  // Live Cairo Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
      setCurrentDateAr(
        now.toLocaleDateString('ar-EG', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // BroadcastChannel Realtime Synchronization
  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;

    const channel = new BroadcastChannel('med_live_queue_sync');

    channel.onmessage = (event) => {
      if (event.data?.type === 'QUEUE_UPDATE' && Array.isArray(event.data.entries)) {
        setQueueEntries(event.data.entries);
      }
    };

    return () => {
      channel.close();
    };
  }, []);

  // Compute Active & Waiting
  const tvState = useMemo(() => {
    return extractTvQueueState(queueEntries, settings, doctorFilter);
  }, [queueEntries, settings, doctorFilter]);

  // Audio Chime on New Patient Called
  useEffect(() => {
    const primaryActive = tvState.activeConsultations[0]?.id || null;

    if (shouldTriggerChime(lastChimedId, primaryActive)) {
      setLastChimedId(primaryActive);

      if (isAudioEnabled && primaryActive) {
        playHospitalChime();

        const activeEntry = tvState.activeConsultations[0];
        const ticketNum = activeEntry.id.replace(/\D/g, '') || '1';
        setFlashAlert(`نداء للمريض تذكرة #${ticketNum}`);
        setTimeout(() => setFlashAlert(null), 5000);
      }
    }
  }, [tvState.activeConsultations, lastChimedId, isAudioEnabled]);

  // Fullscreen Handlers
  const toggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;

    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((e) => {
        console.error('Fullscreen request error:', e);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch((e) => {
        console.error('Exit fullscreen error:', e);
      });
    }
  }, []);

  const handleTestChime = () => {
    playHospitalChime();
    setFlashAlert('اختبار صوت النداء التنبيهي');
    setTimeout(() => setFlashAlert(null), 3000);
  };

  return (
    <div
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white"
      dir="rtl"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      {/* 1. TOP HEADER (Clinic Identity, Live Clock & TV Controls) */}
      <header className="px-6 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-4">
        {/* Clinic Identity & Realtime Indicator */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white tracking-tight">
                عيادات الأمل التخصصية
              </h1>
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                شاشة الانتظار المباشرة
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              منظومة إدارة وحجز المرضى — Med Clinic TV Kiosk
            </p>
          </div>
        </div>

        {/* Center Flash Notification Banner */}
        {flashAlert && (
          <div className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-black shadow-lg shadow-blue-600/30 animate-bounce">
            <Bell className="w-4 h-4" />
            <span>{flashAlert}</span>
          </div>
        )}

        {/* Live Cairo Clock & Controls */}
        <div className="flex items-center gap-4">
          <div className="text-left bg-slate-800/80 px-4 py-2 rounded-xl border border-slate-700/60 shadow-inner">
            <div className="text-lg font-black text-white font-mono tracking-wider">
              {currentTime || '--:--:--'}
            </div>
            <div className="text-[11px] text-slate-400 font-semibold">
              {currentDateAr || 'القاهرة'}
            </div>
          </div>

          {/* Quick TV Control Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAudioEnabled(!isAudioEnabled)}
              title={isAudioEnabled ? 'كتم صوت التنبيه' : 'تفعيل صوت التنبيه'}
              className={`p-2.5 rounded-xl border transition ${
                isAudioEnabled
                  ? 'bg-blue-600/20 border-blue-500/40 text-blue-400 hover:bg-blue-600/30'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {isAudioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>

            <button
              onClick={handleTestChime}
              title="تجربة صوت النداء"
              className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 transition"
            >
              <Bell className="w-5 h-5" />
            </button>

            <button
              onClick={toggleFullscreen}
              title="ملء الشاشة"
              className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 transition"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* 2. SUB-HEADER TOOLBAR (Filter by Doctor & Privacy Setting) */}
      <div className="px-6 py-2.5 bg-slate-900/60 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Doctor Tabs Filter */}
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-bold ml-1 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            عرض العيادة:
          </span>
          <button
            onClick={() => setDoctorFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${
              doctorFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            جميع العيادات
          </button>
          {doctors.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setDoctorFilter(doc.id)}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                doctorFilter === doc.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {doc.name} ({doc.room})
            </button>
          ))}
        </div>

        {/* Privacy Selector */}
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-bold flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            خصوصية الأسماء:
          </span>
          <select
            value={privacyMode}
            onChange={(e) => setPrivacyMode(e.target.value as TvPrivacyMode)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200 text-xs font-bold focus:outline-hidden focus:border-blue-500"
          >
            <option value="first_name">الاسم الأول فقط (موصى به)</option>
            <option value="initials">الاسم مع الحرف الأول</option>
            <option value="ticket_only">رقم التذكرة فقط</option>
            <option value="full">الاسم بالكامل</option>
          </select>
        </div>
      </div>

      {/* 3. MAIN TV SPLIT SCREEN (Active Consultation vs Upcoming Waiting) */}
      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden">
        {/* RIGHT COLUMN (6 Cols on 1080p): CURRENT CONSULTATION (الكشف الحالي) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              الكشف الجاري الآن في العيادة
            </h2>
            <span className="text-xs text-slate-400 font-bold">
              غرف الكشف النشطة: {tvState.activeConsultations.length}
            </span>
          </div>

          {tvState.activeConsultations.length > 0 ? (
            <div className="space-y-4 flex-1 flex flex-col justify-center">
              {tvState.activeConsultations.map((active) => {
                const doc = doctors.find((d) => d.id === active.doctorId);
                const ticketNum = active.id.replace(/\D/g, '') || '1';
                const displayName = maskPatientNameForTv(active.patientName, privacyMode, ticketNum);

                return (
                  <div
                    key={active.id}
                    className="p-8 rounded-3xl bg-gradient-to-br from-blue-950/80 via-slate-900 to-indigo-950/80 border-2 border-blue-500 shadow-2xl shadow-blue-500/20 relative overflow-hidden"
                  >
                    {/* Top Room Banner */}
                    <div className="flex items-center justify-between mb-6">
                      <span className="px-4 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-300 text-sm font-black">
                        {doc ? doc.room : 'غرفة الكشف 1'}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1 font-semibold">
                        <Clock className="w-3.5 h-3.5 text-blue-400" />
                        داخل الكشف الآن
                      </span>
                    </div>

                    {/* Massive Ticket Number Callout */}
                    <div className="text-center my-6">
                      <div className="text-xs uppercase font-black text-blue-400 tracking-widest mb-1">
                        رقم التذكرة
                      </div>
                      <div className="text-7xl sm:text-8xl font-black text-white font-mono tracking-tighter drop-shadow-md">
                        #{ticketNum}
                      </div>
                      <div className="text-3xl sm:text-4xl font-black text-amber-300 mt-4 tracking-tight">
                        {displayName}
                      </div>
                    </div>

                    {/* Doctor Info Footer */}
                    <div className="pt-6 border-t border-slate-800 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-300 font-black">
                          د
                        </div>
                        <div>
                          <div className="font-bold text-slate-200">
                            {doc?.name || 'الطبيب المعالج'}
                          </div>
                          <div className="text-xs text-slate-400">
                            {active.priority === 'urgent'
                              ? 'حالة عاجلة مدفوعة'
                              : 'كشف استشاري'}
                          </div>
                        </div>
                      </div>

                      <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        جاري الفحص
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 rounded-3xl bg-slate-900/50 border border-slate-800 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center text-slate-400 mb-4">
                <Stethoscope className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-200 mb-2">
                غرفة الكشف بانتظار استدعاء المريض القادم
              </h3>
              <p className="text-sm text-slate-400 max-w-sm">
                سيظهر رقم التذكرة واسم المريض هنا بصورة مكبرة فور الضغط على استدعاء الكشف.
              </p>
            </div>
          )}
        </div>

        {/* LEFT COLUMN (6 Cols on 1080p): UPCOMING WAITING QUEUE (قائمة الانتظار التالية) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-400" />
              قائمة الانتظار القادمة (بالترتيب)
            </h2>
            <span className="text-xs text-slate-400 font-bold">
              في صالة الانتظار: {tvState.upcomingWaiting.length} مريض
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto pr-1">
            {tvState.upcomingWaiting.length > 0 ? (
              tvState.upcomingWaiting.map((item, idx) => {
                const doc = doctors.find((d) => d.id === item.doctorId);
                const ticketNum = item.id.replace(/\D/g, '') || String(idx + 2);
                const displayName = maskPatientNameForTv(item.patientName, privacyMode, ticketNum);
                const isUrgent = item.priority === 'urgent' || item.priority === 'critical';

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition flex items-center justify-between gap-4 ${
                      idx === 0
                        ? 'bg-slate-900 border-amber-500/50 shadow-md shadow-amber-500/10'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {/* Rank & Ticket # */}
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center font-mono font-black shrink-0 ${
                          idx === 0
                            ? 'bg-amber-400 text-slate-950 text-base shadow-sm'
                            : 'bg-slate-800 text-slate-200 text-sm'
                        }`}
                      >
                        <span className="text-[9px] uppercase font-bold leading-none">
                          {idx === 0 ? 'التالي' : `#${idx + 1}`}
                        </span>
                        <span>#{ticketNum}</span>
                      </div>

                      <div>
                        <div className="text-base font-black text-white">
                          {displayName}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {doc?.name || 'العيادة التخصصية'}
                        </div>
                      </div>
                    </div>

                    {/* Status & Priority Badge */}
                    <div className="flex items-center gap-2 shrink-0">
                      {isUrgent && (
                        <span className="px-2.5 py-1 rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-black flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5" />
                          أولوية عاجلة
                        </span>
                      )}

                      {item.appointmentId && (
                        <span className="px-2.5 py-1 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-400 text-xs font-bold">
                          حجز مسبق
                        </span>
                      )}

                      <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold">
                        في الانتظار
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="h-64 flex flex-col items-center justify-center p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-2" />
                <h4 className="text-base font-bold text-slate-300 mb-1">
                  لا يوجد مرضى حالياً في قائمة الانتظار
                </h4>
                <p className="text-xs text-slate-500">
                  تم الانتهاء من فحص جميع الحالات المسجلة اليوم.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* 4. BOTTOM ADVICE & INSTRUCTIONS TICKER */}
      <footer className="px-6 py-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            نتمنى لكم وافر الصحة والشفاء العاجل • يرجى الانتباه لشاشة العرض وسماع نداء رقم التذكرة • شكراً لحسن تعاونكم
          </span>
        </div>

        <div className="hidden sm:block text-slate-500 font-mono text-[11px]">
          Med Waiting Lounge System v1.1
        </div>
      </footer>
    </div>
  );
}
