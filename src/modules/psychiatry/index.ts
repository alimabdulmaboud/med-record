import type { PsychiatryModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const psychiatryModule = {
  id: "psychiatry" as const,
  name: {
    ar: "وحدة الطب النفسي والصحة النفسية",
    en: "Psychiatry",
  },
  description: {
    ar: "مقياس الاكتئاب (PHQ-9) مع نظام تنبيه السلامة الفوري، مقياس القلق (GAD-7)، وفحص الحالة العقلية المنظم (MSE)",
    en: "Depression assessment (PHQ-9) with suicide risk alerts, anxiety scale (GAD-7), and structured Mental Status Examination (MSE)",
  },
  isCore: false,
  settingKey: "psychiatry",
};

export const defaultPsychiatryConfig: PsychiatryModuleConfig = {
  id: "psychiatry",
  enablePhq9: true,
  enableGad7: true,
  enableMse: true,
  requireSuicideSafetyPlanOnItem9: true,
};
