/**
 * Physiotherapy & Rehabilitation Domain Types
 * Verified against Fairbank & Pynsent 2000 (Oswestry Disability Index - ODI v2.1a),
 * Beaton et al. 2005 (QuickDASH / AAOS), AAOS Joint Motion Standards,
 * and Podsiadlo & Richardson 1991 (Timed Up and Go - TUG).
 */

export interface OdiInput {
  painIntensity: number;       // 0 - 5
  personalCare: number;        // 0 - 5
  lifting: number;             // 0 - 5
  walking: number;             // 0 - 5
  sitting: number;             // 0 - 5
  standing: number;            // 0 - 5
  sleeping: number;            // 0 - 5
  sexLife?: number | null;     // 0 - 5 (Optional, can be omitted)
  socialLife: number;          // 0 - 5
  traveling: number;           // 0 - 5
}

export type OdiSeverityCategory =
  | "minimal"
  | "moderate"
  | "severe"
  | "crippling"
  | "bed_bound";

export interface OdiResult {
  totalPointsEarned: number;
  totalPossiblePoints: number;
  percentageScore: number;     // 0 - 100%
  severityCategory: OdiSeverityCategory;
  severityLabel: {
    ar: string;
    en: string;
  };
  clinicalRecommendation: {
    ar: string;
    en: string;
  };
}

export interface QuickDashInput {
  answers: number[]; // Array of 11 questions, each scored 1 - 5 (at least 10 must be answered)
}

export type QuickDashSeverityCategory =
  | "mild_or_no_disability"
  | "moderate_disability"
  | "severe_disability";

export interface QuickDashResult {
  score: number;               // 0.0 - 100.0
  answeredCount: number;
  isValid: boolean;
  severityCategory: QuickDashSeverityCategory;
  severityLabel: {
    ar: string;
    en: string;
  };
  functionalAdvice: {
    ar: string;
    en: string;
  };
}

export type JointMovementId =
  | "cervical_flexion"
  | "cervical_extension"
  | "cervical_rotation"
  | "cervical_lateral_flexion"
  | "lumbar_flexion"
  | "lumbar_extension"
  | "lumbar_lateral_flexion"
  | "shoulder_flexion"
  | "shoulder_abduction"
  | "shoulder_external_rotation"
  | "shoulder_internal_rotation"
  | "elbow_flexion"
  | "hip_flexion"
  | "hip_abduction"
  | "knee_flexion"
  | "ankle_dorsiflexion"
  | "ankle_plantarflexion";

export interface RomMeasurementInput {
  movementId: JointMovementId;
  measuredDegrees: number;
  side?: "right" | "left" | "bilateral";
}

export type RomLimitationGrade =
  | "normal"
  | "mild_limitation"
  | "moderate_limitation"
  | "severe_limitation";

export interface RomEvaluationResult {
  movementId: JointMovementId;
  movementName: {
    ar: string;
    en: string;
  };
  measuredDegrees: number;
  normativeDegrees: number;
  deficitDegrees: number;
  percentageDeficit: number;
  grade: RomLimitationGrade;
  gradeLabel: {
    ar: string;
    en: string;
  };
}

export type TugRiskCategory =
  | "normal_mobility"
  | "moderate_mobility"
  | "impaired_mobility"
  | "severe_fall_risk";

export interface TugResult {
  seconds: number;
  riskCategory: TugRiskCategory;
  riskLabel: {
    ar: string;
    en: string;
  };
  fallRiskAssessment: {
    ar: string;
    en: string;
  };
  clinicalRecommendation: {
    ar: string;
    en: string;
  };
}

export interface PhysiotherapyModuleConfig {
  id: "physiotherapy";
  enableOdi: boolean;
  enableQuickDash: boolean;
  enableGoniometry: boolean;
  enableTugFallAssessment: boolean;
}
