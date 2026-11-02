import type { PolyclinicModuleConfig } from "./types";

export * from "./types";
export * from "./service";

export const polyclinicModule = {
  id: "polyclinic" as const,
  name: {
    ar: "وحدة مجمع العيادات والتنسيق بين التخصصات",
    en: "Polyclinic Hub & Cross-Specialty Care",
  },
  description: {
    ar: "إدارة الإحالات الطبية الداخلية بين الأقسام، التنسيق المتعدد للتخصصات (MDT Care Plan)، وبروتوكولات التسليم الطبي المعتمدة (JCI Handover Standards)",
    en: "Inter-departmental referrals engine, Multidisciplinary care coordination (MDT), and standardized clinical handover protocols",
  },
  isCore: false,
  settingKey: "polyclinic",
};

export const defaultPolyclinicConfig: PolyclinicModuleConfig = {
  id: "polyclinic",
  enableCrossDepartmentReferrals: true,
  enableMultidisciplinaryPlans: true,
};
