import { describe, it, expect } from "vitest";
import {
  generateInterDepartmentalReferral,
  synthesizeMultidisciplinaryPlan,
} from "./service";

describe("Polyclinic Hub & Cross-Specialty Care Module", () => {
  describe("generateInterDepartmentalReferral", () => {
    it("generates an urgent inter-departmental referral with same-day priority window", () => {
      const result = generateInterDepartmentalReferral({
        sourceModule: "general",
        destinationModule: "cardiology",
        patientId: "pat-123",
        referringDoctorId: "doc-1",
        referringDoctorName: "د. هاني عثمان",
        urgency: "urgent",
        clinicalIndication: "اشتباه متلازمة شريان تاجي حادة مع ألم صدري وتغيرات تخطيطية",
        targetClinicalQuestion: "تقييم عاجل وقسطرة قلبية تشخيصية فورية",
      });

      expect(result.urgency).toBe("urgent");
      expect(result.maxResponseWindowHours).toBe(2);
      expect(result.requiresImmediateTriage).toBe(true);
      expect(result.urgencyLabel.ar).toContain("عاجلة");
      expect(result.handoverProtocolAdvice.ar).toContain("Urgent Priority Queue");
    });

    it("generates a routine referral for chronic follow-up", () => {
      const result = generateInterDepartmentalReferral({
        sourceModule: "general",
        destinationModule: "optical",
        patientId: "pat-456",
        referringDoctorId: "doc-1",
        referringDoctorName: "د. هاني عثمان",
        urgency: "routine",
        clinicalIndication: "فحص قاع العين الدوري السنوي لمريض سكري من النوع الثاني",
        targetClinicalQuestion: "فحص اعتلال الشبكية السكري وتصوير قاع العين",
      });

      expect(result.urgency).toBe("routine");
      expect(result.maxResponseWindowHours).toBe(168);
      expect(result.requiresImmediateTriage).toBe(false);
    });

    it("prevents referral to the same department", () => {
      expect(() =>
        generateInterDepartmentalReferral({
          sourceModule: "cardiology",
          destinationModule: "cardiology",
          patientId: "pat-123",
          referringDoctorId: "doc-1",
          referringDoctorName: "د. مجدي حاتم",
          urgency: "routine",
          clinicalIndication: "مراجعة متابعة روتينية",
          targetClinicalQuestion: "متابعة",
        })
      ).toThrow("cannot be the same");
    });
  });

  describe("synthesizeMultidisciplinaryPlan", () => {
    it("synthesizes a critical cross-specialty plan when high/critical risk is present", () => {
      const result = synthesizeMultidisciplinaryPlan({
        patientId: "pat-999",
        findings: [
          {
            moduleId: "cardiology",
            specialtyNameAr: "أمراض القلب",
            diagnoses: ["Heart Failure with reduced EF 35%", "Atrial Fibrillation"],
            riskTier: "critical",
            keyNotes: "احتقان رئوي متكرر",
          },
          {
            moduleId: "general",
            specialtyNameAr: "الباطنة العامة",
            diagnoses: ["Type 2 Diabetes", "Chronic Kidney Disease Stage G3b"],
            riskTier: "high",
            keyNotes: "ارتفاع الكرياتينين والزلال البولي",
          },
          {
            moduleId: "optical",
            specialtyNameAr: "العيون والبصريات",
            diagnoses: ["Non-proliferative Diabetic Retinopathy"],
            riskTier: "medium",
            keyNotes: "متابعة كل 6 أشهر",
          },
        ],
      });

      expect(result.activeSpecialtiesCount).toBe(3);
      expect(result.highestRiskTier).toBe("critical");
      expect(result.coordinationStatus.ar).toContain("MDT Urgent Conference");
      expect(result.unifiedActionItems).toHaveLength(3);
      expect(result.unifiedActionItems[0].priority).toBe("immediate");
    });
  });
});
