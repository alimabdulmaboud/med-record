import { describe, it, expect } from "vitest";
import {
  calculateDMFT,
  evaluateBPE,
  isValidFDIToothNumber,
} from "./service";
import type {
  DmftCalculationInput,
  BpeInput,
} from "./types";

describe("Dental Service — Tooth Numbering (FDI / ISO 3950)", () => {
  it("validates permanent and primary tooth numbers correctly", () => {
    expect(isValidFDIToothNumber(11)).toBe(true);
    expect(isValidFDIToothNumber(28)).toBe(true);
    expect(isValidFDIToothNumber(36)).toBe(true);
    expect(isValidFDIToothNumber(48)).toBe(true);

    // Primary teeth (quadrants 5 - 8, teeth 1 - 5)
    expect(isValidFDIToothNumber(51)).toBe(true);
    expect(isValidFDIToothNumber(65)).toBe(true);
    expect(isValidFDIToothNumber(73)).toBe(true);
    expect(isValidFDIToothNumber(85)).toBe(true);

    // Invalid tooth numbers
    expect(isValidFDIToothNumber(19)).toBe(false);
    expect(isValidFDIToothNumber(56)).toBe(false);
    expect(isValidFDIToothNumber(90)).toBe(false);
    expect(isValidFDIToothNumber(0)).toBe(false);
  });
});

describe("Dental Service — WHO DMFT Index", () => {
  it("calculates DMFT 0 for healthy dentition", () => {
    const input: DmftCalculationInput = {
      teeth: [
        { fdiNumber: 11, isDeciduous: false, status: "sound" },
        { fdiNumber: 21, isDeciduous: false, status: "sound" },
      ],
    };
    const result = calculateDMFT(input);
    expect(result.totalDmftScore).toBe(0);
    expect(result.whoSeverityTier).toBe("very_low");
    expect(result.restorationRatioPercent).toBe(0);
  });

  it("calculates DMFT accurately for mixed caries and restorations", () => {
    const input: DmftCalculationInput = {
      teeth: [
        { fdiNumber: 16, isDeciduous: false, status: "decayed" },
        { fdiNumber: 17, isDeciduous: false, status: "decayed" },
        { fdiNumber: 26, isDeciduous: false, status: "decayed" },
        { fdiNumber: 36, isDeciduous: false, status: "missing" },
        { fdiNumber: 46, isDeciduous: false, status: "missing" },
        { fdiNumber: 15, isDeciduous: false, status: "filled" },
        { fdiNumber: 25, isDeciduous: false, status: "filled" },
        { fdiNumber: 35, isDeciduous: false, status: "filled" },
        { fdiNumber: 45, isDeciduous: false, status: "filled" },
      ],
    };
    const result = calculateDMFT(input);
    // D=3, M=2, F=4 -> Total DMFT = 9
    expect(result.decayedCount).toBe(3);
    expect(result.missingCount).toBe(2);
    expect(result.filledCount).toBe(4);
    expect(result.totalDmftScore).toBe(9);
    expect(result.whoSeverityTier).toBe("very_high"); // > 6.5 per WHO
    expect(result.restorationRatioPercent).toBe(57); // 4 / (3 + 4) * 100 = 57.1%
  });
});

describe("Dental Service — Basic Periodontal Examination (BSP BPE 2016/2019)", () => {
  it("evaluates healthy periodontium when all sextants are 0", () => {
    const input: BpeInput = {
      upperRight: "0",
      upperAnterior: "0",
      upperLeft: "0",
      lowerLeft: "0",
      lowerAnterior: "0",
      lowerRight: "0",
    };
    const result = evaluateBPE(input);
    expect(result.maxCode).toBe("0");
    expect(result.requiresFullMouthPeriodontalCharting).toBe(false);
    expect(result.bspGuidance.diagnosisTier).toBe("healthy");
    expect(result.bspGuidance.managementPlanAr).toContain("أنسجة لثوية سليمة");
  });

  it("identifies calculus/gingivitis when max code is 2", () => {
    const input: BpeInput = {
      upperRight: "1",
      upperAnterior: "2",
      upperLeft: "1",
      lowerLeft: "0",
      lowerAnterior: "2",
      lowerRight: "1",
    };
    const result = evaluateBPE(input);
    expect(result.maxCode).toBe("2");
    expect(result.requiresFullMouthPeriodontalCharting).toBe(false);
    expect(result.bspGuidance.diagnosisTier).toBe("gingivitis");
    expect(result.bspGuidance.managementPlanAr).toContain("إزالة الجير والرواسب");
  });

  it("flags severe periodontitis and mandates full mouth charting when code 4 or * is present", () => {
    const input: BpeInput = {
      upperRight: "3",
      upperAnterior: "2",
      upperLeft: "1",
      lowerLeft: "4", // Deep pocket > 5.5mm
      lowerAnterior: "2",
      lowerRight: "*", // Furcation defect
    };
    const result = evaluateBPE(input);
    expect(result.maxCode).toBe("4");
    expect(result.hasFurcationOrMucogingivalDefect).toBe(true);
    expect(result.requiresFullMouthPeriodontalCharting).toBe(true);
    expect(result.bspGuidance.diagnosisTier).toBe("severe_periodontitis");
    expect(result.bspGuidance.managementPlanAr).toContain("مخطط قياس الجيوب اللثوية الشامل");
  });
});
