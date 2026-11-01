/**
 * Dermatology Clinical Service
 *
 * Verified Medical References:
 * 1. PASI: Fredriksson T, Pettersson U. Severe psoriasis—oral therapy with a new retinoid.
 *    Dermatologica 1978; 157(4):238-244. European S3-Guideline on systemic treatment of psoriasis vulgaris.
 * 2. DLQI: Finlay AY, Khan GK. Dermatology Life Quality Index (DLQI)—a simple practical measure for routine clinical use.
 *    Clin Exp Dermatol 1994; 19(3):210-216.
 * 3. Isotretinoin: British Association of Dermatologists (BAD) / FDA iPLEDGE guidelines on oral isotretinoin monitoring.
 */

import type {
  PasiInput,
  PasiResult,
  DlqiInput,
  DlqiResult,
  IsotretinoinSafetyInput,
  IsotretinoinSafetyResult,
} from "./types";

/**
 * Calculates Psoriasis Area and Severity Index (PASI).
 */
export function calculatePASI(input: PasiInput): PasiResult {
  const calcRegion = (
    weight: number,
    r: PasiInput["head"]
  ) => {
    const severitySum = r.erythema + r.induration + r.desquamation;
    return weight * r.areaScore * severitySum;
  };

  const headScore = calcRegion(0.1, input.head);
  const upperScore = calcRegion(0.2, input.upperExtremities);
  const trunkScore = calcRegion(0.3, input.trunk);
  const lowerScore = calcRegion(0.4, input.lowerExtremities);

  const rawTotal = headScore + upperScore + trunkScore + lowerScore;
  const totalScore = Math.round(rawTotal * 10) / 10;

  const systemicTherapyCandidate = totalScore >= 10.0;
  const severity: PasiResult["severity"] = systemicTherapyCandidate
    ? "moderate_to_severe"
    : "mild";

  const severityLabel = systemicTherapyCandidate
    ? {
        ar: `صدفية متوسطة إلى شديدة (${totalScore}): مرشح للعلاج الجهازي أو البيولوجي`,
        en: `Moderate to severe psoriasis (${totalScore}): candidate for systemic/biologic therapy`,
      }
    : {
        ar: `صدفية خفيفة (${totalScore}): يوصى بالعلاج الموضعي`,
        en: `Mild psoriasis (${totalScore}): topical therapy recommended`,
      };

  return {
    totalScore,
    severity,
    severityLabel,
    subScores: {
      head: Math.round(headScore * 10) / 10,
      upperExtremities: Math.round(upperScore * 10) / 10,
      trunk: Math.round(trunkScore * 10) / 10,
      lowerExtremities: Math.round(lowerScore * 10) / 10,
    },
    systemicTherapyCandidate,
  };
}

/**
 * Calculates Dermatology Life Quality Index (DLQI).
 */
export function calculateDLQI(input: DlqiInput): DlqiResult {
  const totalScore = input.answers.reduce((sum, val) => sum + (val || 0), 0);

  let effectBand: DlqiResult["effectBand"] = "no_effect";
  let effectLabel = {
    ar: "لا يوجد تأثير يذكر على حياة المريض (0 - 1)",
    en: "No effect at all on patient's life (0 - 1)",
  };

  if (totalScore >= 21) {
    effectBand = "extremely_large";
    effectLabel = {
      ar: "تأثير حاد للغاية على حياة المريض (21 - 30)",
      en: "Extremely large effect on patient's life (21 - 30)",
    };
  } else if (totalScore >= 11) {
    effectBand = "very_large";
    effectLabel = {
      ar: "تأثير كبير جداً على حياة المريض (11 - 20)",
      en: "Very large effect on patient's life (11 - 20)",
    };
  } else if (totalScore >= 6) {
    effectBand = "moderate";
    effectLabel = {
      ar: "تأثير متوسط على حياة المريض (6 - 10)",
      en: "Moderate effect on patient's life (6 - 10)",
    };
  } else if (totalScore >= 2) {
    effectBand = "small";
    effectLabel = {
      ar: "تأثير طفيف على حياة المريض (2 - 5)",
      en: "Small effect on patient's life (2 - 5)",
    };
  }

  return {
    totalScore,
    effectBand,
    effectLabel,
  };
}

/**
 * Monitors oral isotretinoin cumulative target doses and biochemical safety protocols.
 */
export function evaluateIsotretinoinSafety(
  input: IsotretinoinSafetyInput
): IsotretinoinSafetyResult {
  const {
    weightKg,
    cumulativeDoseMgSoFar,
    currentDailyDoseMg,
    courseDurationDays,
    isFemaleOfChildbearingPotential,
    pregnancyTestNegative,
    altUPerL,
    astUPerL,
    triglyceridesMgDl,
  } = input;

  const currentCumulativeDoseMgKg = Math.round(cumulativeDoseMgSoFar / weightKg);
  const projectedAdditionMg = currentDailyDoseMg * courseDurationDays;
  const projectedTotalMg = cumulativeDoseMgSoFar + projectedAdditionMg;
  const projectedCumulativeDoseMgKg = Math.round(projectedTotalMg / weightKg);

  const minTargetMg = weightKg * 120;
  const maxTargetMg = weightKg * 150;
  const completionPercentage = Math.min(
    100,
    Math.round((cumulativeDoseMgSoFar / minTargetMg) * 100)
  );
  const targetReached = cumulativeDoseMgSoFar >= minTargetMg;

  let canDispense = true;
  const safetyAlerts: IsotretinoinSafetyResult["safetyAlerts"] = [];

  // 1. Pregnancy Safety Check (Teratogenicity prevention)
  if (isFemaleOfChildbearingPotential) {
    if (pregnancyTestNegative !== true) {
      canDispense = false;
      safetyAlerts.push({
        severity: "alert",
        ar: "تحذير حرج: يجب التأكد من سلبية اختبار الحمل السلبي (Negative Pregnancy Test) فوراً قبل صرف أو تجديد الإيزوتريتينوين لتفادي التشوهات الجنينية الخطيرة.",
        en: "Critical Alert: Negative pregnancy test must be verified before prescribing or dispensing isotretinoin.",
      });
    }
  }

  // 2. Liver Enzymes Check (Hepatotoxicity)
  if ((altUPerL && altUPerL > 165) || (astUPerL && astUPerL > 120)) {
    canDispense = false;
    safetyAlerts.push({
      severity: "alert",
      ar: "تحذير سريري: ارتفاع إنزيمات الكبد لأكثر من 3 أضعاف الحد الطبيعي. يمنع صرف الدواء حتى مراجعة طبيب الكبد وخفض الجرعة.",
      en: "Alert: Liver transaminases elevated > 3x ULN. Withhold isotretinoin and repeat LFTs.",
    });
  }

  // 3. Triglycerides / Lipids Check (Pancreatitis prevention)
  if (triglyceridesMgDl && triglyceridesMgDl > 400) {
    canDispense = false;
    safetyAlerts.push({
      severity: "alert",
      ar: `تحذير سريري: ارتفاع الدهون الثلاثية (${triglyceridesMgDl} مجم/ديسيلتر > 400 مجم/ديسيلتر) يشكل خطورة الإصابة بالتهاب البنكرياس الحاد. يوصى بإيقاف الدواء والبدء بعلاج خافض للدهون.`,
      en: `Alert: Serum triglycerides (${triglyceridesMgDl} mg/dL > 400 mg/dL) pose high risk of acute pancreatitis. Withhold drug.`,
    });
  } else if (triglyceridesMgDl && triglyceridesMgDl > 200) {
    safetyAlerts.push({
      severity: "warning",
      ar: `تنبيه: ارتفاع معتدل في الدهون الثلاثية (${triglyceridesMgDl} مجم/ديسيلتر). يوصى بالمتابعة المخبرية الشهرية وتعديل النظام الغذائي.`,
      en: `Warning: Mildly elevated triglycerides (${triglyceridesMgDl} mg/dL). Monthly monitoring advised.`,
    });
  }

  if (targetReached) {
    safetyAlerts.push({
      severity: "info",
      ar: `تم الوصول للحد الأدنى من الجرعة التراكمية المستهدفة (${currentCumulativeDoseMgKg} مجم/كجم >= 120 مجم/كجم). يمكن تقييم إيقاف العلاج عند اختفاء الحبوب تماماً.`,
      en: `Minimum cumulative target dose reached (${currentCumulativeDoseMgKg} mg/kg >= 120 mg/kg).`,
    });
  }

  return {
    currentCumulativeDoseMgKg,
    projectedCumulativeDoseMgKg,
    targetDoseRangeMg: {
      min120MgKg: minTargetMg,
      max150MgKg: maxTargetMg,
    },
    completionPercentage,
    targetReached,
    canDispense,
    safetyAlerts,
  };
}
