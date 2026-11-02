import type { PhysiotherapyModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const physiotherapyModule = {
  id: "physiotherapy" as const,
  name: {
    ar: "وحدة العلاج الطبيعي والتأهيل الحركي",
    en: "Physiotherapy & Rehabilitation",
  },
  description: {
    ar: "مقياس عجز الظهر والفقرات (ODI)، تقييم وظائف الطرف العلوي (QuickDASH)، فحص المدى الحركي للمفاصل (AAOS ROM)، ومقياس خطر السقوط (TUG Test)",
    en: "Oswestry Disability Index (ODI), Upper Extremity QuickDASH, AAOS Joint Range of Motion goniometry, and Timed Up & Go (TUG) fall assessment",
  },
  isCore: false,
  settingKey: "physiotherapy",
};

export const defaultPhysiotherapyConfig: PhysiotherapyModuleConfig = {
  id: "physiotherapy",
  enableOdi: true,
  enableQuickDash: true,
  enableGoniometry: true,
  enableTugFallAssessment: true,
};
