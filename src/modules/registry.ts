import { coreModule } from "./core";
import { pediatricsModule } from "./pediatrics";
import { nutritionModule } from "./nutrition";
import { cardiologyModule } from "./cardiology";
import { obstetricsGynecologyModule } from "./obstetrics-gynecology";
import { dermatologyModule } from "./dermatology";
import { dentalModule } from "./dental";
import { psychiatryModule } from "./psychiatry";
import { opticalModule } from "./optical";
import { physiotherapyModule } from "./physiotherapy";
import { otolaryngologyModule } from "./otolaryngology";
import { generalModule } from "./general";
import { polyclinicModule } from "./polyclinic";

export type ModuleId =
  | "core"
  | "pediatrics"
  | "nutrition"
  | "cardiology"
  | "obstetrics_gynecology"
  | "dermatology"
  | "dental"
  | "psychiatry"
  | "optical"
  | "physiotherapy"
  | "otolaryngology"
  | "general"
  | "polyclinic";

export interface SpecialtyModule {
  id: ModuleId;
  name: {
    ar: string;
    en: string;
  };
  description: {
    ar: string;
    en: string;
  };
  isCore: boolean;
  settingKey: string | null;
}

/**
 * Registry of all available specialty modules in Med SaaS.
 * Core is always present; specialty modules are enabled per clinic.
 */
export const MODULE_REGISTRY: Record<ModuleId, SpecialtyModule> = {
  core: coreModule,
  pediatrics: pediatricsModule,
  nutrition: nutritionModule,
  cardiology: cardiologyModule,
  obstetrics_gynecology: obstetricsGynecologyModule,
  dermatology: dermatologyModule,
  dental: dentalModule,
  psychiatry: psychiatryModule,
  optical: opticalModule,
  physiotherapy: physiotherapyModule,
  otolaryngology: otolaryngologyModule,
  general: generalModule,
  polyclinic: polyclinicModule,
};

/**
 * Returns an array of all registered modules.
 */
export function getAllModules(): SpecialtyModule[] {
  return Object.values(MODULE_REGISTRY);
}

/**
 * Get module by ID.
 */
export function getModuleById(id: ModuleId): SpecialtyModule | undefined {
  return MODULE_REGISTRY[id];
}

/**
 * Checks whether a module is enabled for a clinic given its enabled_modules array.
 * Core is ALWAYS enabled regardless of clinic settings.
 */
export function isModuleEnabled(
  moduleId: ModuleId,
  enabledModuleIds: string[] = []
): boolean {
  if (moduleId === "core") {
    return true;
  }
  return enabledModuleIds.includes(moduleId);
}

/**
 * Returns all active modules for a clinic.
 */
export function getActiveModulesForClinic(
  enabledModuleIds: string[] = []
): SpecialtyModule[] {
  return getAllModules().filter((mod) =>
    isModuleEnabled(mod.id, enabledModuleIds)
  );
}
