"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Plus,
  Settings,
  LogOut,
  ShieldCheck,
  Heart,
  Baby,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { PersonCard } from "@/components/family/PersonCard";
import { DemoNoticeBanner } from "@/components/family/DemoNoticeBanner";
import type { Person } from "@/types/family";
import {
  isDemoModeActive,
  getStoredPeople,
  saveStoredPeople,
  getFamilyName,
  restoreDemoData,
} from "@/lib/family/demo-service";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function FamilySpaceHome() {
  const router = useRouter();
  const [people, setPeople] = useState<Person[]>([]);
  const [familyName, setFamilyName] = useState("فضاء العائلة");
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshState = async () => {
    try {
      // 1. Try authenticated Supabase Postgres bootstrap first
      try {
        const res = await fetch("/api/family/bootstrap");
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            setIsAuthenticated(true);
            setFamilyId(data.familyId);
            localStorage.setItem("med_family_id", data.familyId);
            if (data.familyName) {
              setFamilyName(data.familyName);
              localStorage.setItem("med_family_name", data.familyName);
            }
            if (Array.isArray(data.people) && data.people.length > 0) {
              setPeople(data.people);
              saveStoredPeople(data.people);
              localStorage.setItem("med_demo_cleared", "true");
              setIsDemo(false);
              return;
            }
          }
        }
      } catch {
        // Fallback to local/demo state
      }

      const activePeople = getStoredPeople();
      setPeople(activePeople);
      setFamilyName(getFamilyName());
      setIsDemo(isDemoModeActive());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshState();
  }, []);

  const handleDemoCleared = () => {
    refreshState();
  };

  const handleRestoreDemo = () => {
    restoreDemoData();
    refreshState();
  };

  const handleArchive = async (personId: string) => {
    if (!confirm("هل أنت متأكد من أرشفة هذا الفرد؟ يمكنك استعادته لاحقاً من الإعدادات.")) {
      return;
    }

    try {
      if (isAuthenticated) {
        await fetch(`/api/family/people/${personId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "archive", family_id: familyId }),
        });
      }

      const stored = localStorage.getItem("med_family_people");
      const currentPeople = stored ? JSON.parse(stored) : people;
      const updated = currentPeople.map((p: Person) =>
        p.id === personId ? { ...p, archived_at: new Date().toISOString() } : p
      );
      saveStoredPeople(updated);
      setPeople(updated.filter((p: Person) => !p.archived_at));
    } catch {
      alert("حدث خطأ أثناء الأرشفة");
    }
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.auth.signOut();
      } catch {
        // Continue clearing client state
      }
    }
    document.cookie = "med_auth_session=; path=/; max-age=0";
    document.cookie = "med_user_role=; path=/; max-age=0";
    document.cookie = "med_user_email=; path=/; max-age=0";
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between" dir="rtl">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-20 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-black text-xl shadow-sm">
            M
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base md:text-lg">{familyName}</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                فضاء العائلة
              </span>
            </div>
            <p className="text-xs text-slate-500">سجل صحي عائلي مشفر وخاص</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/family/settings"
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            title="إعدادات الخصوصية وتصدير البيانات"
          >
            <Settings className="w-5 h-5" />
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors"
            title="تسجيل الخروج"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl w-full mx-auto p-4 md:p-8 flex-1">
        
        {/* Demo Notice Banner (Shown only when in demo mode) */}
        {isDemo && <DemoNoticeBanner onCleared={handleDemoCleared} />}

        {/* Banner with Add Action */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 bg-gradient-to-l from-teal-500/10 via-teal-500/5 to-transparent p-5 rounded-3xl border border-teal-500/20">
          <div>
            <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-bold text-sm mb-1">
              <Users className="w-4 h-4" />
              <span>أفراد الأسرة المسجلين</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              تابع الحساسية، التطعيمات، القياسات الحيوية، وفحص الأعراض وتوجيه التخصصات لكل فرد
            </p>
          </div>

          <Link
            href="/family/person/new"
            className="py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-600/20 flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة فرد جديد</span>
          </Link>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && people.length === 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 md:p-14 text-center max-w-lg mx-auto border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="w-20 h-20 rounded-3xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto shadow-inner">
              <Users className="w-10 h-10" />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-lg md:text-xl font-extrabold text-slate-900 dark:text-slate-100">
                سجل عائلتك الصحي نظيف وجاهز للبدء
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
                تم مسح البيانات التجريبية بنجاح. ابدأ الآن بتسجيل أفراد عائلتك الحقيقيين لحفظ التاريخ المرضي، الروشتات، ومتابعة تطعيمات وقياسات الأسرة في مكان آمن وخاص.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/family/person/new"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-3 px-6 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-lg shadow-teal-600/20 transition-all"
              >
                <Plus className="w-5 h-5" />
                <span>إضافة أول فرد في عائلتك الآن</span>
              </Link>

              <button
                type="button"
                onClick={handleRestoreDemo}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-xs transition-colors"
                title="استعادة البيانات الاسترشادية للتجربة"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>استعراض بيانات تجريبية (Demo)</span>
              </button>
            </div>
          </div>
        )}

        {/* People Grid */}
        {!loading && people.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {people.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                onArchive={handleArchive}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-400 dark:text-slate-600 border-t border-slate-200 dark:border-slate-800">
        تطبيق Med العائلي · أداة لحفظ السجلات والمتابعة الشخصية وليست أداة تشخيص طبي
      </footer>
    </div>
  );
}
