/**
 * General Medicine & Family Practice Clinical Service
 * Verified against ADA 2024 Standards of Care (Type 2 Diabetes Risk Score),
 * KDIGO 2023 CKD Staging Guidelines, and ACC/AHA 2017 Hypertension Guidelines.
 */

import {
  AdaDiabetesRiskInput,
  AdaDiabetesRiskResult,
  AdaRiskCategory,
  CkdStagingInput,
  CkdStagingResult,
  EgfrStage,
  UacrStage,
  CkdPrognosisRisk,
  BloodPressureCategory,
  BloodPressureEvaluationResult,
} from "./types";

/**
 * Calculates ADA 2024 Type 2 Diabetes Risk Score (0 - 11 points).
 */
export function calculateAdaDiabetesRisk(input: AdaDiabetesRiskInput): AdaDiabetesRiskResult {
  if (input.ageYears <= 0 || input.heightCm <= 0 || input.weightKg <= 0) {
    throw new Error("Age, height, and weight must be positive numbers.");
  }

  let score = 0;

  // 1. Age points
  if (input.ageYears >= 60) {
    score += 3;
  } else if (input.ageYears >= 50) {
    score += 2;
  } else if (input.ageYears >= 40) {
    score += 1;
  }

  // 2. Sex points
  if (input.sex === "male") {
    score += 1;
  }

  // 3. Gestational diabetes history (women)
  if (input.sex === "female" && input.gestationalDiabetesHistory) {
    score += 1;
  }

  // 4. Family history
  if (input.familyHistoryDiabetes) {
    score += 1;
  }

  // 5. Hypertension
  if (input.hypertensionDiagnosed) {
    score += 1;
  }

  // 6. Physical inactivity
  if (!input.physicallyActive) {
    score += 1;
  }

  // 7. BMI
  const heightM = input.heightCm / 100;
  const rawBmi = input.weightKg / (heightM * heightM);
  const calculatedBmi = Math.round(rawBmi * 10) / 10;

  if (calculatedBmi >= 40) {
    score += 3;
  } else if (calculatedBmi >= 30) {
    score += 2;
  } else if (calculatedBmi >= 25) {
    score += 1;
  }

  const isHighRisk = score >= 5;
  const riskCategory: AdaRiskCategory = isHighRisk ? "high_risk" : "low_risk";

  let labelAr = "خطر منخفض للإصابة بالسكري من النوع الثاني (أقل من 5 نقاط)";
  let labelEn = "Low risk for type 2 diabetes (< 5 points)";
  let recAr = "الاستمرار في اتباع نمط حياة صحي وممارسة النشاط البدني مع إعادة التقييم السنوي.";
  let recEn = "Maintain healthy lifestyle and physical activity; annual re-assessment.";

  if (isHighRisk) {
    labelAr = "خطر مرتفع للإصابة بالسكري أو مرحلة ما قبل السكري (>= 5 نقاط)";
    labelEn = "High risk for type 2 diabetes or prediabetes (>= 5 points)";
    recAr = "يلزم إجراء فحص السكر الصائم في الدم (Fasting Blood Glucose) أو الهيموجلوبين السكري (HbA1c) لتشخيص السكري أو مرحلة ما قبل السكري.";
    recEn = "Laboratory diagnostic testing indicated: Fasting Plasma Glucose or HbA1c to detect prediabetes or diabetes.";
  }

  return {
    score,
    calculatedBmi,
    riskCategory,
    isHighRisk,
    riskLabel: { ar: labelAr, en: labelEn },
    recommendation: { ar: recAr, en: recEn },
  };
}

/**
 * Classifies Chronic Kidney Disease (CKD) based on KDIGO 2023 Heat Map.
 */
export function classifyCkdStage(input: CkdStagingInput): CkdStagingResult {
  const { egfrMlMin, uacrMgG } = input;

  if (egfrMlMin < 0 || uacrMgG < 0) {
    throw new Error("eGFR and UACR values must be non-negative.");
  }

  // eGFR Staging
  let egfrStage: EgfrStage = "G1";
  if (egfrMlMin < 15) {
    egfrStage = "G5";
  } else if (egfrMlMin < 30) {
    egfrStage = "G4";
  } else if (egfrMlMin < 45) {
    egfrStage = "G3b";
  } else if (egfrMlMin < 60) {
    egfrStage = "G3a";
  } else if (egfrMlMin < 90) {
    egfrStage = "G2";
  }

  // UACR Staging
  let uacrStage: UacrStage = "A1";
  if (uacrMgG > 300) {
    uacrStage = "A3";
  } else if (uacrMgG >= 30) {
    uacrStage = "A2";
  }

  // KDIGO Prognosis Heat Map
  let prognosisRisk: CkdPrognosisRisk = "low";
  let freqAr = "مرة واحدة سنوياً (إذا وُجد مرض كلى مؤكد)";
  let freqEn = "1 time per year";
  let adviceAr = "وظائف الكلى مستقرة؛ المتابعة الدورية السنوية والتحكم في ضغط الدم وسكر الدم.";
  let adviceEn = "Stable renal function; annual routine monitoring and cardiovascular risk management.";

  if (
    egfrStage === "G5" ||
    egfrStage === "G4" ||
    (egfrStage === "G3b" && (uacrStage === "A2" || uacrStage === "A3")) ||
    (egfrStage === "G3a" && uacrStage === "A3")
  ) {
    prognosisRisk = "very_high";
    freqAr = "كل 1 - 3 أشهر (3 إلى 4 مرات سنوياً على الأقل)";
    freqEn = ">= 3-4 times per year";
    adviceAr = "خطر حرج لتدهور وظائف الكلى أو الفشل الكلوي؛ إحالة عاجلة لاستشاري أمراض الكلى (Nephrology Referral) والتحضير للعلاج التعويضي.";
    adviceEn = "Very high risk of progression/ESKD; urgent nephrology referral and multidisciplinary care.";
  } else if (
    egfrStage === "G3b" ||
    (egfrStage === "G3a" && uacrStage === "A2") ||
    ((egfrStage === "G1" || egfrStage === "G2") && uacrStage === "A3")
  ) {
    prognosisRisk = "high";
    freqAr = "كل 3 - 6 أشهر (مرتين إلى 3 مرات سنوياً)";
    freqEn = "2-3 times per year";
    adviceAr = "خطر مرتفع لتدهور القصور الكلوي؛ بدء مثبطات SGLT2i أو ACEi/ARB مع ضبط الضغط الصارم ومتابعة البوتاسيوم.";
    adviceEn = "High risk of progression; initiate kidney-protective pharmacotherapy (SGLT2i, RAS inhibitors).";
  } else if (
    egfrStage === "G3a" ||
    ((egfrStage === "G1" || egfrStage === "G2") && uacrStage === "A2")
  ) {
    prognosisRisk = "moderate";
    freqAr = "كل 6 - 12 شهراً (مرة إلى مرتين سنوياً)";
    freqEn = "1-2 times per year";
    adviceAr = "خطر متوسط؛ مراقبة الزلال البولي دورياً وتجنب المسكنات ومضادات الالتهاب غير الستيرويدية (NSAIDs).";
    adviceEn = "Moderate risk; monitor albuminuria and avoid nephrotoxic agents.";
  }

  const riskLabelAr =
    prognosisRisk === "very_high"
      ? "خطر حرج ومرتفع جداً (KDIGO Very High Risk - أحمر)"
      : prognosisRisk === "high"
      ? "خطر مرتفع (KDIGO High Risk - برتقالي)"
      : prognosisRisk === "moderate"
      ? "خطر متوسط (KDIGO Moderate Risk - أصفر)"
      : "خطر منخفض (KDIGO Low Risk - أخضر)";

  return {
    egfrStage,
    uacrStage,
    prognosisRisk,
    riskLabel: {
      ar: riskLabelAr,
      en: `KDIGO ${prognosisRisk.toUpperCase()} risk (${egfrStage}/${uacrStage})`,
    },
    monitoringFrequency: { ar: freqAr, en: freqEn },
    clinicalAdvice: { ar: adviceAr, en: adviceEn },
  };
}

/**
 * Classifies blood pressure according to ACC/AHA 2017 Guidelines.
 */
export function classifyBloodPressure(
  systolicMmHg: number,
  diastolicMmHg: number
): BloodPressureEvaluationResult {
  if (systolicMmHg <= 0 || diastolicMmHg <= 0) {
    throw new Error("Blood pressure values must be positive integers.");
  }

  let category: BloodPressureCategory = "normal";
  let labelAr = "ضغط دم طبيعي ومثالي";
  let labelEn = "Normal blood pressure (< 120/< 80 mmHg)";
  let actionAr = "المحافظة على العادات الصحية وممارسة الرياضة والحد من الملح؛ فحص دوري سنوي.";
  let actionEn = "Maintain heart-healthy lifestyle; annual screening.";

  if (systolicMmHg > 180 || diastolicMmHg > 120) {
    category = "hypertensive_crisis";
    labelAr = "أزمة فرط ضغط الدم الطارئة (Hypertensive Crisis)";
    labelEn = "Hypertensive Crisis (> 180 and/or > 120 mmHg)";
    actionAr = "حالة طارئة! فحص فوري لأعراض إصابة الأعضاء الحيوية (ألم بالصدر، ضيق تنفس، صداع حاد، تغير في الرؤية) وتوجيه المريض للطوارئ.";
    actionEn = "Emergency! Check for target organ damage and seek immediate emergency care.";
  } else if (systolicMmHg >= 140 || diastolicMmHg >= 90) {
    category = "stage_2_hypertension";
    labelAr = "ارتفاع ضغط الدم من الدرجة الثانية (Stage 2 HTN)";
    labelEn = "Stage 2 Hypertension (>= 140 or >= 90 mmHg)";
    actionAr = "يلزم بدء علاج دوائي مزدوج بمركّبين خافضين للضغط مع تعديل نمط الحياة وإعادة التقييم خلال شهر.";
    actionEn = "Initiate dual-class antihypertensive therapy plus lifestyle modification; follow up in 1 month.";
  } else if (systolicMmHg >= 130 || diastolicMmHg >= 80) {
    category = "stage_1_hypertension";
    labelAr = "ارتفاع ضغط الدم من الدرجة الأولى (Stage 1 HTN)";
    labelEn = "Stage 1 Hypertension (130-139 or 80-89 mmHg)";
    actionAr = "تقييم مخاطر القلب والأوعية (ASCVD)؛ بدء علاج دوائي إذا كانت المخاطر >= 10%، وإلا تعديل نمط الحياة لمدة 3-6 أشهر.";
    actionEn = "Assess 10-year ASCVD risk; consider medication if >= 10% or lifestyle modifications.";
  } else if (systolicMmHg >= 120 && diastolicMmHg < 80) {
    category = "elevated";
    labelAr = "ضغط دم مرتفع تمهيدي (Elevated Blood Pressure)";
    labelEn = "Elevated Blood Pressure (120-129/< 80 mmHg)";
    actionAr = "تعديل نمط الحياة، خفض الملح بالوجبات (حمية DASH)، والنشاط البدني مع إعادة الفحص خلال 3 إلى 6 أشهر.";
    actionEn = "Non-pharmacological lifestyle interventions (DASH diet, exercise); reassess in 3-6 months.";
  }

  return {
    systolicMmHg,
    diastolicMmHg,
    category,
    categoryLabel: { ar: labelAr, en: labelEn },
    actionAdvice: { ar: actionAr, en: actionEn },
  };
}
