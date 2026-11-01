/**
 * Psychiatry Domain Types
 * Verified against Kroenke et al. 2001 (PHQ-9), Spitzer et al. 2006 (GAD-7),
 * and APA Psychiatric Evaluation Guidelines (Mental Status Examination).
 */

export interface Phq9Input {
  answers: number[]; // 9 items, each scored 0 - 3
}

export interface Phq9Result {
  totalScore: number; // 0 - 27
  severity: "minimal" | "mild" | "moderate" | "moderately_severe" | "severe";
  severityLabel: {
    ar: string;
    en: string;
  };
  suicideRiskAlert: boolean; // Triggered if question 9 score > 0
  clinicalRecommendation: {
    ar: string;
    en: string;
  };
}

export interface Gad7Input {
  answers: number[]; // 7 items, each scored 0 - 3
}

export interface Gad7Result {
  totalScore: number; // 0 - 21
  severity: "minimal" | "mild" | "moderate" | "severe";
  severityLabel: {
    ar: string;
    en: string;
  };
  clinicalRecommendation: {
    ar: string;
    en: string;
  };
}

export interface MentalStatusExamInput {
  appearance: "well_groomed" | "disheveled" | "unkempt" | "bizarre";
  behavior: "cooperative" | "guarded" | "agitated" | "withdrawn" | "hostile";
  speech: "normal" | "pressured" | "slowed" | "slurred" | "impoverished";
  mood: "euthymic" | "depressed" | "anxious" | "euphoric" | "irritable";
  affect: "congruent" | "blunted" | "flat" | "labile" | "incongruent";
  thoughtProcess: "logical" | "tangential" | "circumstantial" | "flight_of_ideas" | "derailed";
  thoughtContent: "unremarkable" | "delusions" | "obsessions" | "suicidal_ideation" | "homicidal_ideation";
  perception: "normal" | "auditory_hallucinations" | "visual_hallucinations";
  cognition: "oriented_x3" | "partially_disoriented" | "grossly_impaired";
  insightAndJudgment: "good" | "fair" | "poor_impaired";
}

export interface MentalStatusExamResult {
  hasPsychoticFeatures: boolean; // Delusions or hallucinations
  hasAcuteAgitation: boolean;
  hasImpairedInsightOrJudgment: boolean;
  summaryHighlights: Array<{
    severity: "normal" | "warning" | "alert";
    ar: string;
    en: string;
  }>;
}

export interface PsychiatryModuleConfig {
  id: "psychiatry";
  enablePhq9: boolean;
  enableGad7: boolean;
  enableMse: boolean;
  requireSuicideSafetyPlanOnItem9: boolean;
}
