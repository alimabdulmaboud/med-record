import { describe, it, expect } from "vitest";
import {
  calculateAdaDiabetesRisk,
  classifyCkdStage,
  classifyBloodPressure,
} from "./service";

describe("General Medicine & Family Practice Module", () => {
  describe("calculateAdaDiabetesRisk (ADA 2024 Standards)", () => {
    it("evaluates low risk profile for young active healthy patient", () => {
      const result = calculateAdaDiabetesRisk({
        ageYears: 28,
        sex: "female",
        familyHistoryDiabetes: false,
        hypertensionDiagnosed: false,
        physicallyActive: true,
        heightCm: 165,
        weightKg: 58, // BMI = 21.3 -> 0 pts
      });

      // Total score = 0
      expect(result.score).toBe(0);
      expect(result.isHighRisk).toBe(false);
      expect(result.riskCategory).toBe("low_risk");
      expect(result.riskLabel.ar).toContain("خطر منخفض");
    });

    it("evaluates high risk (>= 5 pts) for older sedentary patient with hypertension and family history", () => {
      const result = calculateAdaDiabetesRisk({
        ageYears: 62,                  // 3 pts (>= 60)
        sex: "male",                   // 1 pt
        familyHistoryDiabetes: true,   // 1 pt
        hypertensionDiagnosed: true,   // 1 pt
        physicallyActive: false,       // 1 pt
        heightCm: 175,
        weightKg: 95,                  // BMI = 31.0 -> 2 pts (30-39.9)
      });

      // Total score = 3 + 1 + 1 + 1 + 1 + 2 = 9 pts
      expect(result.score).toBe(9);
      expect(result.isHighRisk).toBe(true);
      expect(result.riskCategory).toBe("high_risk");
      expect(result.riskLabel.ar).toContain("خطر مرتفع");
      expect(result.recommendation.ar).toContain("HbA1c");
    });

    it("throws for invalid non-positive age or anthropometrics", () => {
      expect(() =>
        calculateAdaDiabetesRisk({
          ageYears: -5,
          sex: "male",
          familyHistoryDiabetes: false,
          hypertensionDiagnosed: false,
          physicallyActive: true,
          heightCm: 170,
          weightKg: 70,
        })
      ).toThrow("must be positive numbers");
    });
  });

  describe("classifyCkdStage (KDIGO 2023 Guidelines)", () => {
    it("identifies low risk KDIGO G1/A1", () => {
      const result = classifyCkdStage({
        egfrMlMin: 95,
        uacrMgG: 12,
      });

      expect(result.egfrStage).toBe("G1");
      expect(result.uacrStage).toBe("A1");
      expect(result.prognosisRisk).toBe("low");
      expect(result.riskLabel.ar).toContain("أخضر");
    });

    it("identifies moderate risk KDIGO G3a/A1", () => {
      const result = classifyCkdStage({
        egfrMlMin: 52,
        uacrMgG: 15,
      });

      expect(result.egfrStage).toBe("G3a");
      expect(result.uacrStage).toBe("A1");
      expect(result.prognosisRisk).toBe("moderate");
      expect(result.riskLabel.ar).toContain("أصفر");
    });

    it("identifies high risk KDIGO G3a/A2", () => {
      const result = classifyCkdStage({
        egfrMlMin: 55,
        uacrMgG: 120,
      });

      expect(result.egfrStage).toBe("G3a");
      expect(result.uacrStage).toBe("A2");
      expect(result.prognosisRisk).toBe("high");
      expect(result.riskLabel.ar).toContain("برتقالي");
    });

    it("identifies very high risk KDIGO G4/A2 and G5", () => {
      const stageG4 = classifyCkdStage({
        egfrMlMin: 22,
        uacrMgG: 80,
      });
      expect(stageG4.egfrStage).toBe("G4");
      expect(stageG4.prognosisRisk).toBe("very_high");
      expect(stageG4.riskLabel.ar).toContain("أحمر");

      const failureG5 = classifyCkdStage({
        egfrMlMin: 11,
        uacrMgG: 450,
      });
      expect(failureG5.egfrStage).toBe("G5");
      expect(failureG5.uacrStage).toBe("A3");
      expect(failureG5.prognosisRisk).toBe("very_high");
    });
  });

  describe("classifyBloodPressure (ACC/AHA 2017 Guidelines)", () => {
    it("classifies normal and elevated blood pressure", () => {
      const normal = classifyBloodPressure(115, 75);
      expect(normal.category).toBe("normal");

      const elevated = classifyBloodPressure(125, 78);
      expect(elevated.category).toBe("elevated");
    });

    it("classifies stage 1 and stage 2 hypertension", () => {
      const stage1 = classifyBloodPressure(135, 82);
      expect(stage1.category).toBe("stage_1_hypertension");

      const stage2 = classifyBloodPressure(150, 95);
      expect(stage2.category).toBe("stage_2_hypertension");
    });

    it("flags hypertensive crisis (> 180 or > 120)", () => {
      const crisis = classifyBloodPressure(195, 110);
      expect(crisis.category).toBe("hypertensive_crisis");
      expect(crisis.categoryLabel.ar).toContain("أزمة فرط ضغط الدم");
    });
  });
});
