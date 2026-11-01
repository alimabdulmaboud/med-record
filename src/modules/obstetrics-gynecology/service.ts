/**
 * Obstetrics & Gynecology (OB/GYN) Clinical Service
 *
 * Verified Medical References:
 * 1. ACOG Committee Opinion No. 700: Methods for Estimating the Due Date (Obstet Gynecol 2017).
 * 2. Naegele's rule for Expected Date of Delivery (LMP + 280 days + cycle adjustment).
 * 3. Hadlock FP, et al. Estimation of fetal weight with the use of head, body, and femur measurements.
 *    Am J Obstet Gynecol 1985; 151(3):333-337.
 * 4. ACOG Practice Bulletin No. 229: Antepartum Fetal Surveillance (Amniotic Fluid Index grading).
 */

import type {
  PregnancyDatingInput,
  PregnancyTimelineResult,
  FetalBiometryInput,
  FetalBiometryResult,
  ObstetricHistoryInput,
  ObstetricHistoryResult,
  Trimester,
} from "./types";

/**
 * Calculates Estimated Date of Delivery (EDD) and gestational age from Last Menstrual Period (LMP).
 */
export function calculatePregnancyTimeline(input: PregnancyDatingInput): PregnancyTimelineResult {
  const cycleLength = input.cycleLengthDays ?? 28;
  const cycleOffsetDays = cycleLength - 28;

  const [lmpY, lmpM, lmpD] = input.lmpDate.split("-").map(Number);
  const lmpTime = Date.UTC(lmpY, lmpM - 1, lmpD);

  // EDD is LMP + 280 days + (cycleLength - 28 days)
  const eddTime = lmpTime + (280 + cycleOffsetDays) * 86400000;
  const eddDateObj = new Date(eddTime);
  const edd = eddDateObj.toISOString().split("T")[0];

  let asOfTime: number;
  if (input.asOfDate) {
    const [asOfY, asOfM, asOfD] = input.asOfDate.split("-").map(Number);
    asOfTime = Date.UTC(asOfY, asOfM - 1, asOfD);
  } else {
    const now = new Date();
    asOfTime = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  }

  const diffMs = asOfTime - lmpTime;
  const totalDays = Math.max(0, Math.floor(diffMs / 86400000));
  const gestationalAgeWeeks = Math.floor(totalDays / 7);
  const gestationalAgeDays = totalDays % 7;

  let trimester: Trimester = "first";
  let trimesterLabel = { ar: "الثلث الأول (الأسبوع 1 - 13)", en: "First Trimester (Weeks 1 - 13)" };

  if (gestationalAgeWeeks >= 42) {
    trimester = "post_term";
    trimesterLabel = { ar: "تجاوز موعد الولادة (الأسبوع 42 فما فوق)", en: "Post-term (>= Week 42)" };
  } else if (gestationalAgeWeeks >= 28) {
    trimester = "third";
    trimesterLabel = { ar: "الثلث الثالث (الأسبوع 28 - 41)", en: "Third Trimester (Weeks 28 - 41)" };
  } else if (gestationalAgeWeeks >= 14) {
    trimester = "second";
    trimesterLabel = { ar: "الثلث الثاني (الأسبوع 14 - 27)", en: "Second Trimester (Weeks 14 - 27)" };
  }

  const isPostTerm = gestationalAgeWeeks >= 42;
  const isTerm = gestationalAgeWeeks >= 37 && gestationalAgeWeeks < 42;
  const isPreterm = gestationalAgeWeeks < 37;

  const clinicalAlerts: PregnancyTimelineResult["clinicalAlerts"] = [];

  if (isPostTerm) {
    clinicalAlerts.push({
      severity: "alert",
      ar: "تجاوز موعد الولادة (Post-term >= 42 أسبوع): يوصى بتقييم عاجل لسلامة الجنين وتخطيط تخطيط ضربات القلب وحجم السائل الأمنيوسي.",
      en: "Post-term pregnancy (>= 42 weeks): Urgent fetal surveillance and delivery planning indicated.",
    });
  } else if (gestationalAgeWeeks >= 41) {
    clinicalAlerts.push({
      severity: "warning",
      ar: "اقتراب موعد الولادة المتأخر (Late-term 41 أسبوع): ينبغي متابعة حركة الجنين والفحص السريري بانتظام.",
      en: "Late-term pregnancy (41 weeks): Close fetal monitoring advised.",
    });
  }

  const formattedGestationalAge = {
    ar: `${gestationalAgeWeeks} أسبوع و ${gestationalAgeDays} يوم`,
    en: `${gestationalAgeWeeks} weeks and ${gestationalAgeDays} days`,
  };

  return {
    edd,
    gestationalAgeWeeks,
    gestationalAgeDays,
    totalDays,
    formattedGestationalAge,
    trimester,
    trimesterLabel,
    isPreterm,
    isTerm,
    isPostTerm,
    clinicalAlerts,
  };
}

/**
 * Calculates Estimated Fetal Weight (EFW) using Hadlock multi-parameter formulas.
 */
export function estimateFetalWeight(input: FetalBiometryInput): FetalBiometryResult {
  const { bpdCm, hcCm, acCm, flCm, afiCm } = input;
  const alerts: FetalBiometryResult["alerts"] = [];

  let log10Efw = 0;
  let formulaUsed: FetalBiometryResult["hadlockFormulaUsed"] = "Hadlock2 (AC+FL)";

  if (bpdCm && hcCm && acCm && flCm) {
    // Hadlock 4 (BPD, HC, AC, FL)
    formulaUsed = "Hadlock4 (BPD+HC+AC+FL)";
    log10Efw =
      1.3596 -
      0.00386 * (acCm * flCm) +
      0.0064 * hcCm +
      0.00061 * (bpdCm * acCm) +
      0.0424 * acCm +
      0.174 * flCm;
  } else if (hcCm && acCm && flCm) {
    // Hadlock 3 (HC, AC, FL)
    formulaUsed = "Hadlock3 (HC+AC+FL)";
    log10Efw =
      1.326 -
      0.00326 * (acCm * flCm) +
      0.0107 * hcCm +
      0.0438 * acCm +
      0.158 * flCm;
  } else {
    // Hadlock 2 (AC, FL)
    formulaUsed = "Hadlock2 (AC+FL)";
    log10Efw =
      1.304 +
      0.05281 * acCm +
      0.18 * flCm -
      0.00335 * (acCm * flCm);
  }

  const estimatedFetalWeightGrams = Math.round(Math.pow(10, log10Efw));

  let amnioticFluidAssessment: FetalBiometryResult["amnioticFluidAssessment"] = undefined;
  if (afiCm !== undefined && afiCm !== null) {
    if (afiCm < 5) {
      amnioticFluidAssessment = {
        afiCm,
        status: "oligohydramnios",
        label: { ar: `نقص السائل الأمنيوسي (${afiCm} سم < 5 سم)`, en: `Oligohydramnios (${afiCm} cm < 5 cm)` },
      };
      alerts.push({
        severity: "alert",
        ar: `نقص السائل الأمنيوسي (AFI = ${afiCm} سم): يستدعي فحص سلامة المشيمة والكلى الجنينية وتدفق دوبلر.`,
        en: `Oligohydramnios (AFI = ${afiCm} cm): warrants evaluation of placental and fetal renal function.`,
      });
    } else if (afiCm > 24) {
      amnioticFluidAssessment = {
        afiCm,
        status: "polyhydramnios",
        label: { ar: `زيادة السائل الأمنيوسي (${afiCm} سم > 24 سم)`, en: `Polyhydramnios (${afiCm} cm > 24 cm)` },
      };
      alerts.push({
        severity: "alert",
        ar: `زيادة السائل الأمنيوسي (AFI = ${afiCm} سم): يوصى باستبعاد سكري الحمل والتشوهات الخلقية.`,
        en: `Polyhydramnios (AFI = ${afiCm} cm): screening for gestational diabetes and anomalies recommended.`,
      });
    } else {
      amnioticFluidAssessment = {
        afiCm,
        status: "normal",
        label: { ar: `طبيعي (${afiCm} سم)`, en: `Normal (${afiCm} cm)` },
      };
    }
  }

  return {
    estimatedFetalWeightGrams,
    hadlockFormulaUsed: formulaUsed,
    amnioticFluidAssessment,
    alerts,
  };
}

/**
 * Generates and validates standard Obstetric History notation (TPAL nomenclature).
 */
export function formatObstetricHistory(input: ObstetricHistoryInput): ObstetricHistoryResult {
  const { gravida, termBirths, pretermBirths, abortions, livingChildren } = input;

  const gpalNotation = `G${gravida} P${termBirths}-${pretermBirths}-${abortions}-${livingChildren}`;
  const totalDeliveries = termBirths + pretermBirths;
  const shortNotation = abortions > 0 ? `G${gravida} P${totalDeliveries}+${abortions}` : `G${gravida} P${totalDeliveries}`;

  const isPrimigravida = gravida === 1 && totalDeliveries === 0 && abortions === 0;
  const isMultigravida = gravida > 1;
  const hasPriorPretermRisk = pretermBirths > 0;

  const summaryArParts: string[] = [];
  if (isPrimigravida) {
    summaryArParts.push("حمل بكر (بكرية - Primigravida)");
  } else if (isMultigravida) {
    summaryArParts.push(`متعددة الحمول (حمل ${gravida})`);
  }

  if (hasPriorPretermRisk) {
    summaryArParts.push(`تاريخ ولادة مبكرة سابقة (${pretermBirths}) تستلزم متابعة طول عنق الرحم`);
  }
  if (abortions > 0) {
    summaryArParts.push(`تاريخ إجهاض سابق (${abortions})`);
  }

  const summary = {
    ar: summaryArParts.join("، ") || gpalNotation,
    en: `${isPrimigravida ? "Primigravida" : "Multigravida"}, ${totalDeliveries} deliveries, ${abortions} abortions, ${livingChildren} living`,
  };

  return {
    gpalNotation,
    shortNotation,
    summary,
    isPrimigravida,
    isMultigravida,
    hasPriorPretermRisk,
  };
}
