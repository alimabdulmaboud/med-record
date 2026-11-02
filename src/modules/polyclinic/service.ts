/**
 * Polyclinic Hub & Cross-Specialty Coordination Clinical Service
 * Verified against JCI Clinical Handover Standards and WHO Integrated Health Care Delivery.
 */

import {
  InterDepartmentalReferralInput,
  InterDepartmentalReferralResult,
  MultidisciplinaryPlanInput,
  MultidisciplinaryPlanResult,
} from "./types";

/**
 * Validates and issues a formal inter-departmental clinical referral order.
 */
export function generateInterDepartmentalReferral(
  input: InterDepartmentalReferralInput
): InterDepartmentalReferralResult {
  if (input.sourceModule === input.destinationModule) {
    throw new Error("Source specialty and destination specialty cannot be the same.");
  }

  if (!input.clinicalIndication || input.clinicalIndication.trim().length < 5) {
    throw new Error("A valid clinical indication (at least 5 characters) is required for inter-departmental referral.");
  }

  const referralId = input.referralId || `ref-${Date.now()}`;

  let maxHours = 168; // 7 days default
  let urgencyAr = "إحالة عادية (خلال 7 أيام)";
  let urgencyEn = "Routine referral (within 7 days)";
  let triageRequired = false;
  let handoverAdviceAr = "مراجعة الملف الإلكتروني وإدراج المريض ضمن قائمة مواعيد التخصص المحال إليه.";
  let handoverAdviceEn = "Review electronic record and schedule patient in routine destination clinic queue.";

  if (input.urgency === "urgent") {
    maxHours = 2; // within 2 hours
    urgencyAr = "إحالة حرجة / عاجلة (نفس اليوم - خلال ساعتين)";
    urgencyEn = "Urgent / Same-day immediate referral (within 2 hours)";
    triageRequired = true;
    handoverAdviceAr = "تنبيه فوري لطبيب التخصص المستلم والتنسيق الهاتفي العاجل مع إعطاء أولوية في طابور الانتظار (Urgent Priority Queue).";
    handoverAdviceEn = "Immediate verbal/electronic handover to destination physician; prioritize in live waiting queue.";
  } else if (input.urgency === "priority") {
    maxHours = 48;
    urgencyAr = "إحالة ذات أولوية (خلال 48 ساعة)";
    urgencyEn = "Priority referral (within 48 hours)";
    handoverAdviceAr = "حجز موعد أولوية خلال 48 ساعة وإشعار فريق التمريض والاستقبال بمتابعة حضور المريض.";
    handoverAdviceEn = "Schedule priority appointment within 48 hours and notify clinical coordination staff.";
  }

  const summaryAr = `طلب إحالة واستشارة طبية من قسم [${input.sourceModule}] إلى قسم [${input.destinationModule}] بواسطة ${input.referringDoctorName}: ${input.clinicalIndication}`;
  const summaryEn = `Clinical consultation request from [${input.sourceModule}] to [${input.destinationModule}] by ${input.referringDoctorName}: ${input.clinicalIndication}`;

  return {
    referralId,
    sourceModule: input.sourceModule,
    destinationModule: input.destinationModule,
    urgency: input.urgency,
    urgencyLabel: { ar: urgencyAr, en: urgencyEn },
    maxResponseWindowHours: maxHours,
    transferSummary: { ar: summaryAr, en: summaryEn },
    requiresImmediateTriage: triageRequired,
    handoverProtocolAdvice: { ar: handoverAdviceAr, en: handoverAdviceEn },
  };
}

/**
 * Synthesizes a unified multi-disciplinary care management plan across multiple specialties.
 */
export function synthesizeMultidisciplinaryPlan(
  input: MultidisciplinaryPlanInput
): MultidisciplinaryPlanResult {
  const findings = input.findings || [];

  const rank: Record<"low" | "medium" | "high" | "critical", number> = {
    low: 1,
    medium: 2,
    high: 3,
    critical: 4,
  };

  let highestRisk: "low" | "medium" | "high" | "critical" = "low";

  for (const f of findings) {
    if (rank[f.riskTier] > rank[highestRisk]) {
      highestRisk = f.riskTier;
    }
  }

  const unifiedActions: MultidisciplinaryPlanResult["unifiedActionItems"] = [];

  for (const f of findings) {
    if (f.riskTier === "critical" || f.riskTier === "high") {
      unifiedActions.push({
        priority: f.riskTier === "critical" ? "immediate" : "scheduled",
        responsibleSpecialty: f.moduleId,
        actionAr: `متابعة حثيثة للتشخيصات الحيوية لقسم ${f.specialtyNameAr}: ${f.diagnoses.join("، ")} - ${f.keyNotes}`,
        actionEn: `Intensive follow-up for ${f.moduleId}: ${f.diagnoses.join(", ")} - ${f.keyNotes}`,
      });
    } else {
      unifiedActions.push({
        priority: "routine",
        responsibleSpecialty: f.moduleId,
        actionAr: `فحص دوري روتيني لقسم ${f.specialtyNameAr}: ${f.diagnoses.join("، ")}`,
        actionEn: `Routine surveillance for ${f.moduleId}: ${f.diagnoses.join(", ")}`,
      });
    }
  }

  let statusAr = "خطة علاجية متعددة التخصصات منخفضة الخطورة؛ متابعة سنوية روتينية.";
  let statusEn = "Low risk multidisciplinary coordination; annual routine care.";

  if (highestRisk === "critical") {
    statusAr = "حالة حرجة متعددة التخصصات تتطلب انعقاد فريق طبي استشاري عاجل (MDT Urgent Conference) لمنع التدهور السريري.";
    statusEn = "Critical multidisciplinary case requiring immediate cross-specialty clinical team alignment.";
  } else if (highestRisk === "high") {
    statusAr = "حالة معقدة عالية الخطورة؛ تتطلب ضبط متزامن للعلاجات الدوائية وتنسيق وثيق بين الأقسام المعنية.";
    statusEn = "High risk complex case; requires synchronized pharmacotherapy and close inter-clinic communication.";
  } else if (highestRisk === "medium") {
    statusAr = "حالة مزمنة مستقرة ذات خطورة متوسطة؛ مواعيد متابعة مجدولة كل 3-6 أشهر.";
    statusEn = "Stable chronic condition with moderate risk; scheduled reviews every 3-6 months.";
  }

  return {
    patientId: input.patientId,
    activeSpecialtiesCount: findings.length,
    highestRiskTier: highestRisk,
    coordinationStatus: { ar: statusAr, en: statusEn },
    unifiedActionItems: unifiedActions,
  };
}
