import type { ObGynModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const obstetricsGynecologyModule = {
  id: "obstetrics_gynecology" as const,
  name: {
    ar: "وحدة النساء والتوليد",
    en: "Obstetrics & Gynecology",
  },
  description: {
    ar: "متابعة الحمل وتاريخ الولادة المتوقع (Naegele)، قياسات السونار الجنيني وتقدير الوزن (Hadlock)، وتاريخ الولادات (TPAL)",
    en: "Antenatal care tracking, expected due date (Naegele), fetal ultrasound biometry & weight estimation (Hadlock), and obstetric history (TPAL)",
  },
  isCore: false,
  settingKey: "obstetrics_gynecology",
};

export const defaultObGynConfig: ObGynModuleConfig = {
  id: "obstetrics_gynecology",
  defaultCycleLength: 28,
  enableFetalGrowthCharts: true,
  enableAntenatalCareChecklists: true,
};
