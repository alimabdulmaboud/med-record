import type { DentalModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const dentalModule = {
  id: "dental" as const,
  name: {
    ar: "وحدة طب وجراحة الأسنان",
    en: "Dental",
  },
  description: {
    ar: "مخطط الأسنان التفاعلي (FDI/ISO 3950)، مؤشر تسوس الأسنان (WHO DMFT)، وفحص اللثة الدوري (BSP BPE)",
    en: "Interactive tooth charting (FDI/ISO 3950), WHO DMFT caries index, and Basic Periodontal Examination (BSP BPE)",
  },
  isCore: false,
  settingKey: "dental",
};

export const defaultDentalConfig: DentalModuleConfig = {
  id: "dental",
  numberingSystem: "FDI",
  enableBpeCharting: true,
  enableDmftTracking: true,
};
