import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerPrescriptionVerification,
  verifyPrescriptionToken,
  revokePrescriptionVerification,
  getPrescriptionVerificationUrl,
  computePrescriptionChecksum,
  _resetPrescriptionsStore,
  type PrescriptionVerificationInput,
} from '../qr-service';

describe('Prescription Anti-Counterfeiting End-to-End Workflow', () => {
  const cairoPediatricRx: PrescriptionVerificationInput = {
    clinicId: 'clinic-cairo-hope',
    letterhead: {
      clinicName: 'عيادات الأمل التخصصية',
      doctorName: 'د. تامر الشناوي',
      title: 'استشاري طب الأطفال',
      specialty: 'طب الأطفال',
      phone: '+201012345678',
      address: '15 شارع النصر، المعادي، القاهرة',
    },
    patient: {
      name: 'زين علي كمال',
      age: '3 سنوات',
      gender: 'ذكر',
      patientId: 'pat-cairo-001',
    },
    visitDate: '2026-11-01T10:00:00.000Z',
    diagnosis: 'التهاب الشعب الهوائية الحاد',
    items: [
      {
        medicationName: 'Amoxicillin 250mg/5ml',
        dose: '5 مل',
        frequency: 'كل 8 ساعات',
        duration: '7 أيام',
        instructions: 'تناول الدواء بانتظام بعد الرضاعة/الوجبة',
      },
      {
        medicationName: 'Ventolin Syrup 2mg/5ml',
        dose: '2.5 مل',
        frequency: 'كل 8 ساعات عند اللزوم',
        duration: '5 أيام',
        instructions: 'موسع للشعب الهوائية عند السعال الشديد',
      },
    ],
    advice: 'الإكثار من السوائل الدافئة والابتعاد عن مجاري الهواء الباردة',
    followUpDate: '2026-11-08',
  };

  beforeEach(() => {
    _resetPrescriptionsStore();
  });

  it('allows pharmacists to verify doctor authenticity, clinic credentials, and medication list', () => {
    // 1. Doctor registers prescription in the clinic system
    const record = registerPrescriptionVerification(cairoPediatricRx);
    expect(record.token).toMatch(/^[0-9a-f]{32}$/);

    const verificationUrl = getPrescriptionVerificationUrl(record.token, 'https://med.clinic');
    expect(verificationUrl).toBe(`https://med.clinic/share/rx/${record.token}`);

    // 2. External Pharmacist scans QR code and verifies token
    const verification = verifyPrescriptionToken(record.token);
    expect(verification.success).toBe(true);
    expect(verification.prescription).toBeDefined();

    const rx = verification.prescription!;
    expect(rx.letterhead.clinicName).toBe('عيادات الأمل التخصصية');
    expect(rx.letterhead.doctorName).toBe('د. تامر الشناوي');
    expect(rx.patient.name).toBe('زين علي كمال');
    expect(rx.items).toHaveLength(2);
    expect(rx.items[0].medicationName).toBe('Amoxicillin 250mg/5ml');
    expect(rx.items[0].dose).toBe('5 مل');
    expect(rx.status).toBe('verified');
  });

  it('detects tampering if prescription items or dosages are altered outside the system', () => {
    const record = registerPrescriptionVerification(cairoPediatricRx);

    // Simulate database tampering
    record.items[0].dose = '15 مل'; // dangerous overdosing tampering!

    const verification = verifyPrescriptionToken(record.token);
    expect(verification.success).toBe(false);
    expect(verification.errorCode).toBe('TAMPERED');
    expect(verification.errorAr).toContain('تنبيه أمان');
  });

  it('prevents dispensing when prescription is revoked by the prescribing physician', () => {
    const record = registerPrescriptionVerification(cairoPediatricRx);

    // Doctor updates treatment plan and cancels previous Rx
    const revoked = revokePrescriptionVerification(
      record.token,
      'تم تغيير المضاد الحيوي إلى سيفالوسبورين نظراً لظهور حساسية'
    );
    expect(revoked).toBe(true);

    const verification = verifyPrescriptionToken(record.token);
    expect(verification.success).toBe(false);
    expect(verification.errorCode).toBe('REVOKED');
    expect(verification.errorAr).toContain('تغيير المضاد الحيوي');
  });
});
