/**
 * Cardiology Specialty Module Domain Types
 * Verified against ESC (European Society of Cardiology) 2020/2021 & ASE/EACVI 2015 Guidelines.
 */

export interface CHA2DS2VAScInput {
  congestiveHeartFailure: boolean;
  hypertension: boolean;
  age: number;
  diabetes: boolean;
  strokeOrTia: boolean;
  vascularDisease: boolean;
  sex: "male" | "female";
}

export interface CHA2DS2VAScResult {
  score: number;
  adjustedScoreWithoutSex: number;
  annualStrokeRiskPercent: number;
  recommendationClass: "none" | "IIa" | "I";
  recommendation: {
    ar: string;
    en: string;
  };
}

export interface HASBLEDInput {
  uncontrolledHypertension: boolean; // SBP > 160 mmHg
  abnormalRenalFunction: boolean;    // Dialysis, transplant, Cr > 2.26 mg/dL (200 µmol/L)
  abnormalLiverFunction: boolean;    // Cirrhosis, Bilirubin > 2x ULN, AST/ALT/ALP > 3x ULN
  strokeHistory: boolean;
  bleedingHistoryOrPredisposition: boolean;
  labileInr: boolean;                // TTR < 60%
  age: number;                       // > 65 years
  antiplateletsOrNsaids: boolean;
  excessiveAlcohol: boolean;         // >= 8 drinks/week
}

export interface HASBLEDResult {
  score: number;
  highBleedingRisk: boolean; // Score >= 3
  clinicalAdvice: {
    ar: string;
    en: string;
  };
}

export type RiskRegion = "low" | "moderate" | "high" | "very_high";

export interface SCORE2Input {
  age: number; // 40 - 89
  sex: "male" | "female";
  isSmoker: boolean;
  systolicBp: number; // mmHg
  nonHdlCholesterolMgDl: number; // mg/dL
  riskRegion?: RiskRegion; // Default: very_high (Egypt & North Africa/Middle East per ESC)
}

export interface SCORE2Result {
  tenYearRiskPercent: number;
  riskCategory: "low_to_moderate" | "high" | "very_high";
  categoryLabel: {
    ar: string;
    en: string;
  };
}

export type ValvularLesionGrade = "none" | "mild" | "moderate" | "severe";

export interface EchoReportInput {
  sex: "male" | "female";
  lvefPercent?: number | null;
  lveddMm?: number | null;
  lvesdMm?: number | null;
  ivsdMm?: number | null;
  lpwdMm?: number | null;
  laDiameterMm?: number | null;
  tapseMm?: number | null;
  mitralRegurgitation?: ValvularLesionGrade | null;
  aorticRegurgitation?: ValvularLesionGrade | null;
  tricuspidRegurgitation?: ValvularLesionGrade | null;
  aorticStenosis?: ValvularLesionGrade | null;
}

export interface EchoReportResult {
  lvefGrade: "normal" | "mildly_abnormal" | "moderately_abnormal" | "severely_abnormal" | "unknown";
  lvefLabel: {
    ar: string;
    en: string;
  };
  lvChamberSize: "normal" | "dilated" | "unknown";
  rvSystolicFunction: "normal" | "reduced" | "unknown";
  findings: Array<{
    category: "lv" | "rv" | "valve" | "general";
    severity: "normal" | "warning" | "alert";
    ar: string;
    en: string;
  }>;
}

export interface CardiologyModuleConfig {
  id: "cardiology";
  defaultRiskRegion: RiskRegion;
  enableEchoReporting: boolean;
  enableRiskScores: boolean;
}
