import { describe, it, expect } from "vitest";
import {
  calculatePHQ9,
  calculateGAD7,
  evaluateMentalStatusExam,
} from "./service";
import type {
  Phq9Input,
  Gad7Input,
  MentalStatusExamInput,
} from "./types";

describe("Psychiatry Service — PHQ-9 Depression & Suicide Safety (Kroenke 2001)", () => {
  it("scores minimal depression when all answers are 0", () => {
    const input: Phq9Input = {
      answers: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    };
    const result = calculatePHQ9(input);
    expect(result.totalScore).toBe(0);
    expect(result.severity).toBe("minimal");
    expect(result.suicideRiskAlert).toBe(false);
  });

  it("classifies moderate depression correctly", () => {
    const input: Phq9Input = {
      answers: [2, 2, 2, 1, 2, 1, 1, 1, 0], // Sum = 12
    };
    const result = calculatePHQ9(input);
    expect(result.totalScore).toBe(12);
    expect(result.severity).toBe("moderate");
    expect(result.suicideRiskAlert).toBe(false);
    expect(result.severityLabel.ar).toContain("اكتئاب متوسط");
  });

  it("triggers critical suicide risk alert when Item 9 is positive", () => {
    const input: Phq9Input = {
      answers: [3, 3, 2, 2, 2, 3, 2, 2, 2], // Sum = 21, Item 9 is 2
    };
    const result = calculatePHQ9(input);
    expect(result.totalScore).toBe(21);
    expect(result.severity).toBe("severe");
    expect(result.suicideRiskAlert).toBe(true);
    expect(result.clinicalRecommendation.ar).toContain("تنبيه أمان عاجل");
    expect(result.clinicalRecommendation.ar).toContain("خطة سلامة لمنع إيذاء النفس");
  });
});

describe("Psychiatry Service — GAD-7 Anxiety Scale (Spitzer 2006)", () => {
  it("classifies minimal anxiety for low scores", () => {
    const input: Gad7Input = {
      answers: [0, 1, 0, 1, 0, 0, 0], // Sum = 2
    };
    const result = calculateGAD7(input);
    expect(result.totalScore).toBe(2);
    expect(result.severity).toBe("minimal");
  });

  it("identifies severe anxiety when score >= 15", () => {
    const input: Gad7Input = {
      answers: [3, 3, 2, 2, 3, 2, 2], // Sum = 17
    };
    const result = calculateGAD7(input);
    expect(result.totalScore).toBe(17);
    expect(result.severity).toBe("severe");
    expect(result.severityLabel.ar).toContain("قلق شديد");
  });
});

describe("Psychiatry Service — Mental Status Examination (MSE)", () => {
  it("evaluates unremarkable mental status examination", () => {
    const input: MentalStatusExamInput = {
      appearance: "well_groomed",
      behavior: "cooperative",
      speech: "normal",
      mood: "euthymic",
      affect: "congruent",
      thoughtProcess: "logical",
      thoughtContent: "unremarkable",
      perception: "normal",
      cognition: "oriented_x3",
      insightAndJudgment: "good",
    };
    const result = evaluateMentalStatusExam(input);
    expect(result.hasPsychoticFeatures).toBe(false);
    expect(result.hasAcuteAgitation).toBe(false);
    expect(result.hasImpairedInsightOrJudgment).toBe(false);
    expect(result.summaryHighlights.every((h) => h.severity === "normal")).toBe(true);
  });

  it("flags acute psychotic features and impaired judgment with high clinical alert", () => {
    const input: MentalStatusExamInput = {
      appearance: "disheveled",
      behavior: "agitated",
      speech: "pressured",
      mood: "irritable",
      affect: "labile",
      thoughtProcess: "flight_of_ideas",
      thoughtContent: "delusions",
      perception: "auditory_hallucinations",
      cognition: "partially_disoriented",
      insightAndJudgment: "poor_impaired",
    };
    const result = evaluateMentalStatusExam(input);
    expect(result.hasPsychoticFeatures).toBe(true);
    expect(result.hasAcuteAgitation).toBe(true);
    expect(result.hasImpairedInsightOrJudgment).toBe(true);
    expect(result.summaryHighlights.some((h) => h.ar.includes("أعراض ذهانية"))).toBe(true);
    expect(result.summaryHighlights.some((h) => h.ar.includes("هياج حاد"))).toBe(true);
  });
});
