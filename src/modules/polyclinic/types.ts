/**
 * Polyclinic Hub & Cross-Specialty Care Coordination Domain Types
 * Verified against Joint Commission International (JCI) Care Coordination & Handover Standards,
 * and WHO Integrated Health Services Guidelines.
 */

import { ModuleId } from "../registry";

export type ReferralUrgency = "routine" | "priority" | "urgent";

export interface InterDepartmentalReferralInput {
  referralId?: string;
  sourceModule: ModuleId;
  destinationModule: ModuleId;
  patientId: string;
  referringDoctorId: string;
  referringDoctorName: string;
  urgency: ReferralUrgency;
  clinicalIndication: string;
  targetClinicalQuestion: string;
  attachedDiagnosticsSummary?: string;
}

export interface InterDepartmentalReferralResult {
  referralId: string;
  sourceModule: ModuleId;
  destinationModule: ModuleId;
  urgency: ReferralUrgency;
  urgencyLabel: {
    ar: string;
    en: string;
  };
  maxResponseWindowHours: number;
  transferSummary: {
    ar: string;
    en: string;
  };
  requiresImmediateTriage: boolean;
  handoverProtocolAdvice: {
    ar: string;
    en: string;
  };
}

export interface PatientSpecialtyFinding {
  moduleId: ModuleId;
  specialtyNameAr: string;
  diagnoses: string[];
  riskTier: "low" | "medium" | "high" | "critical";
  keyNotes: string;
}

export interface MultidisciplinaryPlanInput {
  patientId: string;
  findings: PatientSpecialtyFinding[];
}

export interface MultidisciplinaryPlanResult {
  patientId: string;
  activeSpecialtiesCount: number;
  highestRiskTier: "low" | "medium" | "high" | "critical";
  coordinationStatus: {
    ar: string;
    en: string;
  };
  unifiedActionItems: Array<{
    priority: "immediate" | "scheduled" | "routine";
    responsibleSpecialty: ModuleId;
    actionAr: string;
    actionEn: string;
  }>;
}

export interface PolyclinicModuleConfig {
  id: "polyclinic";
  enableCrossDepartmentReferrals: boolean;
  enableMultidisciplinaryPlans: boolean;
}
