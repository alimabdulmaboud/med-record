/**
 * Physiotherapy & Rehabilitation Clinical Service
 * Verified against Fairbank & Pynsent 2000 (Oswestry Disability Index - ODI v2.1a),
 * Beaton et al. 2005 (QuickDASH / AAOS), AAOS Joint Motion Standards,
 * and Podsiadlo & Richardson 1991 (Timed Up and Go - TUG).
 */

import {
  OdiInput,
  OdiResult,
  OdiSeverityCategory,
  QuickDashInput,
  QuickDashResult,
  QuickDashSeverityCategory,
  JointMovementId,
  RomMeasurementInput,
  RomEvaluationResult,
  RomLimitationGrade,
  TugResult,
  TugRiskCategory,
} from "./types";

/**
 * Standard AAOS (American Academy of Orthopaedic Surgeons) Normative ROM reference table.
 */
export const AAOS_ROM_NORMS: Record<
  JointMovementId,
  { nameAr: string; nameEn: string; normalDegrees: number }
> = {
  cervical_flexion: { nameAr: "ثني الرقبة للأمام", nameEn: "Cervical Flexion", normalDegrees: 50 },
  cervical_extension: { nameAr: "بسط الرقبة للخلف", nameEn: "Cervical Extension", normalDegrees: 60 },
  cervical_rotation: { nameAr: "دوران الرقبة جانباً", nameEn: "Cervical Rotation", normalDegrees: 80 },
  cervical_lateral_flexion: { nameAr: "الميلان الجانبي للرقبة", nameEn: "Cervical Lateral Flexion", normalDegrees: 45 },
  lumbar_flexion: { nameAr: "ثني الجذع والفقرات القطنية", nameEn: "Lumbar Flexion", normalDegrees: 60 },
  lumbar_extension: { nameAr: "بسط الفقرات القطنية للخلف", nameEn: "Lumbar Extension", normalDegrees: 25 },
  lumbar_lateral_flexion: { nameAr: "الميلان الجانبي للجذع", nameEn: "Lumbar Lateral Flexion", normalDegrees: 25 },
  shoulder_flexion: { nameAr: "ثني الكتف للأعلى", nameEn: "Shoulder Flexion", normalDegrees: 180 },
  shoulder_abduction: { nameAr: "تبعيد الكتف جانبياً", nameEn: "Shoulder Abduction", normalDegrees: 180 },
  shoulder_external_rotation: { nameAr: "الدوران الخارجي للكتف", nameEn: "Shoulder External Rotation", normalDegrees: 90 },
  shoulder_internal_rotation: { nameAr: "الدوران الداخلي للكتف", nameEn: "Shoulder Internal Rotation", normalDegrees: 70 },
  elbow_flexion: { nameAr: "ثني الكوع", nameEn: "Elbow Flexion", normalDegrees: 145 },
  hip_flexion: { nameAr: "ثني مفصل الفخذ", nameEn: "Hip Flexion", normalDegrees: 120 },
  hip_abduction: { nameAr: "تبعيد الفخذ جانبياً", nameEn: "Hip Abduction", normalDegrees: 45 },
  knee_flexion: { nameAr: "ثني مفصل الركبة", nameEn: "Knee Flexion", normalDegrees: 135 },
  ankle_dorsiflexion: { nameAr: "العطف الظهري للقدم للأعلى", nameEn: "Ankle Dorsiflexion", normalDegrees: 20 },
  ankle_plantarflexion: { nameAr: "العطف الأخمصي للقدم للأسفل", nameEn: "Ankle Plantarflexion", normalDegrees: 50 },
};

/**
 * Calculates Oswestry Disability Index (ODI v2.1a) for Low Back Pain.
 * Verified against Fairbank & Pynsent 2000.
 */
export function calculateODI(input: OdiInput): OdiResult {
  const sections = [
    input.painIntensity,
    input.personalCare,
    input.lifting,
    input.walking,
    input.sitting,
    input.standing,
    input.sleeping,
    input.socialLife,
    input.traveling,
  ];

  // Optional sex life section
  if (input.sexLife !== undefined && input.sexLife !== null) {
    sections.push(input.sexLife);
  }

  // Validate range 0 - 5
  for (const val of sections) {
    if (val < 0 || val > 5 || !Number.isInteger(val)) {
      throw new Error(`Invalid ODI section score: ${val}. Each section must be an integer between 0 and 5.`);
    }
  }

  const totalPointsEarned = sections.reduce((acc, curr) => acc + curr, 0);
  const totalPossiblePoints = sections.length * 5;
  const percentageScore = Math.round((totalPointsEarned / totalPossiblePoints) * 100);

  let severityCategory: OdiSeverityCategory = "minimal";
  let labelAr = "عجز طفيف (0-20%)";
  let labelEn = "Minimal disability (0-20%)";
  let recAr = "المريض قادر على التعامل مع معظم الأنشطة اليومية؛ يُنصح بتمارين التقوية والإرشادات الوقائية للظهر.";
  let recEn = "Patient can cope with most activities of daily living; core strengthening and back ergonomics advised.";

  if (percentageScore >= 81) {
    severityCategory = "bed_bound";
    labelAr = "عجز مقعد / طريح الفراش (81-100%)";
    labelEn = "Bed-bound or exaggerating symptoms (81-100%)";
    recAr = "عجز حركي تام؛ يتطلب تدخلاً جراحياً فورياً أو فحصاً عصبياً دقيقاً لنفي انضغاط الحبل الشوكي.";
    recEn = "Severe total disability or symptom magnification; urgent neurosurgical evaluation indicated.";
  } else if (percentageScore >= 61) {
    severityCategory = "crippling";
    labelAr = "عجز حاد مقعد (61-80%)";
    labelEn = "Crippling back pain (61-80%)";
    recAr = "الألم يعيق جميع جوانب حياة المريض اليومية؛ يتطلب خطة علاج تحفظي مكثفة وتدخل دوائي متخصص.";
    recEn = "Back pain impinges on all aspects of life; intensive multimodal rehabilitation required.";
  } else if (percentageScore >= 41) {
    severityCategory = "severe";
    labelAr = "عجز شديد (41-60%)";
    labelEn = "Severe disability (41-60%)";
    recAr = "الألم يؤثر بشكل كبير على أنشطة الحياة اليومية؛ يلزم فحص رنين مغناطيسي MRI وبرنامج تأهيل حركي منتظم.";
    recEn = "Pain significantly limits daily living; MRI investigation and structured physiotherapy indicated.";
  } else if (percentageScore >= 21) {
    severityCategory = "moderate";
    labelAr = "عجز متوسط (21-40%)";
    labelEn = "Moderate disability (21-40%)";
    recAr = "صعوبة وألم عند الجلوس والوقوف والرفع؛ يتطلب علاج طبيعي وتمارين تصحيح القوام ووسائل تخفيف الألم.";
    recEn = "Pain and difficulty with sitting, standing and lifting; active physiotherapy program advised.";
  }

  return {
    totalPointsEarned,
    totalPossiblePoints,
    percentageScore,
    severityCategory,
    severityLabel: { ar: labelAr, en: labelEn },
    clinicalRecommendation: { ar: recAr, en: recEn },
  };
}

/**
 * Calculates QuickDASH (Disabilities of the Arm, Shoulder and Hand).
 * Verified against Beaton et al. 2005.
 * Formula: QuickDASH Score = [((sum of n responses / n) - 1) * 25] where n >= 10.
 */
export function calculateQuickDASH(input: QuickDashInput): QuickDashResult {
  const validAnswers = (input.answers || []).filter(
    (a) => typeof a === "number" && a >= 1 && a <= 5 && Number.isInteger(a)
  );

  if (validAnswers.length < 10) {
    throw new Error(
      `QuickDASH requires at least 10 answered questions out of 11. Received ${validAnswers.length} valid answers.`
    );
  }

  const sum = validAnswers.reduce((acc, curr) => acc + curr, 0);
  const n = validAnswers.length;
  const rawScore = ((sum / n) - 1) * 25;
  const score = Math.round(rawScore * 10) / 10; // Round to 1 decimal place

  let severityCategory: QuickDashSeverityCategory = "mild_or_no_disability";
  let labelAr = "عجز طفيف أو أداء طبيعي للطرف العلوي";
  let labelEn = "Mild or no functional impairment";
  let adviceAr = "أداء وظيفي جيد للطرف العلوي؛ يوصى بمتابعة تمارين المرونة وتجنب الإجهاد المتكرر.";
  let adviceEn = "Good upper extremity function; maintain flexibility and avoid repetitive strain.";

  if (score > 40) {
    severityCategory = "severe_disability";
    labelAr = "عجز وظيفي شديد للطرف العلوي";
    labelEn = "Severe functional disability of the upper extremity";
    adviceAr = "قصور وظيفي حاد؛ يلزم تقييم عضلي مفصلي شامل وتعديل الأنشطة المهنية وجلسات علاج تأهيلي.";
    adviceEn = "Severe functional limitation; comprehensive musculoskeletal evaluation and intensive rehabilitation required.";
  } else if (score >= 20) {
    severityCategory = "moderate_disability";
    labelAr = "عجز وظيفي متوسط للطرف العلوي";
    labelEn = "Moderate functional disability of the upper extremity";
    adviceAr = "صعوبة في أداء الأنشطة اليدوية الشاقة؛ يوصى بتمارين تقوية العضلات واستخدام جبائر أو دعامات مؤقتة.";
    adviceEn = "Difficulty with heavier arm tasks; strengthening and ergonomic modifications advised.";
  }

  return {
    score,
    answeredCount: n,
    isValid: true,
    severityCategory,
    severityLabel: { ar: labelAr, en: labelEn },
    functionalAdvice: { ar: adviceAr, en: adviceEn },
  };
}

/**
 * Evaluates Goniometric Joint Range of Motion (ROM) against AAOS Normative Standards.
 */
export function evaluateRangeOfMotion(input: RomMeasurementInput): RomEvaluationResult {
  const norm = AAOS_ROM_NORMS[input.movementId];
  if (!norm) {
    throw new Error(`Unknown joint movement ID: ${input.movementId}`);
  }

  const normativeDegrees = norm.normalDegrees;
  const measuredDegrees = Math.max(0, input.measuredDegrees);
  const deficitDegrees = Math.max(0, normativeDegrees - measuredDegrees);
  const percentageDeficit = Math.min(
    100,
    Math.round((deficitDegrees / normativeDegrees) * 100)
  );

  let grade: RomLimitationGrade = "normal";
  let gradeAr = "مدى حركي طبيعي أو شبه كامل";
  let gradeEn = "Normal or full range of motion";

  if (percentageDeficit > 50) {
    grade = "severe_limitation";
    gradeAr = "محدودية حركة شديدة (عجز > 50%)";
    gradeEn = "Severe limitation (> 50% deficit)";
  } else if (percentageDeficit >= 26) {
    grade = "moderate_limitation";
    gradeAr = "محدودية حركة متوسطة (عجز 26-50%)";
    gradeEn = "Moderate limitation (26-50% deficit)";
  } else if (percentageDeficit >= 11) {
    grade = "mild_limitation";
    gradeAr = "محدودية حركة طفيفة (عجز 11-25%)";
    gradeEn = "Mild limitation (11-25% deficit)";
  }

  return {
    movementId: input.movementId,
    movementName: { ar: norm.nameAr, en: norm.nameEn },
    measuredDegrees,
    normativeDegrees,
    deficitDegrees,
    percentageDeficit,
    grade,
    gradeLabel: { ar: gradeAr, en: gradeEn },
  };
}

/**
 * Evaluates Timed Up and Go (TUG) mobility & fall risk test.
 * Verified against Podsiadlo & Richardson 1991.
 */
export function evaluateTUG(seconds: number): TugResult {
  if (seconds <= 0 || isNaN(seconds)) {
    throw new Error("TUG time must be a positive number of seconds.");
  }

  let riskCategory: TugRiskCategory = "normal_mobility";
  let labelAr = "حركة طبيعية ومستقلة تماماً";
  let labelEn = "Normal, freely mobile";
  let fallAssessmentAr = "خطر سقوط منخفض جداً (< 10 ثوانٍ)";
  let fallAssessmentEn = "Very low fall risk (< 10 seconds)";
  let recAr = "المريض يتمتع بتوازن وقوة عضلية ممتازة، لا يتطلب وسائل مساعدة على المشي.";
  let recEn = "Excellent dynamic balance and muscle strength; no gait assistance needed.";

  if (seconds > 30) {
    riskCategory = "severe_fall_risk";
    labelAr = "عجز حركي شديد وخطر سقوط حرج";
    labelEn = "Severe mobility impairment and high fall risk";
    fallAssessmentAr = "خطر سقوط حاد ومرتفع جداً (> 30 ثانية)";
    fallAssessmentEn = "Very high fall risk (> 30 seconds)";
    recAr = "عجز توازني حرج؛ يلزم الالتزام بكرسي متحرك أو مشاية مدعمة مع إشراف ومراقبة مستمرة لتفادي السقوط.";
    recEn = "Critical balance deficit; constant supervision and walker/wheelchair support required.";
  } else if (seconds > 20) {
    riskCategory = "impaired_mobility";
    labelAr = "حركة مقيدة وخطر سقوط مرتفع";
    labelEn = "Impaired mobility and elevated fall risk";
    fallAssessmentAr = "خطر سقوط مرتفع (20 - 30 ثانية)";
    fallAssessmentEn = "Elevated fall risk (20 - 30 seconds)";
    recAr = "توازن ديناميكي ضعيف؛ يوصى باستخدام عكاز أو مشاية، مع برنامج لتقوية عضلات الطرف السفلي والاتزان.";
    recEn = "Impaired dynamic balance; assistive walking aid recommended with lower-limb strengthening.";
  } else if (seconds >= 10) {
    riskCategory = "moderate_mobility";
    labelAr = "حركة مقبولة مع خطر سقوط متوسط";
    labelEn = "Good mobility, mild-to-moderate fall risk";
    fallAssessmentAr = "خطر سقوط معتدل (10 - 20 ثانية)";
    fallAssessmentEn = "Moderate fall risk (10 - 20 seconds)";
    recAr = "المريض مستقل بالمشي؛ يوصى بتمارين التوازن لكبار السن وتمارين المرونة والمشي اليومي.";
    recEn = "Independent mobility; balance retraining and daily ambulation program recommended.";
  }

  return {
    seconds: Math.round(seconds * 10) / 10,
    riskCategory,
    riskLabel: { ar: labelAr, en: labelEn },
    fallRiskAssessment: { ar: fallAssessmentAr, en: fallAssessmentEn },
    clinicalRecommendation: { ar: recAr, en: recEn },
  };
}
