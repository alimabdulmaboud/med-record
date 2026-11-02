import { describe, it, expect } from "vitest";
import {
  calculateEarPTA,
  evaluateAudiometry,
  evaluateHintsProtocol,
  evaluateTonsilGrade,
} from "./service";

describe("Otolaryngology (ENT) Module", () => {
  describe("calculateEarPTA & evaluateAudiometry (WHO 2021 Grades)", () => {
    it("correctly identifies normal hearing (<= 20 dB HL)", () => {
      const ear = calculateEarPTA({
        hz500: 10,
        hz1000: 15,
        hz2000: 10,
        hz4000: 15,
      });

      expect(ear.pta4Average).toBe(12.5);
      expect(ear.grade).toBe("normal");
      expect(ear.gradeLabel.ar).toContain("سمع طبيعي");
    });

    it("evaluates mild, moderate, moderately severe, and severe hearing loss", () => {
      // 30 dB -> Mild (21 - 35)
      const mild = calculateEarPTA({ hz500: 30, hz1000: 30, hz2000: 30, hz4000: 30 });
      expect(mild.grade).toBe("mild");

      // 45 dB -> Moderate (36 - 50)
      const mod = calculateEarPTA({ hz500: 45, hz1000: 45, hz2000: 45, hz4000: 45 });
      expect(mod.grade).toBe("moderate");

      // 60 dB -> Moderately severe (51 - 65)
      const modSev = calculateEarPTA({ hz500: 60, hz1000: 60, hz2000: 60, hz4000: 60 });
      expect(modSev.grade).toBe("moderately_severe");

      // 75 dB -> Severe (66 - 80)
      const sev = calculateEarPTA({ hz500: 75, hz1000: 75, hz2000: 75, hz4000: 75 });
      expect(sev.grade).toBe("severe");

      // 90 dB -> Profound (81 - 95)
      const prof = calculateEarPTA({ hz500: 90, hz1000: 90, hz2000: 90, hz4000: 90 });
      expect(prof.grade).toBe("profound");

      // 100 dB -> Complete (> 95)
      const comp = calculateEarPTA({ hz500: 100, hz1000: 100, hz2000: 100, hz4000: 100 });
      expect(comp.grade).toBe("complete");
    });

    it("detects clinically significant audiometric asymmetry (>= 15 dB) and recommends MRI", () => {
      const result = evaluateAudiometry({
        rightEar: { hz500: 15, hz1000: 15, hz2000: 20, hz4000: 20 }, // avg = 17.5
        leftEar: { hz500: 45, hz1000: 50, hz2000: 55, hz4000: 60 },  // avg = 52.5
      });

      expect(result.isAsymmetric).toBe(true);
      expect(result.asymmetryDifferenceDb).toBe(35);
      expect(result.clinicalNote.ar).toContain("ورم العصب السمعي");
      expect(result.betterEarPta).toBe(17.5);
    });

    it("throws for invalid hearing threshold values", () => {
      expect(() =>
        calculateEarPTA({
          hz500: 140, // out of range
          hz1000: 20,
          hz2000: 20,
          hz4000: 20,
        })
      ).toThrow("Invalid hearing threshold");
    });
  });

  describe("evaluateHintsProtocol (Kattah et al. 2009 Stroke)", () => {
    it("flags stroke alert when Head Impulse test is normal in acute vertigo", () => {
      const result = evaluateHintsProtocol({
        headImpulse: "normal", // Central sign!
        nystagmus: "unidirectional_horizontal",
        testOfSkew: "no_skew",
      });

      expect(result.isStrokeAlert).toBe(true);
      expect(result.interpretation).toBe("central_stroke_suspected");
      expect(result.centralFeaturesIdentified.length).toBeGreaterThanOrEqual(1);
      expect(result.urgentAction.ar).toContain("وحدة السكتة الدماغية");
    });

    it("flags stroke alert when direction-changing nystagmus is present", () => {
      const result = evaluateHintsProtocol({
        headImpulse: "abnormal_corrective_saccade",
        nystagmus: "direction_changing_gaze_evoked", // Central sign!
        testOfSkew: "no_skew",
      });

      expect(result.isStrokeAlert).toBe(true);
      expect(result.interpretation).toBe("central_stroke_suspected");
    });

    it("flags stroke alert when skew deviation is present", () => {
      const result = evaluateHintsProtocol({
        headImpulse: "abnormal_corrective_saccade",
        nystagmus: "unidirectional_horizontal",
        testOfSkew: "skew_deviation_present", // Central sign!
      });

      expect(result.isStrokeAlert).toBe(true);
      expect(result.interpretation).toBe("central_stroke_suspected");
    });

    it("identifies benign peripheral vestibular neuritis when all three classic peripheral signs are met", () => {
      const result = evaluateHintsProtocol({
        headImpulse: "abnormal_corrective_saccade", // Peripheral
        nystagmus: "unidirectional_horizontal",     // Peripheral
        testOfSkew: "no_skew",                     // Peripheral
      });

      expect(result.isStrokeAlert).toBe(false);
      expect(result.interpretation).toBe("peripheral_vestibular_pattern");
      expect(result.summary.ar).toContain("التهاب العصب الدهليزي الحاد");
    });
  });

  describe("evaluateTonsilGrade (Friedman Tonsil Scale)", () => {
    it("evaluates grades 0 through 4 correctly", () => {
      expect(evaluateTonsilGrade(0).grade).toBe(0);
      expect(evaluateTonsilGrade(0).airwayRisk).toBe("low");

      expect(evaluateTonsilGrade(3).grade).toBe(3);
      expect(evaluateTonsilGrade(3).airwayRisk).toBe("moderate");

      const kissing = evaluateTonsilGrade(4);
      expect(kissing.grade).toBe(4);
      expect(kissing.airwayRisk).toBe("high");
      expect(kissing.description.ar).toContain("Kissing Tonsils");
    });
  });
});
