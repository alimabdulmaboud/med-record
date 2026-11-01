import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateVerificationToken,
  computePrescriptionChecksum,
  registerPrescriptionVerification,
  verifyPrescriptionToken,
  revokePrescriptionVerification,
  getPrescriptionVerificationUrl,
  _resetPrescriptionsStore,
  type PrescriptionVerificationInput,
} from '../qr-service';

describe('Prescription QR Anti-Counterfeit Service', () => {
  const sampleInput: PrescriptionVerificationInput = {
    clinicId: 'clinic-cairo-1',
    letterhead: {
      clinicName: 'عيادات النيل التخصصية',
      doctorName: 'د. تامر الشناوي',
      title: 'استشاري طب الأطفال وحديثي الولادة',
      specialty: 'طب الأطفال',
      phone: '01012345678',
      address: 'الدقي - الجيزة - مصر',
    },
    patient: {
      name: 'عمر أحمد خليل',
      age: '4 سنوات',
      gender: 'ذكر',
      patientId: 'pat-99',
    },
    visitDate: '2026-11-01',
    diagnosis: 'التهاب حاد في الحلق واللوزتين',
    items: [
      {
        medicationName: 'Augmentin 312mg/5ml',
        dose: '5 مل',
        frequency: 'كل 12 ساعة',
        duration: '7 أيام',
        instructions: 'يؤخذ بعد الأكل مع شرب كميات وفيرة من الماء',
      },
      {
        medicationName: 'Cetal 250mg/5ml',
        dose: '4 مل',
        frequency: 'عند اللزوم كل 6 ساعات',
        duration: '3 أيام',
        instructions: 'لخفض الحرارة في حالة تجاوز 38.5 درجة',
      },
    ],
    advice: 'الراحة التامة وتناول السوائل الدافئة والابتعاد عن المشروبات الباردة',
    followUpDate: '2026-11-08',
  };

  beforeEach(() => {
    _resetPrescriptionsStore();
  });

  it('generates a 32-character cryptographic hexadecimal token', () => {
    const token1 = generateVerificationToken();
    const token2 = generateVerificationToken();

    expect(token1).toHaveLength(32);
    expect(token2).toHaveLength(32);
    expect(token1).toMatch(/^[0-9a-f]{32}$/);
    expect(token1).not.toBe(token2);
  });

  it('computes a deterministic integrity checksum and flags tampering', () => {
    const checksum1 = computePrescriptionChecksum(sampleInput);
    const checksum2 = computePrescriptionChecksum(sampleInput);
    expect(checksum1).toBe(checksum2);

    // Tampered medication dose
    const tamperedInput = {
      ...sampleInput,
      items: [
        {
          ...sampleInput.items[0],
          dose: '10 مل', // tampered dose
        },
        sampleInput.items[1],
      ],
    };
    const tamperedChecksum = computePrescriptionChecksum(tamperedInput);
    expect(tamperedChecksum).not.toBe(checksum1);
  });

  it('registers and verifies an authentic prescription', () => {
    const record = registerPrescriptionVerification(sampleInput);

    expect(record.token).toHaveLength(32);
    expect(record.status).toBe('verified');
    expect(record.patient.name).toBe('عمر أحمد خليل');
    expect(record.items).toHaveLength(2);
    expect(record.checksum).toBeTruthy();

    const verifyResult = verifyPrescriptionToken(record.token);
    expect(verifyResult.success).toBe(true);
    expect(verifyResult.prescription).toBeDefined();
    expect(verifyResult.prescription?.patient.name).toBe('عمر أحمد خليل');
    expect(verifyResult.prescription?.letterhead.doctorName).toBe('د. تامر الشناوي');
    expect(verifyResult.prescription?.status).toBe('verified');
  });

  it('returns NOT_FOUND for an unseeded or invalid token', () => {
    const result = verifyPrescriptionToken('00000000000000000000000000000000');
    expect(result.success).toBe(false);
    expect(result.errorCode).toBe('NOT_FOUND');
    expect(result.errorAr).toContain('غير موجود');
  });

  it('revokes an altered or cancelled prescription', () => {
    const record = registerPrescriptionVerification(sampleInput);
    const revoked = revokePrescriptionVerification(record.token, 'تم إلغاء الروشتة وتعديل الجرعة من قبل الطبيب');

    expect(revoked).toBe(true);

    const verifyResult = verifyPrescriptionToken(record.token);
    expect(verifyResult.success).toBe(false);
    expect(verifyResult.errorCode).toBe('REVOKED');
    expect(verifyResult.errorAr).toMatch(/إلغاء|ملغاة/);
  });

  it('generates the correct verification URL', () => {
    const record = registerPrescriptionVerification(sampleInput);
    const url = getPrescriptionVerificationUrl(record.token);
    expect(url).toBe(`/share/rx/${record.token}`);

    const absoluteUrl = getPrescriptionVerificationUrl(record.token, 'https://med.clinic');
    expect(absoluteUrl).toBe(`https://med.clinic/share/rx/${record.token}`);
  });
});
