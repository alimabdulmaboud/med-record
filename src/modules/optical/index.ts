import type { OpticalModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const opticalModule = {
  id: "optical" as const,
  name: {
    ar: "وحدة طب وجراحة العيون والبصريات",
    en: "Ophthalmology & Optical",
  },
  description: {
    ar: "قياس الانكسار والنظارات، حاسبة عدسات باطن العين (SRK/T Formula)، ومتابعة ضغط العين وتصحيح سمك القرنية (CCT/IOP)",
    en: "Refraction and spectacles prescription, IOL power calculation (SRK/T), and intraocular pressure monitoring with CCT correction",
  },
  isCore: false,
  settingKey: "optical",
};

export const defaultOpticalConfig: OpticalModuleConfig = {
  id: "optical",
  defaultAConstant: 118.4,
  enableIolCalculator: true,
  enableIopCorrection: true,
};
