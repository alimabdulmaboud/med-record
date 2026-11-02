/**
 * General Medicine & Family Practice Domain Types
 * Verified against ADA 2024 Standards of Care (Type 2 Diabetes Risk Score),
 * KDIGO 2023 Guidelines for CKD Staging, and ACC/AHA 2017 Hypertension Guidelines.
 */

export interface AdaDiabetesRiskInput {
  ageYears: number;
  sex: "male" | "female";
  gestationalDiabetesHistory?: boolean;
  familyHistoryDiabetes: boolean; // First-degree relative (parent or sibling)
  hypertensionDiagnosed: boolean;
  physicallyActive: boolean;
  weightKg: number;
  heightCm: number;
}

export type AdaRiskCategory = "low_risk" | "high_risk";

export interface AdaDiabetesRiskResult {
  score: number; // 0 to 11
  calculatedBmi: number;
  riskCategory: AdaRiskCategory;
  isHighRisk: boolean;
  riskLabel: {
    ar: string;
    en: string;
  };
  recommendation: {
    ar: string;
    en: string;
  };
}

export type EgfrStage = "G1" | "G2" | "G3a" | "G3b" | "G4" | "G5";
export type UacrStage = "A1" | "A2" | "A3";
export type CkdPrognosisRisk = "low" | "moderate" | "high" | "very_high";

export interface CkdStagingInput {
  egfrMlMin: number;
  uacrMgG: number;
}

export interface CkdStagingResult {
  egfrStage: EgfrStage;
  uacrStage: UacrStage;
  prognosisRisk: CkdPrognosisRisk;
  riskLabel: {
    ar: string;
    en: string;
  };
  monitoringFrequency: {
    ar: string;
    en: string;
  };
  clinicalAdvice: {
    ar: string;
    en: string;
  };
}

export type BloodPressureCategory =
  | "normal"
  | "elevated"
  | "stage_1_hypertension"
  | "stage_2_hypertension"
  | "hypertensive_crisis";

export interface BloodPressureEvaluationResult {
  systolicMmHg: number;
  diastolicMmHg: number;
  category: BloodPressureCategory;
  categoryLabel: {
    ar: string;
    en: string;
  };
  actionAdvice: {
    ar: string;
    en: string;
  };
}

export interface GeneralModuleConfig {
  id: "general";
  enableAdaDiabetesRisk: boolean;
  enableCkdStaging: boolean;
  enableHypertensionClassification: boolean;
}
