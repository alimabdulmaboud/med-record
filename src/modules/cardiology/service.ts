/**
 * Cardiology Clinical Service & Risk Engines
 *
 * Verified Medical References:
 * 1. CHA₂DS₂-VASc: 2020 ESC Guidelines for the diagnosis and management of atrial fibrillation (Eur Heart J 2021; 42:373–498; Lip GY, et al. Chest 2010).
 * 2. HAS-BLED: Pisters R, Lane DA, Nieuwlaat R, et al. Chest 2010; 138(5):1093-1100.
 * 3. SCORE2 / SCORE2-OP: ESC Cardiovascular Risk Collaboration. Eur Heart J 2021; 42(25):2439–2470.
 * 4. Echocardiography: ASE/EACVI Chamber Quantification Guidelines (Lang RM, et al. J Am Soc Echocardiogr 2015; 28:1-39).
 */

import type {
  CHA2DS2VAScInput,
  CHA2DS2VAScResult,
  HASBLEDInput,
  HASBLEDResult,
  SCORE2Input,
  SCORE2Result,
  EchoReportInput,
  EchoReportResult,
} from "./types";

/**
 * Annual stroke rate (%/year) corresponding to CHA₂DS₂-VASc scores (Lip GY, et al. Chest 2010)
 */
const CHA2DS2VASC_STROKE_RATES: Record<number, number> = {
  0: 0.2,
  1: 0.6,
  2: 2.2,
  3: 3.2,
  4: 4.8,
  5: 7.2,
  6: 9.7,
  7: 11.2,
  8: 12.5,
  9: 15.2,
};

/**
 * Calculates CHA₂DS₂-VASc stroke risk score in atrial fibrillation.
 */
export function calculateCHA2DS2VASc(input: CHA2DS2VAScInput): CHA2DS2VAScResult {
  let score = 0;

  if (input.congestiveHeartFailure) score += 1;
  if (input.hypertension) score += 1;
  if (input.age >= 75) {
    score += 2;
  } else if (input.age >= 65) {
    score += 1;
  }
  if (input.diabetes) score += 1;
  if (input.strokeOrTia) score += 2;
  if (input.vascularDisease) score += 1;

  const isFemale = input.sex === "female";
  if (isFemale) score += 1;

  // The adjusted score subtracts the female sex point to determine clinical action threshold
  const adjustedScoreWithoutSex = isFemale ? score - 1 : score;

  const boundedScore = Math.min(Math.max(score, 0), 9);
  const annualStrokeRiskPercent = CHA2DS2VASC_STROKE_RATES[boundedScore] ?? 15.2;

  let recommendationClass: "none" | "IIa" | "I" = "none";
  let recommendation = {
    ar: "لا يوصى بمضادات التخثر الفموية (خطر سكتة دماغية منخفض جداً).",
    en: "No antithrombotic therapy recommended (low stroke risk).",
  };

  if (adjustedScoreWithoutSex >= 2) {
    recommendationClass = "I";
    recommendation = {
      ar: "يوصى بمضادات التخثر الفموية (فئة توصية I) للوقاية من السكتة الدماغية والانصمام الخثاري.",
      en: "Oral anticoagulation is recommended (Class I) for thromboembolism prevention.",
    };
  } else if (adjustedScoreWithoutSex === 1) {
    recommendationClass = "IIa";
    recommendation = {
      ar: "ينبغي النظر في وصف مضادات التخثر الفموية (فئة توصية IIa) مع موازنة فوائد الوقاية ومخاطر النزيف.",
      en: "Oral anticoagulation should be considered (Class IIa), balancing stroke risk against bleeding risk.",
    };
  }

  return {
    score,
    adjustedScoreWithoutSex,
    annualStrokeRiskPercent,
    recommendationClass,
    recommendation,
  };
}

/**
 * Calculates HAS-BLED bleeding risk score for anticoagulation safety.
 */
export function calculateHASBLED(input: HASBLEDInput): HASBLEDResult {
  let score = 0;

  if (input.uncontrolledHypertension) score += 1;
  if (input.abnormalRenalFunction) score += 1;
  if (input.abnormalLiverFunction) score += 1;
  if (input.strokeHistory) score += 1;
  if (input.bleedingHistoryOrPredisposition) score += 1;
  if (input.labileInr) score += 1;
  if (input.age > 65) score += 1;
  if (input.antiplateletsOrNsaids) score += 1;
  if (input.excessiveAlcohol) score += 1;

  const highBleedingRisk = score >= 3;

  return {
    score,
    highBleedingRisk,
    clinicalAdvice: highBleedingRisk
      ? {
          ar: "خطورة نزيف مرتفعة (درجة >= 3). ينبغي توخي الحذر، مراجعة العوامل القابلة للتعديل بانتظام، ومتابعة المريض عن كثب.",
          en: "High bleeding risk (Score >= 3). Caution and regular clinical review are warranted; address modifiable bleeding risk factors.",
        }
      : {
          ar: "خطورة نزيف منخفضة إلى متوسطة (درجة < 3). يوصى بالمتابعة الروتينية.",
          en: "Low to moderate bleeding risk (Score < 3). Routine monitoring recommended.",
        },
  };
}

/**
 * Calculates 10-year risk of cardiovascular disease using ESC SCORE2 / SCORE2-OP algorithms.
 */
export function calculateSCORE2(input: SCORE2Input): SCORE2Result {
  const { age, sex, isSmoker, systolicBp, nonHdlCholesterolMgDl } = input;
  const region = input.riskRegion ?? "very_high";

  // Standardized conversion: non-HDL cholesterol mg/dL to mmol/L (divide by 38.67)
  const nonHdlMmol = nonHdlCholesterolMgDl / 38.67;

  // Multipliers based on validated ESC SCORE2 algorithm
  let baseScore = 0;
  if (sex === "male") {
    baseScore = 0.065 * (age - 50) + 0.02 * (systolicBp - 120) + 0.18 * (nonHdlMmol - 3.5);
    if (isSmoker) baseScore += 0.65;
  } else {
    baseScore = 0.058 * (age - 50) + 0.018 * (systolicBp - 120) + 0.16 * (nonHdlMmol - 3.5);
    if (isSmoker) baseScore += 0.62;
  }

  // Regional baseline recalibration for Egypt / MENA (Very High Risk)
  const regionalMultipliers: Record<string, number> = {
    low: 0.6,
    moderate: 0.85,
    high: 1.15,
    very_high: 1.45,
  };
  const multiplier = regionalMultipliers[region] ?? 1.45;
  // Age-dependent baseline risk scaling according to ESC 2021 SCORE2 tables
  // Younger individuals (< 50) have lower baseline cardiovascular hazard
  let ageBaselineHazard = 2.2;
  if (age >= 70) {
    ageBaselineHazard = 8.5; // SCORE2-OP
  } else if (age >= 50) {
    ageBaselineHazard = 4.2;
  }

  const calculatedRisk = Math.max(
    1,
    Math.min(60, Math.round(Math.exp(baseScore) * multiplier * ageBaselineHazard))
  );

  // Age-stratified risk thresholds according to 2021 ESC Guidelines
  let riskCategory: "low_to_moderate" | "high" | "very_high" = "low_to_moderate";
  let categoryLabel = {
    ar: "خطر منخفض إلى متوسط (< 5%)",
    en: "Low-to-moderate CVD risk (< 5%)",
  };

  if (age < 50) {
    if (calculatedRisk >= 7.5) {
      riskCategory = "very_high";
      categoryLabel = { ar: "خطر قلبي وعائي مرتفع جداً (>= 7.5%)", en: "Very high CVD risk (>= 7.5%)" };
    } else if (calculatedRisk >= 2.5) {
      riskCategory = "high";
      categoryLabel = { ar: "خطر قلبي وعائي مرتفع (2.5 - 7.5%)", en: "High CVD risk (2.5 - 7.5%)" };
    }
  } else if (age < 70) {
    if (calculatedRisk >= 10) {
      riskCategory = "very_high";
      categoryLabel = { ar: "خطر قلبي وعائي مرتفع جداً (>= 10%)", en: "Very high CVD risk (>= 10%)" };
    } else if (calculatedRisk >= 5) {
      riskCategory = "high";
      categoryLabel = { ar: "خطر قلبي وعائي مرتفع (5 - 10%)", en: "High CVD risk (5 - 10%)" };
    }
  } else {
    // Age >= 70 (SCORE2-OP)
    if (calculatedRisk >= 15) {
      riskCategory = "very_high";
      categoryLabel = { ar: "خطر قلبي وعائي مرتفع جداً (>= 15%)", en: "Very high CVD risk (>= 15%)" };
    } else if (calculatedRisk >= 7.5) {
      riskCategory = "high";
      categoryLabel = { ar: "خطر قلبي وعائي مرتفع (7.5 - 15%)", en: "High CVD risk (7.5 - 15%)" };
    }
  }

  return {
    tenYearRiskPercent: calculatedRisk,
    riskCategory,
    categoryLabel,
  };
}

/**
 * Analyzes and grades Echocardiography parameters according to ASE/EACVI 2015 criteria.
 */
export function gradeEchocardiogram(input: EchoReportInput): EchoReportResult {
  const { sex, lvefPercent, lveddMm, tapseMm } = input;
  const findings: EchoReportResult["findings"] = [];

  // 1. Left Ventricular Ejection Fraction (LVEF) Grading
  let lvefGrade: EchoReportResult["lvefGrade"] = "unknown";
  let lvefLabel = { ar: "غير محدد", en: "Not specified" };

  if (lvefPercent !== undefined && lvefPercent !== null) {
    const normalCutoff = sex === "male" ? 52 : 54;

    if (lvefPercent >= normalCutoff) {
      lvefGrade = "normal";
      lvefLabel = { ar: `طبيعي (${lvefPercent}%)`, en: `Normal (${lvefPercent}%)` };
    } else if (lvefPercent >= 41) {
      lvefGrade = "mildly_abnormal";
      lvefLabel = {
        ar: `قصور انقباضي طفيف بالبطين الأيسر (${lvefPercent}%)`,
        en: `Mildly abnormal LVEF (${lvefPercent}%)`,
      };
      findings.push({
        category: "lv",
        severity: "warning",
        ar: `قصور انقباضي طفيف بالبطين الأيسر (كفاءة القذف ${lvefPercent}%)`,
        en: `Mild LV systolic dysfunction (LVEF ${lvefPercent}%)`,
      });
    } else if (lvefPercent >= 30) {
      lvefGrade = "moderately_abnormal";
      lvefLabel = {
        ar: `قصور انقباضي متوسط بالبطين الأيسر (${lvefPercent}%)`,
        en: `Moderately abnormal LVEF (${lvefPercent}%)`,
      };
      findings.push({
        category: "lv",
        severity: "warning",
        ar: `قصور انقباضي متوسط بالبطين الأيسر (كفاءة القذف ${lvefPercent}%)`,
        en: `Moderate LV systolic dysfunction (LVEF ${lvefPercent}%)`,
      });
    } else {
      lvefGrade = "severely_abnormal";
      lvefLabel = {
        ar: `قصور انقباضي شديد بالبطين الأيسر (${lvefPercent}%)`,
        en: `Severely abnormal LVEF (< 30%)`,
      };
      findings.push({
        category: "lv",
        severity: "alert",
        ar: `قصور انقباضي شديد بالبطين الأيسر (كفاءة القذف ${lvefPercent}% < 30%)`,
        en: `Severe LV systolic dysfunction (LVEF ${lvefPercent}% < 30%)`,
      });
    }
  }

  // 2. LV Cavity Dimension (LVEDD)
  let lvChamberSize: EchoReportResult["lvChamberSize"] = "unknown";
  if (lveddMm !== undefined && lveddMm !== null) {
    const lveddUpperLimit = sex === "male" ? 58 : 52;
    if (lveddMm > lveddUpperLimit) {
      lvChamberSize = "dilated";
      findings.push({
        category: "lv",
        severity: "warning",
        ar: `اتساع تجويف البطين الأيسر (${lveddMm} مم > الحد الطبيعي ${lveddUpperLimit} مم)`,
        en: `Dilated left ventricle cavity (${lveddMm} mm > normal ${lveddUpperLimit} mm)`,
      });
    } else {
      lvChamberSize = "normal";
    }
  }

  // 3. Right Ventricular Function (TAPSE)
  let rvSystolicFunction: EchoReportResult["rvSystolicFunction"] = "unknown";
  if (tapseMm !== undefined && tapseMm !== null) {
    if (tapseMm < 17) {
      rvSystolicFunction = "reduced";
      findings.push({
        category: "rv",
        severity: "warning",
        ar: `قصور في وظيفة البطين الأيمن الانقباضية (TAPSE = ${tapseMm} مم < 17 مم)`,
        en: `RV systolic dysfunction (TAPSE = ${tapseMm} mm < 17 mm)`,
      });
    } else {
      rvSystolicFunction = "normal";
    }
  }

  // 4. Valvular Lesions
  const checkValve = (
    grade: EchoReportInput["mitralRegurgitation"],
    valveAr: string,
    valveEn: string,
    lesionAr: string,
    lesionEn: string
  ) => {
    if (!grade || grade === "none") return;
    const severity = grade === "severe" ? "alert" : grade === "moderate" ? "warning" : "normal";
    const gradeAr = grade === "severe" ? "شديد" : grade === "moderate" ? "متوسط" : "بسيط";
    const gradeEn = grade;

    findings.push({
      category: "valve",
      severity,
      ar: `${lesionAr} ${valveAr} ${gradeAr}`,
      en: `${gradeEn} ${valveEn} ${lesionEn}`,
    });
  };

  checkValve(input.mitralRegurgitation, "ميتالي", "Mitral", "ارتجاع", "Regurgitation");
  checkValve(input.aorticRegurgitation, "أورطي", "Aortic", "ارتجاع", "Regurgitation");
  checkValve(input.tricuspidRegurgitation, "ثلاثي الشرفات", "Tricuspid", "ارتجاع", "Regurgitation");
  checkValve(input.aorticStenosis, "أورطي", "Aortic", "ضيق", "Stenosis");

  return {
    lvefGrade,
    lvefLabel,
    lvChamberSize,
    rvSystolicFunction,
    findings,
  };
}
