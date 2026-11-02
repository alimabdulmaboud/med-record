import type { GeneralModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const generalModule = {
  id: "general" as const,
  name: {
    ar: "وحدة الطب العام والأمراض الباطنية وطب الأسرة",
    en: "General Medicine & Family Practice",
  },
  description: {
    ar: "تقييم مخاطر السكري (ADA Risk Score 2024)، تصنيف الاعتلال الكلوي المزمن (KDIGO Heat Map Staging)، وتصنيف ضغط الدم (ACC/AHA Guidelines)",
    en: "Type 2 Diabetes Risk Score (ADA 2024), CKD staging matrix (KDIGO 2023), and Hypertension classification (ACC/AHA)",
  },
  isCore: false,
  settingKey: "general",
};

export const defaultGeneralConfig: GeneralModuleConfig = {
  id: "general",
  enableAdaDiabetesRisk: true,
  enableCkdStaging: true,
  enableHypertensionClassification: true,
};
