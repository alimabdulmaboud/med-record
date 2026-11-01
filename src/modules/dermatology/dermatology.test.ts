import { describe, it, expect } from "vitest";
import {
  calculatePASI,
  calculateDLQI,
  evaluateIsotretinoinSafety,
} from "./service";
import type {
  PasiInput,
  DlqiInput,
  IsotretinoinSafetyInput,
} from "./types";

describe("Dermatology Service — PASI Score (Fredriksson & Pettersson 1978 / European S3)", () => {
  it("calculates PASI score 0 for clear skin", () => {
    const input: PasiInput = {
      head: { areaScore: 0, erythema: 0, induration: 0, desquamation: 0 },
      upperExtremities: { areaScore: 0, erythema: 0, induration: 0, desquamation: 0 },
      trunk: { areaScore: 0, erythema: 0, induration: 0, desquamation: 0 },
      lowerExtremities: { areaScore: 0, erythema: 0, induration: 0, desquamation: 0 },
    };
    const result = calculatePASI(input);
    expect(result.totalScore).toBe(0.0);
    expect(result.severity).toBe("mild");
    expect(result.systemicTherapyCandidate).toBe(false);
  });

  it("calculates PASI accurately for extensive plaque psoriasis", () => {
    const input: PasiInput = {
      head: { areaScore: 4, erythema: 3, induration: 3, desquamation: 3 }, // 0.1 * 4 * 9 = 3.6
      upperExtremities: { areaScore: 3, erythema: 2, induration: 2, desquamation: 2 }, // 0.2 * 3 * 6 = 3.6
      trunk: { areaScore: 4, erythema: 3, induration: 3, desquamation: 2 }, // 0.3 * 4 * 8 = 9.6
      lowerExtremities: { areaScore: 4, erythema: 3, induration: 3, desquamation: 3 }, // 0.4 * 4 * 9 = 14.4
    };
    const result = calculatePASI(input);
    expect(result.totalScore).toBe(31.2);
    expect(result.severity).toBe("moderate_to_severe");
    expect(result.systemicTherapyCandidate).toBe(true);
    expect(result.severityLabel.ar).toContain("متوسطة إلى شديدة");
  });
});

describe("Dermatology Service — DLQI (Finlay & Khan 1994)", () => {
  it("calculates no effect band for all zero answers", () => {
    const input: DlqiInput = {
      answers: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    };
    const result = calculateDLQI(input);
    expect(result.totalScore).toBe(0);
    expect(result.effectBand).toBe("no_effect");
    expect(result.effectLabel.ar).toContain("لا يوجد تأثير يذكر");
  });

  it("identifies very large effect when score is between 11 and 20", () => {
    const input: DlqiInput = {
      answers: [2, 1, 2, 1, 2, 1, 2, 1, 2, 1], // Sum = 15
    };
    const result = calculateDLQI(input);
    expect(result.totalScore).toBe(15);
    expect(result.effectBand).toBe("very_large");
    expect(result.effectLabel.ar).toContain("تأثير كبير جداً");
  });
});

describe("Dermatology Service — Isotretinoin Protocol (BAD / FDA iPLEDGE)", () => {
  it("calculates cumulative doses and clears patient with negative pregnancy test and normal labs", () => {
    const input: IsotretinoinSafetyInput = {
      weightKg: 60,
      cumulativeDoseMgSoFar: 3600, // 60 mg/kg
      currentDailyDoseMg: 40,
      courseDurationDays: 30, // +1200 mg -> 4800 mg (80 mg/kg)
      isFemaleOfChildbearingPotential: true,
      pregnancyTestNegative: true,
      altUPerL: 25,
      astUPerL: 22,
      triglyceridesMgDl: 130,
    };
    const result = evaluateIsotretinoinSafety(input);
    expect(result.currentCumulativeDoseMgKg).toBe(60);
    expect(result.projectedCumulativeDoseMgKg).toBe(80);
    expect(result.targetDoseRangeMg.min120MgKg).toBe(7200);
    expect(result.targetDoseRangeMg.max150MgKg).toBe(9000);
    expect(result.completionPercentage).toBe(50); // 3600 / 7200 = 50%
    expect(result.targetReached).toBe(false);
    expect(result.canDispense).toBe(true);
  });

  it("blocks dispensing and triggers critical alert if pregnancy test is missing or positive for female of childbearing age", () => {
    const input: IsotretinoinSafetyInput = {
      weightKg: 55,
      cumulativeDoseMgSoFar: 1000,
      currentDailyDoseMg: 30,
      courseDurationDays: 30,
      isFemaleOfChildbearingPotential: true,
      pregnancyTestNegative: false, // Positive or not verified negative
      altUPerL: 30,
      astUPerL: 28,
      triglyceridesMgDl: 140,
    };
    const result = evaluateIsotretinoinSafety(input);
    expect(result.canDispense).toBe(false);
    expect(result.safetyAlerts.some((a) => a.severity === "alert" && a.ar.includes("اختبار الحمل السلبي"))).toBe(true);
  });

  it("warns when triglycerides exceed 400 mg/dL or liver enzymes exceed 3x normal", () => {
    const input: IsotretinoinSafetyInput = {
      weightKg: 70,
      cumulativeDoseMgSoFar: 2000,
      currentDailyDoseMg: 40,
      courseDurationDays: 30,
      isFemaleOfChildbearingPotential: false,
      altUPerL: 180, // > 3x normal
      triglyceridesMgDl: 420, // > 400 mg/dL
    };
    const result = evaluateIsotretinoinSafety(input);
    expect(result.canDispense).toBe(false);
    expect(result.safetyAlerts.some((a) => a.ar.includes("ارتفاع إنزيمات الكبد"))).toBe(true);
    expect(result.safetyAlerts.some((a) => a.ar.includes("ارتفاع الدهون الثلاثية"))).toBe(true);
  });
});
