import type { DermatologyModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const dermatologyModule = {
  id: "dermatology" as const,
  name: {
    ar: "وحدة الأمراض الجلدية والتجميل",
    en: "Dermatology",
  },
  description: {
    ar: "مقياس شدة الصدفية (PASI)، مؤشر جودة الحياة (DLQI)، وبروتوكول المتابعة المخبرية لعلاج الإيزوتريتينوين والجرعة التراكمية",
    en: "Psoriasis Area & Severity Index (PASI), Dermatology Life Quality Index (DLQI), and isotretinoin cumulative dose safety protocol",
  },
  isCore: false,
  settingKey: "dermatology",
};

export const defaultDermatologyConfig: DermatologyModuleConfig = {
  id: "dermatology",
  enablePasiCalculator: true,
  enableDlqiCalculator: true,
  enableIsotretinoinSafetyProtocol: true,
};
