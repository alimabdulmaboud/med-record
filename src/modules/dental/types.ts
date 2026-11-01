/**
 * Dental Domain Types
 * Verified against FDI World Dental Federation (ISO 3950), WHO Oral Health Surveys (DMFT),
 * and British Society of Periodontology (BSP 2016/2019 BPE guidelines).
 */

export type ToothSurface = "O" | "M" | "D" | "B" | "L"; // Occlusal/Incisal, Mesial, Distal, Buccal/Labial, Lingual/Palatal

export type ToothClinicalStatus =
  | "sound"
  | "decayed"
  | "filled"
  | "missing"
  | "crown"
  | "root_canal"
  | "implant"
  | "indicated_for_extraction";

export interface ToothRecord {
  fdiNumber: number; // e.g. 11-48 for permanent, 51-85 for deciduous
  isDeciduous: boolean;
  status: ToothClinicalStatus;
  surfacesInvolved?: ToothSurface[];
  notes?: string;
}

export interface DmftCalculationInput {
  teeth: ToothRecord[];
}

export interface DmftCalculationResult {
  decayedCount: number;
  missingCount: number;
  filledCount: number;
  totalDmftScore: number; // D + M + F (0 - 32)
  whoSeverityTier: "very_low" | "low" | "moderate" | "high" | "very_high";
  severityLabel: {
    ar: string;
    en: string;
  };
  restorationRatioPercent: number; // Filled / (Decayed + Filled) * 100
}

export type BpeCode = "0" | "1" | "2" | "3" | "4" | "*";

export interface BpeInput {
  upperRight: BpeCode;  // Sextant UR: 17 - 14
  upperAnterior: BpeCode; // Sextant UA: 13 - 23
  upperLeft: BpeCode;   // Sextant UL: 24 - 27
  lowerLeft: BpeCode;   // Sextant LL: 37 - 34
  lowerAnterior: BpeCode; // Sextant LA: 33 - 43
  lowerRight: BpeCode;  // Sextant LR: 44 - 47
}

export interface BpeResult {
  maxCode: BpeCode;
  hasFurcationOrMucogingivalDefect: boolean; // true if '*' present
  bspGuidance: {
    diagnosisTier: "healthy" | "gingivitis" | "mild_to_moderate_periodontitis" | "severe_periodontitis";
    managementPlanAr: string;
    managementPlanEn: string;
  };
  requiresFullMouthPeriodontalCharting: boolean; // Code 4 or *
}

export interface DentalModuleConfig {
  id: "dental";
  numberingSystem: "FDI" | "Universal";
  enableBpeCharting: boolean;
  enableDmftTracking: boolean;
}
