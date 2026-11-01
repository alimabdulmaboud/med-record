/**
 * Psychiatry Clinical Service
 *
 * Verified Medical References:
 * 1. PHQ-9: Kroenke K, Spitzer RL, Williams JB. The PHQ-9: validity of a brief depression severity measure.
 *    J Gen Intern Med 2001; 16(9):606-613.
 * 2. GAD-7: Spitzer RL, Kroenke K, Williams JB, Löwe B. A brief measure for assessing generalized anxiety disorder.
 *    Arch Intern Med 2006; 166(10):1092-1097.
 * 3. Mental Status Examination (MSE): APA Practice Guidelines for Psychiatric Evaluation of Adults.
 */

import type {
  Phq9Input,
  Phq9Result,
  Gad7Input,
  Gad7Result,
  MentalStatusExamInput,
  MentalStatusExamResult,
} from "./types";

/**
 * Calculates PHQ-9 depression score and evaluates suicide safety triggers.
 */
export function calculatePHQ9(input: Phq9Input): Phq9Result {
  const totalScore = input.answers.reduce((acc, curr) => acc + (curr || 0), 0);

  // Question 9 (item index 8) is the suicidal ideation inquiry
  const item9Score = input.answers[8] || 0;
  const suicideRiskAlert = item9Score > 0;

  let severity: Phq9Result["severity"] = "minimal";
  let severityLabel = {
    ar: `أعراض اكتئاب طفيفة أو معدومة (PHQ-9 = ${totalScore})`,
    en: `Minimal or no depression (PHQ-9 = ${totalScore})`,
  };

  let baseRecommendationAr = "لا يتطلب تدخلاً دوائياً. دعم نفسي وتثقيف صحي.";
  let baseRecommendationEn = "Supportive counseling and psychoeducation.";

  if (totalScore >= 20) {
    severity = "severe";
    severityLabel = {
      ar: `اكتئاب شديد (PHQ-9 = ${totalScore} >= 20)`,
      en: `Severe depression (PHQ-9 = ${totalScore} >= 20)`,
    };
    baseRecommendationAr =
      "اكتئاب شديد يستدعي تدخلاً دوائياً مكثفاً ومتابعة نفسية متخصصة فورية.";
    baseRecommendationEn =
      "Severe depression: immediate intensive pharmacotherapy and specialized psychiatric management indicated.";
  } else if (totalScore >= 15) {
    severity = "moderately_severe";
    severityLabel = {
      ar: `اكتئاب فوق متوسط إلى شديد (PHQ-9 = ${totalScore})`,
      en: `Moderately severe depression (PHQ-9 = ${totalScore})`,
    };
    baseRecommendationAr =
      "يوصى ببدء مضادات الاكتئاب والعلاج النفسي السلوكي (CBT) مع تقييم أسبوعي.";
    baseRecommendationEn =
      "Pharmacotherapy and/or psychotherapy (CBT) recommended with frequent follow-up.";
  } else if (totalScore >= 10) {
    severity = "moderate";
    severityLabel = {
      ar: `اكتئاب متوسط (PHQ-9 = ${totalScore})`,
      en: `Moderate depression (PHQ-9 = ${totalScore})`,
    };
    baseRecommendationAr =
      "خطة علاجية مقترحة: جلسات علاج نفسي معرفي سلوكي (CBT) مع النظر في العلاج الدوائي.";
    baseRecommendationEn =
      "Psychological therapy (CBT) or pharmacotherapy consultation indicated.";
  } else if (totalScore >= 5) {
    severity = "mild";
    severityLabel = {
      ar: `اكتئاب خفيف (PHQ-9 = ${totalScore})`,
      en: `Mild depression (PHQ-9 = ${totalScore})`,
    };
    baseRecommendationAr =
      "مراقبة نشطة وتعديل نمط الحياة، وإعادة التقييم خلال 2 - 4 أسابيع.";
    baseRecommendationEn =
      "Watchful waiting, lifestyle adjustments, and reassessment in 2 - 4 weeks.";
  }

  let finalRecommendationAr = baseRecommendationAr;
  let finalRecommendationEn = baseRecommendationEn;

  if (suicideRiskAlert) {
    const alertPrefixAr =
      "⚠️ تنبيه أمان عاجل: إيجابية السؤال التاسع (أفكار إيذاء النفس أو الانتحار). يتطلب تقييماً فورياً لمخاطر الانتحار، وضع خطة سلامة لمنع إيذاء النفس (Safety Plan)، والتأكد من دعم الأسرة أو التحويل للطوارئ النفسية عند الخطورة العالية. ";
    const alertPrefixEn =
      "⚠️ Urgent Safety Alert: Positive response on Item 9 (thoughts of self-harm or suicide). Immediate risk assessment and safety planning required. ";
    finalRecommendationAr = alertPrefixAr + finalRecommendationAr;
    finalRecommendationEn = alertPrefixEn + finalRecommendationEn;
  }

  return {
    totalScore,
    severity,
    severityLabel,
    suicideRiskAlert,
    clinicalRecommendation: {
      ar: finalRecommendationAr,
      en: finalRecommendationEn,
    },
  };
}

/**
 * Calculates GAD-7 anxiety severity score.
 */
export function calculateGAD7(input: Gad7Input): Gad7Result {
  const totalScore = input.answers.reduce((acc, curr) => acc + (curr || 0), 0);

  let severity: Gad7Result["severity"] = "minimal";
  let severityLabel = {
    ar: `أعراض قلق طفيفة أو معدومة (GAD-7 = ${totalScore})`,
    en: `Minimal anxiety (GAD-7 = ${totalScore})`,
  };
  let clinicalRecommendation = {
    ar: "لا يتطلب تدخلاً علاجياً نوعياً. تشجيع ممارسات الاسترخاء.",
    en: "No formal treatment indicated; encourage relaxation techniques.",
  };

  if (totalScore >= 15) {
    severity = "severe";
    severityLabel = {
      ar: `قلق شديد (GAD-7 = ${totalScore} >= 15)`,
      en: `Severe anxiety (GAD-7 = ${totalScore} >= 15)`,
    };
    clinicalRecommendation = {
      ar: "قلق عام شديد يستلزم تقييماً طبياً نفسياً شاملاً، والعلاج المعرفي السلوكي أو مضادات القلق الدوائية.",
      en: "Severe anxiety requiring active psychiatric intervention with CBT or pharmacotherapy.",
    };
  } else if (totalScore >= 10) {
    severity = "moderate";
    severityLabel = {
      ar: `قلق متوسط (GAD-7 = ${totalScore})`,
      en: `Moderate anxiety (GAD-7 = ${totalScore})`,
    };
    clinicalRecommendation = {
      ar: "يوصى بتقديم تقنيات إدارة التوتر والعلاج السلوكي المعرفي.",
      en: "Stress reduction techniques and CBT counseling recommended.",
    };
  } else if (totalScore >= 5) {
    severity = "mild";
    severityLabel = {
      ar: `قلق خفيف (GAD-7 = ${totalScore})`,
      en: `Mild anxiety (GAD-7 = ${totalScore})`,
    };
    clinicalRecommendation = {
      ar: "متابعة دورية وتثقيف نفسي حول مهارات التأقلم وتخفيف الضغوط.",
      en: "Psychoeducation and coping skills reinforcement.",
    };
  }

  return {
    totalScore,
    severity,
    severityLabel,
    clinicalRecommendation,
  };
}

/**
 * Evaluates Mental Status Examination (MSE) findings.
 */
export function evaluateMentalStatusExam(
  input: MentalStatusExamInput
): MentalStatusExamResult {
  const hasPsychoticFeatures =
    input.thoughtContent === "delusions" ||
    input.perception === "auditory_hallucinations" ||
    input.perception === "visual_hallucinations";

  const hasAcuteAgitation =
    input.behavior === "agitated" ||
    input.behavior === "hostile" ||
    input.speech === "pressured";

  const hasImpairedInsightOrJudgment =
    input.insightAndJudgment === "poor_impaired" ||
    input.cognition === "grossly_impaired";

  const summaryHighlights: MentalStatusExamResult["summaryHighlights"] = [];

  if (hasPsychoticFeatures) {
    summaryHighlights.push({
      severity: "alert",
      ar: "رصد أعراض ذهانية نشطة (أوهام أو هلاوس حسية تستدعي المعالجة بمضادات الذهان وتأمين المريض)",
      en: "Active psychotic features detected (delusions or hallucinations present).",
    });
  }

  if (hasAcuteAgitation) {
    summaryHighlights.push({
      severity: "alert",
      ar: "رصد حالة هياج حاد أو عدائية تستوجب خفض المثيرات والتدخل السلوكي أو الدوائي المهدئ",
      en: "Acute agitation or hostile behavior requiring de-escalation.",
    });
  }

  if (hasImpairedInsightOrJudgment) {
    summaryHighlights.push({
      severity: "warning",
      ar: "بصيرة أو حكم سريري ضعيف/مشوش يستوجب إشراك المرافق أو ولي الأمر في القرارات العلاجية",
      en: "Impaired insight and judgment; involve guardian or surrogate.",
    });
  }

  if (summaryHighlights.length === 0) {
    summaryHighlights.push({
      severity: "normal",
      ar: "فحص الحالة العقلية مستقر وسليم، الأفكار منطقية ولا توجد مظاهر ذهانية أو خطورة",
      en: "Mental status examination stable, logical thought process, no active psychiatric distress.",
    });
  }

  return {
    hasPsychoticFeatures,
    hasAcuteAgitation,
    hasImpairedInsightOrJudgment,
    summaryHighlights,
  };
}
