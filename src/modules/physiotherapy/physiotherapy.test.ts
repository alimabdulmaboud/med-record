import { describe, it, expect } from "vitest";
import {
  calculateODI,
  calculateQuickDASH,
  evaluateRangeOfMotion,
  evaluateTUG,
  AAOS_ROM_NORMS,
} from "./service";

describe("Physiotherapy & Rehabilitation Module", () => {
  describe("calculateODI (Oswestry Disability Index v2.1a)", () => {
    it("calculates minimal disability correctly", () => {
      const result = calculateODI({
        painIntensity: 1,
        personalCare: 0,
        lifting: 1,
        walking: 0,
        sitting: 1,
        standing: 0,
        sleeping: 1,
        socialLife: 0,
        traveling: 1,
      });

      // 5 points out of 45 (no sexLife section answered) -> 5 / 45 = 11.11% -> 11%
      expect(result.totalPointsEarned).toBe(5);
      expect(result.totalPossiblePoints).toBe(45);
      expect(result.percentageScore).toBe(11);
      expect(result.severityCategory).toBe("minimal");
      expect(result.severityLabel.ar).toContain("عجز طفيف");
    });

    it("calculates moderate disability with sexLife included", () => {
      const result = calculateODI({
        painIntensity: 2,
        personalCare: 2,
        lifting: 2,
        walking: 2,
        sitting: 2,
        standing: 2,
        sleeping: 1,
        sexLife: 1,
        socialLife: 2,
        traveling: 2,
      });

      // Total 18 out of 50 -> 36%
      expect(result.totalPointsEarned).toBe(18);
      expect(result.totalPossiblePoints).toBe(50);
      expect(result.percentageScore).toBe(36);
      expect(result.severityCategory).toBe("moderate");
      expect(result.severityLabel.ar).toContain("عجز متوسط");
    });

    it("identifies severe disability (41-60%)", () => {
      const result = calculateODI({
        painIntensity: 3,
        personalCare: 3,
        lifting: 3,
        walking: 3,
        sitting: 3,
        standing: 3,
        sleeping: 3,
        socialLife: 3,
        traveling: 3,
      });

      // 27 / 45 = 60%
      expect(result.percentageScore).toBe(60);
      expect(result.severityCategory).toBe("severe");
    });

    it("identifies crippling disability (61-80%) and bed-bound (81-100%)", () => {
      const crippling = calculateODI({
        painIntensity: 4,
        personalCare: 4,
        lifting: 4,
        walking: 4,
        sitting: 4,
        standing: 3,
        sleeping: 4,
        socialLife: 4,
        traveling: 4,
      });
      // 35 / 45 = 77.7% -> 78%
      expect(crippling.percentageScore).toBe(78);
      expect(crippling.severityCategory).toBe("crippling");

      const bedBound = calculateODI({
        painIntensity: 5,
        personalCare: 5,
        lifting: 5,
        walking: 5,
        sitting: 5,
        standing: 5,
        sleeping: 5,
        socialLife: 5,
        traveling: 5,
      });
      expect(bedBound.percentageScore).toBe(100);
      expect(bedBound.severityCategory).toBe("bed_bound");
    });

    it("throws error for out-of-range section values", () => {
      expect(() =>
        calculateODI({
          painIntensity: 6,
          personalCare: 0,
          lifting: 0,
          walking: 0,
          sitting: 0,
          standing: 0,
          sleeping: 0,
          socialLife: 0,
          traveling: 0,
        })
      ).toThrow("Invalid ODI section score");
    });
  });

  describe("calculateQuickDASH (Disabilities of the Arm, Shoulder and Hand)", () => {
    it("calculates QuickDASH score for full answers correctly", () => {
      // 11 answers all 1 -> score 0
      const minResult = calculateQuickDASH({
        answers: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      });
      expect(minResult.score).toBe(0);
      expect(minResult.severityCategory).toBe("mild_or_no_disability");

      // 11 answers all 3 -> ((33/11) - 1) * 25 = 2 * 25 = 50
      const modResult = calculateQuickDASH({
        answers: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
      });
      expect(modResult.score).toBe(50);
      expect(modResult.severityCategory).toBe("severe_disability");
    });

    it("allows 1 missing answer (10 out of 11 answered) per Beaton 2005", () => {
      // 10 answers all 2 -> ((20/10) - 1) * 25 = 25
      const result = calculateQuickDASH({
        answers: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
      });
      expect(result.answeredCount).toBe(10);
      expect(result.score).toBe(25);
      expect(result.severityCategory).toBe("moderate_disability");
    });

    it("throws if fewer than 10 questions are answered", () => {
      expect(() =>
        calculateQuickDASH({
          answers: [1, 2, 3, 4, 5, 1, 2, 3, 4], // 9 answers
        })
      ).toThrow("at least 10 answered questions");
    });
  });

  describe("evaluateRangeOfMotion (AAOS Goniometry Standards)", () => {
    it("recognizes full normal range of motion", () => {
      const result = evaluateRangeOfMotion({
        movementId: "knee_flexion",
        measuredDegrees: 135,
      });
      expect(result.normativeDegrees).toBe(135);
      expect(result.deficitDegrees).toBe(0);
      expect(result.percentageDeficit).toBe(0);
      expect(result.grade).toBe("normal");
    });

    it("evaluates mild, moderate, and severe limitation", () => {
      // Shoulder abduction norm is 180
      // 150 deg -> 30 deficit / 180 = 16.6% -> 17% (mild: 11-25%)
      const mild = evaluateRangeOfMotion({
        movementId: "shoulder_abduction",
        measuredDegrees: 150,
      });
      expect(mild.grade).toBe("mild_limitation");

      // 100 deg -> 80 deficit / 180 = 44% (moderate: 26-50%)
      const mod = evaluateRangeOfMotion({
        movementId: "shoulder_abduction",
        measuredDegrees: 100,
      });
      expect(mod.grade).toBe("moderate_limitation");

      // 60 deg -> 120 deficit / 180 = 67% (severe: > 50%)
      const severe = evaluateRangeOfMotion({
        movementId: "shoulder_abduction",
        measuredDegrees: 60,
      });
      expect(severe.grade).toBe("severe_limitation");
    });

    it("validates AAOS dictionary integrity", () => {
      expect(AAOS_ROM_NORMS.cervical_flexion.normalDegrees).toBe(50);
      expect(AAOS_ROM_NORMS.lumbar_flexion.normalDegrees).toBe(60);
      expect(AAOS_ROM_NORMS.hip_flexion.normalDegrees).toBe(120);
    });
  });

  describe("evaluateTUG (Timed Up and Go Test)", () => {
    it("evaluates normal mobility under 10 seconds", () => {
      const result = evaluateTUG(8.5);
      expect(result.seconds).toBe(8.5);
      expect(result.riskCategory).toBe("normal_mobility");
      expect(result.fallRiskAssessment.ar).toContain("منخفض جداً");
    });

    it("evaluates moderate mobility 10 to 20 seconds", () => {
      const result = evaluateTUG(14.2);
      expect(result.riskCategory).toBe("moderate_mobility");
      expect(result.fallRiskAssessment.ar).toContain("معتدل");
    });

    it("evaluates impaired mobility 20 to 30 seconds", () => {
      const result = evaluateTUG(24.0);
      expect(result.riskCategory).toBe("impaired_mobility");
      expect(result.fallRiskAssessment.ar).toContain("مرتفع");
    });

    it("evaluates severe fall risk over 30 seconds", () => {
      const result = evaluateTUG(35.5);
      expect(result.riskCategory).toBe("severe_fall_risk");
      expect(result.fallRiskAssessment.ar).toContain("خطر سقوط حاد");
    });

    it("throws for invalid non-positive seconds", () => {
      expect(() => evaluateTUG(0)).toThrow("positive number");
      expect(() => evaluateTUG(-5)).toThrow("positive number");
    });
  });
});
