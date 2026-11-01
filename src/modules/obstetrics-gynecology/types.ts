/**
 * Obstetrics & Gynecology (OB/GYN) Domain Types
 * Verified against ACOG (American College of Obstetricians and Gynecologists) & Hadlock et al.
 */

export type Trimester = "first" | "second" | "third" | "post_term";

export interface PregnancyDatingInput {
  lmpDate: string; // ISO date 'YYYY-MM-DD'
  cycleLengthDays?: number; // default: 28 days
  asOfDate?: string; // default: today
}

export interface UltrasoundDatingInput {
  scanDate: string; // ISO date 'YYYY-MM-DD'
  crownRumpLengthMm?: number; // CRL in mm (for 6 - 14 weeks)
  bpdMm?: number; // Biparietal diameter in mm
  flMm?: number; // Femur length in mm
  asOfDate?: string;
}

export interface PregnancyTimelineResult {
  edd: string; // Estimated Date of Delivery 'YYYY-MM-DD'
  gestationalAgeWeeks: number;
  gestationalAgeDays: number;
  totalDays: number;
  formattedGestationalAge: {
    ar: string;
    en: string;
  };
  trimester: Trimester;
  trimesterLabel: {
    ar: string;
    en: string;
  };
  isPreterm: boolean; // < 37 weeks
  isTerm: boolean; // 37 - 41w6d
  isPostTerm: boolean; // >= 42 weeks
  clinicalAlerts: Array<{
    severity: "info" | "warning" | "alert";
    ar: string;
    en: string;
  }>;
}

export interface FetalBiometryInput {
  gestationalAgeWeeks: number;
  bpdCm?: number | null; // Biparietal Diameter in cm
  hcCm?: number | null;  // Head Circumference in cm
  acCm: number;          // Abdominal Circumference in cm (required for Hadlock)
  flCm: number;          // Femur Length in cm (required for Hadlock)
  afiCm?: number | null; // Amniotic Fluid Index in cm
}

export interface FetalBiometryResult {
  estimatedFetalWeightGrams: number;
  hadlockFormulaUsed: "Hadlock4 (BPD+HC+AC+FL)" | "Hadlock3 (HC+AC+FL)" | "Hadlock2 (AC+FL)";
  amnioticFluidAssessment?: {
    afiCm: number;
    status: "oligohydramnios" | "normal" | "polyhydramnios";
    label: {
      ar: string;
      en: string;
    };
  };
  alerts: Array<{
    severity: "info" | "warning" | "alert";
    ar: string;
    en: string;
  }>;
}

export interface ObstetricHistoryInput {
  gravida: number; // Total pregnancies including current
  termBirths: number; // >= 37 weeks
  pretermBirths: number; // 20 - 36w6d
  abortions: number; // < 20 weeks or ectopic
  livingChildren: number;
}

export interface ObstetricHistoryResult {
  gpalNotation: string; // e.g. "G3 P1-1-1-2"
  shortNotation: string; // e.g. "G3 P2"
  summary: {
    ar: string;
    en: string;
  };
  isPrimigravida: boolean;
  isMultigravida: boolean;
  hasPriorPretermRisk: boolean;
}

export interface ObGynModuleConfig {
  id: "obstetrics_gynecology";
  defaultCycleLength: number;
  enableFetalGrowthCharts: boolean;
  enableAntenatalCareChecklists: boolean;
}
