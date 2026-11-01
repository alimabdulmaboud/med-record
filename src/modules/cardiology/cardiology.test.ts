import { describe, it, expect } from "vitest";
import {
  calculateCHA2DS2VASc,
  calculateHASBLED,
  calculateSCORE2,
  gradeEchocardiogram,
} from "./service";
import type {
  CHA2DS2VAScInput,
  HASBLEDInput,
  SCORE2Input,
  EchoReportInput,
} from "./types";

describe("Cardiology Clinical Service — CHA₂DS₂-VASc (ESC 2020)", () => {
  it("calculates score correctly for 72yo diabetic male with hypertension", () => {
    const input: CHA2DS2VAScInput = {
      congestiveHeartFailure: false,
      hypertension: true,
      age: 72,
      diabetes: true,
      strokeOrTia: false,
      vascularDisease: false,
      sex: "male",
    };
    const result = calculateCHA2DS2VASc(input);
    // HTN (1) + Age 65-74 (1) + DM (1) = 3
    // Wait, let's verify: CHF(0) + HTN(1) + Age72(1) + DM(1) + Stroke(0) + Vasc(0) + Male(0) = 3
    expect(result.score).toBe(3);
    expect(result.adjustedScoreWithoutSex).toBe(3);
    expect(result.recommendationClass).toBe("I");
    expect(result.recommendation.ar).toContain("يوصى بمضادات التخثر الفموية");
  });

  it("handles female sex category correctly (isolated female sex does not mandate anticoagulation)", () => {
    const input: CHA2DS2VAScInput = {
      congestiveHeartFailure: false,
      hypertension: false,
      age: 28,
      diabetes: false,
      strokeOrTia: false,
      vascularDisease: false,
      sex: "female",
    };
    const result = calculateCHA2DS2VASc(input);
    expect(result.score).toBe(1);
    expect(result.adjustedScoreWithoutSex).toBe(0);
    expect(result.recommendationClass).toBe("none");
    expect(result.recommendation.ar).toContain("لا يوصى");
  });

  it("calculates high risk for 78yo female with prior stroke and hypertension", () => {
    const input: CHA2DS2VAScInput = {
      congestiveHeartFailure: false,
      hypertension: true,
      age: 78,
      diabetes: false,
      strokeOrTia: true,
      vascularDisease: false,
      sex: "female",
    };
    const result = calculateCHA2DS2VASc(input);
    // HTN (1) + Age>=75 (2) + Stroke (2) + Female (1) = 6
    expect(result.score).toBe(6);
    expect(result.adjustedScoreWithoutSex).toBe(5);
    expect(result.recommendationClass).toBe("I");
    expect(result.annualStrokeRiskPercent).toBeGreaterThanOrEqual(9.0);
  });

  it("calculates score 0 for low-risk young male", () => {
    const input: CHA2DS2VAScInput = {
      congestiveHeartFailure: false,
      hypertension: false,
      age: 40,
      diabetes: false,
      strokeOrTia: false,
      vascularDisease: false,
      sex: "male",
    };
    const result = calculateCHA2DS2VASc(input);
    expect(result.score).toBe(0);
    expect(result.recommendationClass).toBe("none");
  });
});

describe("Cardiology Clinical Service — HAS-BLED (Chest 2010)", () => {
  it("detects high bleeding risk when score >= 3", () => {
    const input: HASBLEDInput = {
      uncontrolledHypertension: true, // +1
      abnormalRenalFunction: false,
      abnormalLiverFunction: false,
      strokeHistory: false,
      bleedingHistoryOrPredisposition: false,
      labileInr: false,
      age: 71, // > 65 -> +1
      antiplateletsOrNsaids: true, // +1
      excessiveAlcohol: false,
    };
    const result = calculateHASBLED(input);
    expect(result.score).toBe(3);
    expect(result.highBleedingRisk).toBe(true);
    expect(result.clinicalAdvice.ar).toContain("خطورة نزيف مرتفعة");
  });

  it("identifies low bleeding risk when score < 3", () => {
    const input: HASBLEDInput = {
      uncontrolledHypertension: false,
      abnormalRenalFunction: false,
      abnormalLiverFunction: false,
      strokeHistory: false,
      bleedingHistoryOrPredisposition: false,
      labileInr: false,
      age: 50,
      antiplateletsOrNsaids: false,
      excessiveAlcohol: false,
    };
    const result = calculateHASBLED(input);
    expect(result.score).toBe(0);
    expect(result.highBleedingRisk).toBe(false);
  });
});

describe("Cardiology Clinical Service — SCORE2 10-Year CVD Risk (ESC 2021)", () => {
  it("evaluates cardiovascular risk for high-risk patient in very high risk region", () => {
    const input: SCORE2Input = {
      age: 58,
      sex: "male",
      isSmoker: true,
      systolicBp: 165,
      nonHdlCholesterolMgDl: 190,
      riskRegion: "very_high",
    };
    const result = calculateSCORE2(input);
    expect(result.tenYearRiskPercent).toBeGreaterThanOrEqual(10);
    expect(result.riskCategory).toBe("very_high");
    expect(result.categoryLabel.ar).toContain("مرتفع جداً");
  });

  it("evaluates low-to-moderate risk for young non-smoker with normal BP", () => {
    const input: SCORE2Input = {
      age: 42,
      sex: "female",
      isSmoker: false,
      systolicBp: 118,
      nonHdlCholesterolMgDl: 110,
      riskRegion: "very_high",
    };
    const result = calculateSCORE2(input);
    expect(result.riskCategory).toBe("low_to_moderate");
  });
});

describe("Cardiology Clinical Service — Structured Echocardiography (ASE/EACVI 2015)", () => {
  it("grades normal male and female ejection fractions", () => {
    const maleNormal = gradeEchocardiogram({ sex: "male", lvefPercent: 58 });
    expect(maleNormal.lvefGrade).toBe("normal");

    const femaleNormal = gradeEchocardiogram({ sex: "female", lvefPercent: 55 });
    expect(femaleNormal.lvefGrade).toBe("normal");
  });

  it("correctly identifies mildly, moderately, and severely reduced ejection fraction", () => {
    const mild = gradeEchocardiogram({ sex: "male", lvefPercent: 46 });
    expect(mild.lvefGrade).toBe("mildly_abnormal");

    const moderate = gradeEchocardiogram({ sex: "female", lvefPercent: 36 });
    expect(moderate.lvefGrade).toBe("moderately_abnormal");

    const severe = gradeEchocardiogram({ sex: "male", lvefPercent: 24 });
    expect(severe.lvefGrade).toBe("severely_abnormal");
    expect(severe.findings.some((f) => f.severity === "alert")).toBe(true);
  });

  it("detects chamber dilation, TAPSE RV dysfunction, and severe valvular disease", () => {
    const input: EchoReportInput = {
      sex: "male",
      lvefPercent: 32,
      lveddMm: 64, // > 58 mm in male -> dilated
      tapseMm: 14, // < 17 mm -> reduced
      mitralRegurgitation: "severe",
      aorticStenosis: "moderate",
    };
    const result = gradeEchocardiogram(input);
    expect(result.lvChamberSize).toBe("dilated");
    expect(result.rvSystolicFunction).toBe("reduced");
    expect(result.findings.some((f) => f.ar.includes("ارتجاع ميتالي شديد"))).toBe(true);
    expect(result.findings.some((f) => f.ar.includes("قصور في وظيفة البطين الأيمن"))).toBe(true);
  });
});
