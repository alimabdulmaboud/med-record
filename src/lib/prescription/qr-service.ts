/**
 * Prescription Anti-Counterfeit Verification & QR Service
 * Manages 32-character cryptographic verification tokens,
 * deterministic content integrity checksums, and public verification resolution.
 */

export interface PrescriptionVerificationItem {
  medicationName: string;
  dose?: string;
  frequency?: string;
  duration?: string;
  instructions?: string;
}

export interface PrescriptionVerificationLetterhead {
  clinicName: string;
  doctorName: string;
  title: string;
  specialty: string;
  phone: string;
  address: string;
  logoUrl?: string | null;
}

export interface PrescriptionVerificationPatient {
  name: string;
  age?: string | number;
  gender?: string;
  patientId: string;
}

export interface PrescriptionVerificationInput {
  clinicId: string;
  letterhead: PrescriptionVerificationLetterhead;
  patient: PrescriptionVerificationPatient;
  visitDate: string;
  diagnosis?: string;
  items: PrescriptionVerificationItem[];
  advice?: string;
  followUpDate?: string;
}

export interface PrescriptionVerificationPayload extends PrescriptionVerificationInput {
  token: string;
  createdAt: string;
  checksum: string;
  status: 'verified' | 'revoked' | 'expired';
  revocationReason?: string;
}

export interface VerifyPrescriptionResult {
  success: boolean;
  prescription?: PrescriptionVerificationPayload;
  errorCode?: 'NOT_FOUND' | 'EXPIRED' | 'REVOKED' | 'TAMPERED';
  errorAr?: string;
}

// ==============================================================================
// Token Generation (32-character Hexadecimal)
// ==============================================================================

export function generateVerificationToken(bytesLength = 16): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(bytesLength);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return Array.from({ length: bytesLength * 2 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
}

// ==============================================================================
// Deterministic Content Integrity Checksum (Cross-Platform)
// ==============================================================================

export function computePrescriptionChecksum(input: PrescriptionVerificationInput): string {
  const normalized = JSON.stringify({
    d: input.letterhead.doctorName.trim(),
    c: input.letterhead.clinicName.trim(),
    p: input.patient.name.trim(),
    v: input.visitDate.trim(),
    diag: (input.diagnosis || '').trim(),
    items: input.items.map((it) => ({
      n: it.medicationName.trim(),
      d: (it.dose || '').trim(),
      f: (it.frequency || '').trim(),
      u: (it.duration || '').trim(),
      i: (it.instructions || '').trim(),
    })),
    adv: (input.advice || '').trim(),
    fol: (input.followUpDate || '').trim(),
  });

  // 4-Pass 128-bit hash with bit avalanche
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  let h3 = 0x62a9d9e1;
  let h4 = 0x7b8564b9;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
    h3 = Math.imul(h3 ^ ch, 974241287);
    h4 = Math.imul(h4 ^ ch, 2147483647);
  }

  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h3 ^ (h3 >>> 13), 3266489909);
  h3 = Math.imul(h3 ^ (h3 >>> 16), 2246822507) ^ Math.imul(h4 ^ (h4 >>> 13), 3266489909);
  h4 = Math.imul(h4 ^ (h4 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  const p3 = (h3 >>> 0).toString(16).padStart(8, '0');
  const p4 = (h4 >>> 0).toString(16).padStart(8, '0');

  return `rx_${p1}${p2}${p3}${p4}`;
}

// ==============================================================================
// In-Memory Storage & Persistence Store
// ==============================================================================

const STORAGE_KEY = 'med_prescription_verifications';

let inMemoryStore: Map<string, PrescriptionVerificationPayload> = new Map();

function saveToBrowserStorage(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const arr = Array.from(inMemoryStore.values());
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
    } catch {
      // Storage quota or private mode fallback
    }
  }
}

function loadFromBrowserStorage(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr: PrescriptionVerificationPayload[] = JSON.parse(raw);
        arr.forEach((item) => inMemoryStore.set(item.token, item));
      }
    } catch {
      // ignore parsing error
    }
  }
}

// Load on initialization if in browser
loadFromBrowserStorage();

export function _resetPrescriptionsStore(): void {
  inMemoryStore.clear();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

// ==============================================================================
// Register & Verify Operations
// ==============================================================================

export function registerPrescriptionVerification(
  input: PrescriptionVerificationInput,
  customToken?: string
): PrescriptionVerificationPayload {
  const token = customToken || generateVerificationToken();
  const checksum = computePrescriptionChecksum(input);

  const payload: PrescriptionVerificationPayload = {
    ...input,
    token,
    createdAt: new Date().toISOString(),
    checksum,
    status: 'verified',
  };

  inMemoryStore.set(token, payload);
  saveToBrowserStorage();

  return payload;
}

export function verifyPrescriptionToken(token: string): VerifyPrescriptionResult {
  if (!token) {
    return {
      success: false,
      errorCode: 'NOT_FOUND',
      errorAr: 'رمز التحقق مفقود أو غير صحيح.',
    };
  }

  // Ensure browser storage is rechecked if memory was reloaded
  if (!inMemoryStore.has(token)) {
    loadFromBrowserStorage();
  }

  const record = inMemoryStore.get(token);

  if (!record) {
    return {
      success: false,
      errorCode: 'NOT_FOUND',
      errorAr: 'الروشتة المطلوبة غير موجودة أو لم يتم اعتمادها برقم التحقق هذا.',
    };
  }

  if (record.status === 'revoked') {
    return {
      success: false,
      prescription: record,
      errorCode: 'REVOKED',
      errorAr: record.revocationReason || 'هذه الروشتة تم إلغاؤها من قبل العيادة وتعديل خطة العلاج.',
    };
  }

  // Integrity Check: ensure checksum matches current values
  const currentChecksum = computePrescriptionChecksum(record);
  if (currentChecksum !== record.checksum) {
    return {
      success: false,
      prescription: record,
      errorCode: 'TAMPERED',
      errorAr: 'تنبيه أمان: تم تعديل بيانات هذه الروشتة خارج النظام الطبي المعتمد.',
    };
  }

  return {
    success: true,
    prescription: record,
  };
}

export function revokePrescriptionVerification(token: string, reason?: string): boolean {
  if (!inMemoryStore.has(token)) {
    loadFromBrowserStorage();
  }

  const record = inMemoryStore.get(token);
  if (!record) return false;

  record.status = 'revoked';
  record.revocationReason = reason || 'تم إلغاء الروشتة من قبل الطبيب المعالج.';
  inMemoryStore.set(token, record);
  saveToBrowserStorage();

  return true;
}

export function getPrescriptionVerificationUrl(token: string, baseUrl?: string): string {
  const path = `/share/rx/${token}`;
  if (baseUrl) {
    return `${baseUrl.replace(/\/$/, '')}${path}`;
  }
  return path;
}
