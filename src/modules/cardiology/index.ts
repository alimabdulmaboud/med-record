import type { CardiologyModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const cardiologyModule = {
  id: "cardiology" as const,
  name: {
    ar: "وحدة أمراض القلب والأوعية الدموية",
    en: "Cardiology",
  },
  description: {
    ar: "حواسب الخطورة القلبية (SCORE2, CHA₂DS₂-VASc, HAS-BLED)، وقالب تقرير الإيكو المنظم ومتابعة الضغط والشرايين",
    en: "Cardiovascular risk calculators (SCORE2, CHA₂DS₂-VASc, HAS-BLED), structured echocardiography reporting, and hypertension monitoring",
  },
  isCore: false,
  settingKey: "cardiology",
};

export const defaultCardiologyConfig: CardiologyModuleConfig = {
  id: "cardiology",
  defaultRiskRegion: "very_high",
  enableEchoReporting: true,
  enableRiskScores: true,
};
