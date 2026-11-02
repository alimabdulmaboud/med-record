/**
/**
 * Otolaryngology (ENT - Ear, Nose, Throat) Domain Types
 * Verified against WHO Grades of Hearing Impairment (2021) / ISO 8253-1,
 * and Kattah et al. 2009 (HINTS protocol for Acute Vestibular Syndrome, Stroke).
 */

export interface AudiometryEarInput {
  hz500: number;   // dB HL (-10 to 120)
  hz1000: number;  // dB HL (-10 to 120)
  hz2000: number;  // dB HL (-10 to 120)
  hz4000: number;  // dB HL (-10 to 120)
}

export interface AudiometryExamInput {
  rightEar: AudiometryEarInput;
  leftEar: AudiometryEarInput;
}

export type HearingImpairmentGrade =
  | "normal"
  | "mild"
  | "moderate"
  | "moderately_severe"
  | "severe"
  | "profound"
  | "complete";

export interface EarAudiometryResult {
  pta4Average: number; // 4-frequency pure tone average (0.5, 1, 2, 4 kHz)
  grade: HearingImpairmentGrade;
  gradeLabel: {
    ar: string;
    en: string;
  };
  recommendation: {
    ar: string;
    en: string;
  };
}

export interface AudiometryEvaluationResult {
  right: EarAudiometryResult;
  left: EarAudiometryResult;
  isAsymmetric: boolean;
  asymmetryDifferenceDb: number;
  betterEarPta: number;
  clinicalNote: {
    ar: string;
    en: string;
  };
}

export type HeadImpulseResult = "normal" | "abnormal_corrective_saccade";
export type NystagmusPattern = "unidirectional_horizontal" | "direction_changing_gaze_evoked" | "vertical_or_pure_torsional";
export type TestOfSkewResult = "no_skew" | "skew_deviation_present";

export interface HintsExamInput {
  headImpulse: HeadImpulseResult;
  nystagmus: NystagmusPattern;
  testOfSkew: TestOfSkewResult;
}

export type HintsInterpretation = "central_stroke_suspected" | "peripheral_vestibular_pattern";

export interface HintsEvaluationResult {
  interpretation: HintsInterpretation;
  isStrokeAlert: boolean;
  centralFeaturesIdentified: string[];
  summary: {
    ar: string;
    en: string;
  };
  urgentAction: {
    ar: string;
    en: string;
  };
}

export type TonsilGrade = 0 | 1 | 2 | 3 | 4;

export interface TonsilEvaluationResult {
  grade: TonsilGrade;
  description: {
    ar: string;
    en: string;
  };
  airwayRisk: "low" | "moderate" | "high";
}

export interface OtolaryngologyModuleConfig {
  id: "otolaryngology";
  enableAudiometry: boolean;
  enableHintsProtocol: boolean;
  enableTonsilGrading: boolean;
}
