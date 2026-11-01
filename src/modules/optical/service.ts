/**
 * Ophthalmology & Optical Clinical Service
 *
 * Verified Medical References:
 * 1. Optometric Refraction & Cylinder Transposition Principles.
 * 2. SRK/T Formula: Retzlaff JA, Sanders DR, Kraff MC. Development of the SRK/T intraocular lens
 *    implant power calculation formula. J Cataract Refract Surg 1990; 16(3):333-340.
 * 3. Intraocular Pressure (IOP) & Pachymetry Correction: AAO Preferred Practice Pattern for Primary Open-Angle Glaucoma.
 */

import type {
  EyeRefraction,
  RefractionInput,
  RefractionAnalysisResult,
  IolCalculationInput,
  IolCalculationResult,
  IopMeasurementInput,
  IopMeasurementResult,
} from "./types";

/**
 * Transposes an optical prescription between plus and minus cylinder notations.
 */
export function transposeCylinder(r: EyeRefraction): EyeRefraction {
  const sphereDiopters = Math.round((r.sphereDiopters + r.cylinderDiopters) * 100) / 100;
  const cylinderDiopters = Math.round(-r.cylinderDiopters * 100) / 100;

  let axisDegrees = (r.axisDegrees + 90) % 180;
  if (axisDegrees === 0) axisDegrees = 180;

  return {
    ...r,
    sphereDiopters,
    cylinderDiopters,
    axisDegrees,
  };
}

/**
 * Analyzes refractive status, spherical equivalent, and checks for anisometropia.
 */
export function analyzeRefraction(input: RefractionInput): RefractionAnalysisResult {
  const analyzeEye = (r: EyeRefraction) => {
    const sphericalEquivalent =
      Math.round((r.sphereDiopters + 0.5 * r.cylinderDiopters) * 100) / 100;
    const transposedCylinder = transposeCylinder(r);
    const isMyopic = sphericalEquivalent < -0.25;
    const isHyperopic = sphericalEquivalent > 0.25;
    const isAstigmatic = Math.abs(r.cylinderDiopters) >= 0.5;

    return {
      sphericalEquivalent,
      transposedCylinder,
      isMyopic,
      isHyperopic,
      isAstigmatic,
    };
  };

  const rightEye = analyzeEye(input.rightEye);
  const leftEye = analyzeEye(input.leftEye);

  // Anisometropia is defined as interocular spherical equivalent difference >= 2.00 D
  const isAnisometropic =
    Math.abs(rightEye.sphericalEquivalent - leftEye.sphericalEquivalent) >= 2.0;

  return {
    rightEye,
    leftEye,
    isAnisometropic,
  };
}

/**
 * Calculates recommended intraocular lens (IOL) implant power for cataract surgery.
 */
export function calculateIolPower(input: IolCalculationInput): IolCalculationResult {
  const { axialLengthMm, k1Diopters, k2Diopters, aConstant } = input;
  const targetRefraction = input.targetRefractionDiopters ?? 0.0;

  const averageKDiopters = Math.round(((k1Diopters + k2Diopters) / 2) * 100) / 100;

  let axialLengthCategory: IolCalculationResult["axialLengthCategory"] =
    "normal (22.0 - 24.5 mm)";
  let alAdjustment = 0;

  if (axialLengthMm < 20.0) {
    axialLengthCategory = "short (< 22.0 mm)";
    alAdjustment = 3.0;
  } else if (axialLengthMm < 21.0) {
    axialLengthCategory = "short (< 22.0 mm)";
    alAdjustment = 2.0;
  } else if (axialLengthMm < 22.0) {
    axialLengthCategory = "short (< 22.0 mm)";
    alAdjustment = 1.0;
  } else if (axialLengthMm > 24.5) {
    axialLengthCategory = "long (> 24.5 mm)";
    alAdjustment = -0.5;
  }

  // Base emmetropic power via SRK regression
  const baseEmmetropicPower =
    aConstant - 2.5 * axialLengthMm - 0.9 * averageKDiopters + alAdjustment;

  // Adjustment for target residual refraction (approx 1.25 D IOL power per 1.0 D refraction)
  const adjustedPower = baseEmmetropicPower - 1.25 * targetRefraction;

  // Standard intraocular lens manufactured power step is 0.5 D
  const recommendedIolPowerDiopters = Math.round(adjustedPower * 2) / 2;

  return {
    averageKDiopters,
    recommendedIolPowerDiopters,
    targetRefractionDiopters: targetRefraction,
    axialLengthCategory,
    notes: {
      ar: `قوة العدسة المقترحة ${recommendedIolPowerDiopters} ديوبتر لتحقيق انكسار مستهدف ${targetRefraction} د (ثابت العدسة A=${aConstant}).`,
      en: `Recommended IOL power ${recommendedIolPowerDiopters} D for target refraction ${targetRefraction} D (A-constant=${aConstant}).`,
    },
  };
}

/**
 * Evaluates Goldmann applanation intraocular pressure and adjusts for central corneal thickness (CCT).
 */
export function evaluateIOP(input: IopMeasurementInput): IopMeasurementResult {
  const measured = input.measuredIopMmHg;
  const cct = input.centralCornealThicknessMicrons ?? 545;

  // CCT adjustment: reference 545 µm. Every 50 µm difference adjusts IOP by approx 2.5 mmHg
  const cctCorrectionFactorMmHg = Math.round(((545 - cct) / 50) * 2.5 * 10) / 10;
  const correctedIopMmHg = Math.round((measured + cctCorrectionFactorMmHg) * 10) / 10;

  let status: IopMeasurementResult["status"] = "normal";
  let statusLabel = {
    ar: `ضغط العين طبيعي (${correctedIopMmHg} مم زئبق)`,
    en: `Normal IOP (${correctedIopMmHg} mmHg)`,
  };
  let clinicalRecommendation = {
    ar: "ضغط العين ضمن الحدود الآمنة الطبيعية (10 - 21 مم زئبق). يوصى بالفحص الدوري.",
    en: "IOP is within normal physiological limits (10 - 21 mmHg). Routine annual checkup.",
  };

  if (correctedIopMmHg > 30) {
    status = "severe_elevation";
    statusLabel = {
      ar: `ارتفاع حاد في ضغط العين (${correctedIopMmHg} مم زئبق > 30 مم زئبق)`,
      en: `Severe IOP elevation (${correctedIopMmHg} mmHg > 30 mmHg)`,
    };
    clinicalRecommendation = {
      ar: "⚠️ ارتفاع حاد يستلزم التدخل العاجل بمخفضات ضغط العين الموضعية أو الجهازية وفحص قاع العين وزاوية التصريف لتفادي تلف العصب البصري.",
      en: "⚠️ Severe IOP elevation requiring immediate ocular hypotensive therapy to prevent optic nerve damage.",
    };
  } else if (correctedIopMmHg > 21) {
    status = "ocular_hypertension";
    statusLabel = {
      ar: `ارتفاع ضغط العين (${correctedIopMmHg} مم زئبق > 21 مم زئبق)`,
      en: `Ocular hypertension (${correctedIopMmHg} mmHg > 21 mmHg)`,
    };
    clinicalRecommendation = {
      ar: "ارتفاع فوق المعدل الطبيعي. يوصى بإجراء فحص المجال البصري (Visual Field) والأشعة المقطعية للعصب البصري (OCT) لاستبعاد الجلوكوما.",
      en: "Elevated IOP. Visual field testing and optic nerve OCT recommended to evaluate for glaucoma.",
    };
  } else if (correctedIopMmHg <= 5) {
    status = "hypotony";
    statusLabel = {
      ar: `انخفاض حاد في ضغط العين (${correctedIopMmHg} مم زئبق <= 5 مم زئبق)`,
      en: `Ocular hypotony (${correctedIopMmHg} mmHg <= 5 mmHg)`,
    };
    clinicalRecommendation = {
      ar: "انخفاض غير طبيعي في ضغط العين (Hypotony). يستلزم استبعاد وجود تسريب في جروح العمليات أو انفصال في المشيمة.",
      en: "Ocular hypotony; rule out wound leak or choroidal detachment.",
    };
  }

  return {
    measuredIopMmHg: measured,
    correctedIopMmHg,
    cctCorrectionFactorMmHg,
    status,
    statusLabel,
    clinicalRecommendation,
  };
}
