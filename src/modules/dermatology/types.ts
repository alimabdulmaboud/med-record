/**
 * Dermatology Domain Types
 * Verified against European S3-Guideline, BAD (British Association of Dermatologists),
 * Fredriksson & Pettersson 1978 (PASI), and Finlay & Khan 1994 (DLQI).
 */

export interface PasiRegionInput {
  areaScore: number; // 0 (0%), 1 (1-9%), 2 (10-29%), 3 (30-49%), 4 (50-69%), 5 (70-89%), 6 (90-100%)
  erythema: number; // 0-4 (none, mild, moderate, severe, very severe)
  induration: number; // 0-4 (thickness)
  desquamation: number; // 0-4 (scaling)
}

export interface PasiInput {
  head: PasiRegionInput;
  upperExtremities: PasiRegionInput;
  trunk: PasiRegionInput;
  lowerExtremities: PasiRegionInput;
}

export interface PasiResult {
  totalScore: number; // 0.0 - 72.0
  severity: "mild" | "moderate_to_severe";
  severityLabel: {
    ar: string;
    en: string;
  };
  subScores: {
    head: number;
    upperExtremities: number;
    trunk: number;
    lowerExtremities: number;
  };
  systemicTherapyCandidate: boolean; // PASI >= 10
}

export interface DlqiInput {
  answers: number[]; // 10 questions, each scored 0-3
}

export interface DlqiResult {
  totalScore: number; // 0 - 30
  effectBand: "no_effect" | "small" | "moderate" | "very_large" | "extremely_large";
  effectLabel: {
    ar: string;
    en: string;
  };
}

export interface IsotretinoinSafetyInput {
  weightKg: number;
  cumulativeDoseMgSoFar: number;
  currentDailyDoseMg: number;
  courseDurationDays: number;
  isFemaleOfChildbearingPotential: boolean;
  pregnancyTestNegative?: boolean | null;
  altUPerL?: number | null; // Normal ~ 7-56 U/L
  astUPerL?: number | null; // Normal ~ 10-40 U/L
  triglyceridesMgDl?: number | null; // Normal < 150 mg/dL
}

export interface IsotretinoinSafetyResult {
  currentCumulativeDoseMgKg: number;
  projectedCumulativeDoseMgKg: number;
  targetDoseRangeMg: {
    min120MgKg: number;
    max150MgKg: number;
  };
  completionPercentage: number; // toward 120 mg/kg minimum
  targetReached: boolean;
  canDispense: boolean;
  safetyAlerts: Array<{
    severity: "info" | "warning" | "alert";
    ar: string;
    en: string;
  }>;
}

export interface DermatologyModuleConfig {
  id: "dermatology";
  enablePasiCalculator: boolean;
  enableDlqiCalculator: boolean;
  enableIsotretinoinSafetyProtocol: boolean;
}
