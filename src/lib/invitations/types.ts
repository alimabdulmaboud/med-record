export type UserRole = "platform_admin" | "clinic_owner" | "doctor" | "receptionist";

export type InvitationStatus = "pending" | "accepted" | "expired" | "revoked";

export interface InvitationRecord {
  id: string;
  email: string;
  clinic_id: string;
  roles: UserRole[];
  specialty?: string;
  token: string;
  invited_by: string;
  status: InvitationStatus;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface ClinicalSpecialtyOption {
  id: string;
  labelAr: string;
  labelEn: string;
  badge: string;
}

export const CLINICAL_SPECIALTIES: ClinicalSpecialtyOption[] = [
  { id: "all", labelAr: "مجمع العيادات الشامل (كافة التخصصات)", labelEn: "Polyclinic Hub", badge: "🏥 مجمع شامل" },
  { id: "pediatrics", labelAr: "طب الأطفال وحديثي الولادة", labelEn: "Pediatrics", badge: "👶 أطفال" },
  { id: "nutrition", labelAr: "التغذية السريرية والعلاجية", labelEn: "Clinical Nutrition", badge: "🥗 تغذية" },
  { id: "cardiology", labelAr: "أمراض القلب والأوعية الدموية", labelEn: "Cardiology", badge: "❤️ قلب" },
  { id: "obstetrics_gynecology", labelAr: "النساء والتوليد ورعاية الأجنة", labelEn: "Obstetrics & Gynecology", badge: "🤰 نساء وتوليد" },
  { id: "dermatology", labelAr: "الأمراض الجلدية والتجميل والليزر", labelEn: "Dermatology", badge: "🧴 جلدية وتجميل" },
  { id: "dental", labelAr: "طب وجراحة الفم والأسنان", labelEn: "Dental Surgery", badge: "🦷 أسنان" },
  { id: "psychiatry", labelAr: "الطب النفسي والصحة النفسية", labelEn: "Psychiatry", badge: "🧠 طب نفسي" },
  { id: "optical", labelAr: "طب وجراحة العيون والبصريات", labelEn: "Ophthalmology & Optical", badge: "👁️ عيون وبصريات" },
  { id: "general", labelAr: "الباطنة العامة وطب الأسرة", labelEn: "General Medicine", badge: "🩺 باطنة عامة" },
  { id: "otolaryngology", labelAr: "الأنف والأذن والحنجرة (ENT)", labelEn: "Otolaryngology", badge: "👂 أنف وأذن" },
  { id: "physiotherapy", labelAr: "العلاج الطبيعي والتأهيل الحركي", labelEn: "Physiotherapy", badge: "🏃 علاج طبيعي" },
];

export interface CreateInvitationInput {
  email: string;
  clinicId: string;
  roles: UserRole[];
  specialty?: string;
  actor: {
    id: string;
    clinicId: string | null;
    roles: UserRole[];
  };
}

export interface AcceptInvitationInput {
  token: string;
  fullName: string;
  password: string;
  phone?: string;
  specialty?: string;
}

export interface AuditLogEntry {
  id?: string;
  clinic_id: string | null;
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  before_state?: Record<string, any> | null;
  after_state?: Record<string, any> | null;
  metadata?: Record<string, any>;
  created_at?: string;
}

export type InvitationErrorCode =
  | "NOT_FOUND"
  | "EXPIRED"
  | "REVOKED"
  | "ALREADY_ACCEPTED"
  | "TENANT_MISMATCH"
  | "INSUFFICIENT_PERMISSIONS"
  | "INVALID_INPUT";
