/**
 * Dental Clinical Service
 *
 * Verified Medical References:
 * 1. FDI Two-Digit Dental Numbering System (ISO 3950).
 * 2. WHO Oral Health Surveys: Basic Methods, 5th Edition (DMFT Index).
 * 3. British Society of Periodontology (BSP) 2016/2019 Basic Periodontal Examination (BPE) guidelines.
 */

import type {
  DmftCalculationInput,
  DmftCalculationResult,
  BpeInput,
  BpeResult,
  BpeCode,
} from "./types";

/**
 * Validates whether a given number is a valid FDI (ISO 3950) tooth number.
 */
export function isValidFDIToothNumber(num: number): boolean {
  if (typeof num !== "number" || !Number.isInteger(num)) return false;

  const quadrant = Math.floor(num / 10);
  const toothIndex = num % 10;

  // Permanent dentition: Quadrants 1 - 4, teeth 1 - 8
  if (quadrant >= 1 && quadrant <= 4) {
    return toothIndex >= 1 && toothIndex <= 8;
  }

  // Deciduous / Primary dentition: Quadrants 5 - 8, teeth 1 - 5
  if (quadrant >= 5 && quadrant <= 8) {
    return toothIndex >= 1 && toothIndex <= 5;
  }

  return false;
}

/**
 * Calculates WHO DMFT (Decayed, Missing, Filled Teeth) index for permanent dentition.
 */
export function calculateDMFT(input: DmftCalculationInput): DmftCalculationResult {
  let decayedCount = 0;
  let missingCount = 0;
  let filledCount = 0;

  for (const tooth of input.teeth) {
    // Only permanent teeth are counted toward DMFT (WHO standard)
    if (tooth.isDeciduous || tooth.fdiNumber >= 50) continue;

    if (tooth.status === "decayed" || tooth.status === "indicated_for_extraction") {
      decayedCount += 1;
    } else if (tooth.status === "missing") {
      missingCount += 1;
    } else if (tooth.status === "filled") {
      filledCount += 1;
    }
  }

  const totalDmftScore = decayedCount + missingCount + filledCount;

  let whoSeverityTier: DmftCalculationResult["whoSeverityTier"] = "very_low";
  let severityLabel = {
    ar: `معدل تسوس منخفض جداً (DMFT = ${totalDmftScore})`,
    en: `Very low caries rate (DMFT = ${totalDmftScore})`,
  };

  if (totalDmftScore > 6.5) {
    whoSeverityTier = "very_high";
    severityLabel = {
      ar: `معدل تسوس مرتفع جداً وفقاً لمنظمة الصحة العالمية (DMFT = ${totalDmftScore} > 6.5)`,
      en: `Very high WHO caries severity (DMFT = ${totalDmftScore} > 6.5)`,
    };
  } else if (totalDmftScore >= 4.5) {
    whoSeverityTier = "high";
    severityLabel = {
      ar: `معدل تسوس مرتفع (DMFT = ${totalDmftScore})`,
      en: `High caries severity (DMFT = ${totalDmftScore})`,
    };
  } else if (totalDmftScore >= 2.7) {
    whoSeverityTier = "moderate";
    severityLabel = {
      ar: `معدل تسوس متوسط (DMFT = ${totalDmftScore})`,
      en: `Moderate caries severity (DMFT = ${totalDmftScore})`,
    };
  } else if (totalDmftScore >= 1.2) {
    whoSeverityTier = "low";
    severityLabel = {
      ar: `معدل تسوس منخفض (DMFT = ${totalDmftScore})`,
      en: `Low caries severity (DMFT = ${totalDmftScore})`,
    };
  }

  const restorativeNeed = decayedCount + filledCount;
  const restorationRatioPercent =
    restorativeNeed > 0 ? Math.round((filledCount / restorativeNeed) * 100) : 0;

  return {
    decayedCount,
    missingCount,
    filledCount,
    totalDmftScore,
    whoSeverityTier,
    severityLabel,
    restorationRatioPercent,
  };
}

/**
 * Evaluates Basic Periodontal Examination (BPE) per British Society of Periodontology (BSP).
 */
export function evaluateBPE(input: BpeInput): BpeResult {
  const codes: BpeCode[] = [
    input.upperRight,
    input.upperAnterior,
    input.upperLeft,
    input.lowerLeft,
    input.lowerAnterior,
    input.lowerRight,
  ];

  const hasFurcationOrMucogingivalDefect = codes.includes("*");

  // Numeric priority: "4" > "3" > "2" > "1" > "0"
  let maxCode: BpeCode = "0";
  if (codes.includes("4")) maxCode = "4";
  else if (codes.includes("3")) maxCode = "3";
  else if (codes.includes("2")) maxCode = "2";
  else if (codes.includes("1")) maxCode = "1";
  else if (hasFurcationOrMucogingivalDefect) maxCode = "*";

  const requiresFullMouthPeriodontalCharting =
    maxCode === "4" || hasFurcationOrMucogingivalDefect;

  let diagnosisTier: BpeResult["bspGuidance"]["diagnosisTier"] = "healthy";
  let managementPlanAr = "";
  let managementPlanEn = "";

  if (maxCode === "4") {
    diagnosisTier = "severe_periodontitis";
    managementPlanAr =
      "التهاب دواعم سن متقدم (جيوب لثوية عميقة > 5.5 مم). يستلزم إعداد مخطط قياس الجيوب اللثوية الشامل (Full Mouth Periodontal Charting) وخطة علاج غير جراحية أو جراحية متقدمة مع المتابعة الدورية.";
    managementPlanEn =
      "Severe periodontitis (probing depths > 5.5 mm). Requires full mouth periodontal charting, non-surgical root debridement or specialist referral.";
  } else if (maxCode === "3") {
    diagnosisTier = "mild_to_moderate_periodontitis";
    managementPlanAr =
      "التهاب دواعم سن متوسط (جيوب لثوية 3.5 - 5.5 مم). يوصى بإجراء مخطط قياس الجيوب للقطاع المصاب وتنظيف الجذور تحت اللثوي.";
    managementPlanEn =
      "Mild to moderate periodontitis (pocket depths 3.5 - 5.5 mm). Sextant periodontal charting and subgingival debridement indicated.";
  } else if (maxCode === "2") {
    diagnosisTier = "gingivitis";
    managementPlanAr =
      "التهاب اللثة مع وجود رواسب جيرية وعوامل تراكم البلاك. يوصى بإجراء تنظيف وإزالة الجير والرواسب (Scaling) وتعليمات صحة الفم.";
    managementPlanEn =
      "Gingivitis with calculus or plaque-retentive factors. Professional scaling and oral hygiene instruction (OHI) recommended.";
  } else if (maxCode === "1") {
    diagnosisTier = "gingivitis";
    managementPlanAr =
      "التهاب لثة طفيف مع نزيف عند الفحص السريري. يوصى بتكثيف تعليمات العناية المنزلية واستخدام الفرشاة والخيط الطبي.";
    managementPlanEn =
      "Mild gingivitis with bleeding on probing. Oral hygiene reinforcement advised.";
  } else {
    diagnosisTier = "healthy";
    managementPlanAr =
      "أنسجة لثوية سليمة ومستقرة. يوصى بالمتابعة الروتينية الوقائية.";
    managementPlanEn =
      "Healthy periodontal tissues. Routine preventative maintenance.";
  }

  return {
    maxCode,
    hasFurcationOrMucogingivalDefect,
    bspGuidance: {
      diagnosisTier,
      managementPlanAr,
      managementPlanEn,
    },
    requiresFullMouthPeriodontalCharting,
  };
}
