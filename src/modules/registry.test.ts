import { describe, it, expect } from "vitest";
import {
  getAllModules,
  getModuleById,
  isModuleEnabled,
  getActiveModulesForClinic,
} from "./registry";

describe("Module Registry", () => {
  it("registers modules including core, pediatrics, nutrition, cardiology, obstetrics_gynecology, dermatology, dental, psychiatry, optical", () => {
    const modules = getAllModules();
    expect(modules).toHaveLength(9);
    const ids = modules.map((m) => m.id);
    expect(ids).toContain("core");
    expect(ids).toContain("pediatrics");
    expect(ids).toContain("nutrition");
    expect(ids).toContain("cardiology");
    expect(ids).toContain("obstetrics_gynecology");
    expect(ids).toContain("dermatology");
    expect(ids).toContain("dental");
    expect(ids).toContain("psychiatry");
    expect(ids).toContain("optical");
  });

  it("identifies core module as always enabled", () => {
    expect(isModuleEnabled("core", [])).toBe(true);
    expect(isModuleEnabled("core", ["pediatrics"])).toBe(true);
  });

  it("checks optional specialty module activation based on clinic settings", () => {
    expect(isModuleEnabled("pediatrics", [])).toBe(false);
    expect(isModuleEnabled("pediatrics", ["pediatrics"])).toBe(true);
    expect(isModuleEnabled("nutrition", ["pediatrics"])).toBe(false);
    expect(isModuleEnabled("nutrition", ["nutrition"])).toBe(true);
  });

  it("returns active modules list for a clinic correctly", () => {
    // Clinic with only core
    const clinicNone = getActiveModulesForClinic([]);
    expect(clinicNone.map((m) => m.id)).toEqual(["core"]);

    // Pediatrics clinic
    const clinicPeds = getActiveModulesForClinic(["pediatrics"]);
    expect(clinicPeds.map((m) => m.id)).toEqual(["core", "pediatrics"]);

    // Clinic with cardiology
    const clinicCardio = getActiveModulesForClinic(["cardiology"]);
    expect(clinicCardio.map((m) => m.id)).toEqual(["core", "cardiology"]);

    // Clinic with OB/GYN
    const clinicObGyn = getActiveModulesForClinic(["obstetrics_gynecology"]);
    expect(clinicObGyn.map((m) => m.id)).toEqual(["core", "obstetrics_gynecology"]);

    // Clinic with Dermatology
    const clinicDerma = getActiveModulesForClinic(["dermatology"]);
    expect(clinicDerma.map((m) => m.id)).toEqual(["core", "dermatology"]);

    // Clinic with Dental
    const clinicDental = getActiveModulesForClinic(["dental"]);
    expect(clinicDental.map((m) => m.id)).toEqual(["core", "dental"]);

    // Clinic with Psychiatry
    const clinicPsych = getActiveModulesForClinic(["psychiatry"]);
    expect(clinicPsych.map((m) => m.id)).toEqual(["core", "psychiatry"]);

    // Clinic with Optical
    const clinicOpt = getActiveModulesForClinic(["optical"]);
    expect(clinicOpt.map((m) => m.id)).toEqual(["core", "optical"]);

    // Clinic with both pediatrics and nutrition
    const clinicBoth = getActiveModulesForClinic(["pediatrics", "nutrition"]);
    expect(clinicBoth.map((m) => m.id)).toEqual(["core", "pediatrics", "nutrition"]);
  });

  it("finds module by id", () => {
    const peds = getModuleById("pediatrics");
    expect(peds).toBeDefined();
    expect(peds?.name.ar).toBe("وحدة طب الأطفال");

    const cardio = getModuleById("cardiology");
    expect(cardio).toBeDefined();
    expect(cardio?.name.ar).toBe("وحدة أمراض القلب والأوعية الدموية");

    const obgyn = getModuleById("obstetrics_gynecology");
    expect(obgyn).toBeDefined();
    expect(obgyn?.name.ar).toBe("وحدة النساء والتوليد");

    const derma = getModuleById("dermatology");
    expect(derma).toBeDefined();
    expect(derma?.name.ar).toBe("وحدة الأمراض الجلدية والتجميل");

    const dental = getModuleById("dental");
    expect(dental).toBeDefined();
    expect(dental?.name.ar).toBe("وحدة طب وجراحة الأسنان");

    const psych = getModuleById("psychiatry");
    expect(psych).toBeDefined();
    expect(psych?.name.ar).toBe("وحدة الطب النفسي والصحة النفسية");

    const opt = getModuleById("optical");
    expect(opt).toBeDefined();
    expect(opt?.name.ar).toBe("وحدة طب وجراحة العيون والبصريات");
  });
});
