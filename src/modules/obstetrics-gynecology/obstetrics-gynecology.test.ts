import { describe, it, expect } from "vitest";
import {
  calculatePregnancyTimeline,
  estimateFetalWeight,
  formatObstetricHistory,
} from "./service";
import type {
  PregnancyDatingInput,
  FetalBiometryInput,
  ObstetricHistoryInput,
} from "./types";

describe("OB/GYN Service — Pregnancy Timeline & EDD (Naegele's Rule / ACOG)", () => {
  it("calculates exact EDD for standard 28-day cycle (+280 days)", () => {
    const input: PregnancyDatingInput = {
      lmpDate: "2026-01-01",
      cycleLengthDays: 28,
      asOfDate: "2026-01-01",
    };
    const result = calculatePregnancyTimeline(input);
    expect(result.edd).toBe("2026-10-08");
    expect(result.gestationalAgeWeeks).toBe(0);
    expect(result.gestationalAgeDays).toBe(0);
    expect(result.trimester).toBe("first");
  });

  it("calculates gestational age in weeks and days accurately", () => {
    const input: PregnancyDatingInput = {
      lmpDate: "2026-01-01",
      cycleLengthDays: 28,
      asOfDate: "2026-05-15", // 134 days -> 19 weeks and 1 day
    };
    const result = calculatePregnancyTimeline(input);
    expect(result.gestationalAgeWeeks).toBe(19);
    expect(result.gestationalAgeDays).toBe(1);
    expect(result.formattedGestationalAge.ar).toContain("19 أسبوع");
    expect(result.trimester).toBe("second");
    expect(result.isPreterm).toBe(true); // currently < 37 weeks
  });

  it("adjusts EDD for longer menstrual cycles", () => {
    const input: PregnancyDatingInput = {
      lmpDate: "2026-01-01",
      cycleLengthDays: 32, // +4 days longer than 28 days
      asOfDate: "2026-01-01",
    };
    const result = calculatePregnancyTimeline(input);
    expect(result.edd).toBe("2026-10-12");
  });

  it("flags post-term pregnancy with high-risk clinical alert", () => {
    const input: PregnancyDatingInput = {
      lmpDate: "2026-01-01",
      asOfDate: "2026-10-25", // 297 days -> 42 weeks and 3 days
    };
    const result = calculatePregnancyTimeline(input);
    expect(result.isPostTerm).toBe(true);
    expect(result.trimester).toBe("post_term");
    expect(result.clinicalAlerts.some((a) => a.severity === "alert")).toBe(true);
    expect(result.clinicalAlerts.some((a) => a.ar.includes("تجاوز موعد الولادة"))).toBe(true);
  });
});

describe("OB/GYN Service — Fetal Biometry & EFW (Hadlock 1985 / ACOG)", () => {
  it("calculates estimated fetal weight using 4-parameter Hadlock formula", () => {
    const input: FetalBiometryInput = {
      gestationalAgeWeeks: 32,
      bpdCm: 8.1,
      hcCm: 29.2,
      acCm: 27.8,
      flCm: 6.2,
      afiCm: 14.0,
    };
    const result = estimateFetalWeight(input);
    expect(result.hadlockFormulaUsed).toBe("Hadlock4 (BPD+HC+AC+FL)");
    // Normal 32-week EFW is around 1800 - 2000 grams
    expect(result.estimatedFetalWeightGrams).toBeGreaterThanOrEqual(1750);
    expect(result.estimatedFetalWeightGrams).toBeLessThanOrEqual(2100);
    expect(result.amnioticFluidAssessment?.status).toBe("normal");
  });

  it("falls back to 3-parameter Hadlock formula when BPD is missing", () => {
    const input: FetalBiometryInput = {
      gestationalAgeWeeks: 30,
      bpdCm: null,
      hcCm: 27.5,
      acCm: 25.5,
      flCm: 5.8,
      afiCm: 4.2, // < 5 cm -> oligohydramnios
    };
    const result = estimateFetalWeight(input);
    expect(result.hadlockFormulaUsed).toBe("Hadlock3 (HC+AC+FL)");
    expect(result.estimatedFetalWeightGrams).toBeGreaterThan(1200);
    expect(result.amnioticFluidAssessment?.status).toBe("oligohydramnios");
    expect(result.alerts.some((a) => a.ar.includes("نقص السائل الأمنيوسي"))).toBe(true);
  });

  it("detects polyhydramnios when AFI > 24 cm", () => {
    const input: FetalBiometryInput = {
      gestationalAgeWeeks: 34,
      acCm: 30.0,
      flCm: 6.6,
      afiCm: 26.5,
    };
    const result = estimateFetalWeight(input);
    expect(result.hadlockFormulaUsed).toBe("Hadlock2 (AC+FL)");
    expect(result.amnioticFluidAssessment?.status).toBe("polyhydramnios");
    expect(result.alerts.some((a) => a.ar.includes("زيادة السائل الأمنيوسي"))).toBe(true);
  });
});

describe("OB/GYN Service — Obstetric History (TPAL Nomenclature)", () => {
  it("formats multiparous patient history with previous preterm and abortion", () => {
    const input: ObstetricHistoryInput = {
      gravida: 4,
      termBirths: 1,
      pretermBirths: 1,
      abortions: 1,
      livingChildren: 2,
    };
    const result = formatObstetricHistory(input);
    expect(result.gpalNotation).toBe("G4 P1-1-1-2");
    expect(result.shortNotation).toBe("G4 P2+1");
    expect(result.isMultigravida).toBe(true);
    expect(result.isPrimigravida).toBe(false);
    expect(result.hasPriorPretermRisk).toBe(true);
    expect(result.summary.ar).toContain("تاريخ ولادة مبكرة سابقة");
  });

  it("formats primigravida history correctly", () => {
    const input: ObstetricHistoryInput = {
      gravida: 1,
      termBirths: 0,
      pretermBirths: 0,
      abortions: 0,
      livingChildren: 0,
    };
    const result = formatObstetricHistory(input);
    expect(result.gpalNotation).toBe("G1 P0-0-0-0");
    expect(result.shortNotation).toBe("G1 P0");
    expect(result.isPrimigravida).toBe(true);
    expect(result.isMultigravida).toBe(false);
    expect(result.hasPriorPretermRisk).toBe(false);
  });
});
