/**
 * Ophthalmology & Optical Domain Types
 * Verified against AAO (American Academy of Ophthalmology) Guidelines,
 * Retzlaff et al. 1990 (SRK/T Formula), and standard Optometric Refraction Principles.
 */

export interface EyeRefraction {
  sphereDiopters: number; // e.g. -2.50, +1.75
  cylinderDiopters: number; // e.g. -1.00, +1.00
  axisDegrees: number; // 1 - 180
  addNearDiopters?: number | null; // e.g. +2.00
  visualAcuity?: string | null; // e.g. "6/6", "20/20"
}

export interface RefractionInput {
  rightEye: EyeRefraction; // OD (Oculus Dexter)
  leftEye: EyeRefraction;  // OS (Oculus Sinister)
  pupillaryDistanceMm?: number | null; // PD in mm
}

export interface RefractionAnalysisResult {
  rightEye: {
    sphericalEquivalent: number;
    transposedCylinder: EyeRefraction;
    isMyopic: boolean;
    isHyperopic: boolean;
    isAstigmatic: boolean;
  };
  leftEye: {
    sphericalEquivalent: number;
    transposedCylinder: EyeRefraction;
    isMyopic: boolean;
    isHyperopic: boolean;
    isAstigmatic: boolean;
  };
  isAnisometropic: boolean; // Difference in spherical equivalent >= 2.0 D
}

export interface IolCalculationInput {
  axialLengthMm: number; // AL (e.g. 23.5 mm)
  k1Diopters: number; // Corneal curvature (e.g. 43.5 D)
  k2Diopters: number; // Corneal curvature (e.g. 44.0 D)
  aConstant: number; // IOL A-constant (e.g. 118.4)
  targetRefractionDiopters?: number; // Default 0.0 D (emmetropia)
}

export interface IolCalculationResult {
  averageKDiopters: number;
  recommendedIolPowerDiopters: number; // Rounded to 0.5 D standard steps
  targetRefractionDiopters: number;
  axialLengthCategory: "short (< 22.0 mm)" | "normal (22.0 - 24.5 mm)" | "long (> 24.5 mm)";
  notes: {
    ar: string;
    en: string;
  };
}

export interface IopMeasurementInput {
  measuredIopMmHg: number; // Goldmann applanation tonometry
  centralCornealThicknessMicrons?: number | null; // CCT in µm (normal ~ 545 µm)
}

export interface IopMeasurementResult {
  measuredIopMmHg: number;
  correctedIopMmHg: number;
  cctCorrectionFactorMmHg: number;
  status: "normal" | "ocular_hypertension" | "severe_elevation" | "hypotony";
  statusLabel: {
    ar: string;
    en: string;
  };
  clinicalRecommendation: {
    ar: string;
    en: string;
  };
}

export interface OpticalModuleConfig {
  id: "optical";
  defaultAConstant: number;
  enableIolCalculator: boolean;
  enableIopCorrection: boolean;
}
