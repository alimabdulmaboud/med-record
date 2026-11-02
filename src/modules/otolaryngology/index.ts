import type { OtolaryngologyModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const otolaryngologyModule = {
  id: "otolaryngology" as const,
  name: {
    ar: "وحدة الأنف والأذن والحنجرة وجراحة الرأس والعنق",
    en: "Otolaryngology (ENT)",
  },
  description: {
    ar: "مخطط قياس السمع النغمي (WHO/ISO Audiometry PTA4)، بروتوكول فحص الدوار الحاد والجلطة الدماغية (HINTS Protocol)، وتصنيف تضخم اللوزتين ومجرى التنفس",
    en: "Pure Tone Audiometry (WHO PTA4), HINTS protocol for Acute Vestibular Syndrome (Stroke vs Neuritis), and Tonsillar/Airway grading",
  },
  isCore: false,
  settingKey: "otolaryngology",
};

export const defaultOtolaryngologyConfig: OtolaryngologyModuleConfig = {
  id: "otolaryngology",
  enableAudiometry: true,
  enableHintsProtocol: true,
  enableTonsilGrading: true,
};
