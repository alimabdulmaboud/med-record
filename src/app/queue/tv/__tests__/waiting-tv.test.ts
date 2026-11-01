import { describe, it, expect } from 'vitest';
import {
  maskPatientNameForTv,
  extractTvQueueState,
  shouldTriggerChime,
} from '../tv-helpers';
import type { QueueEntry, QueueClinicSettings } from '@/lib/queue/types';

describe('Waiting Room TV Helper Functions', () => {
  const defaultSettings: QueueClinicSettings = {
    arrive_before_minutes: 15,
    skip_alert_minutes: 60,
    urgent_enabled: true,
    urgent_fee_multiplier: 3,
    end_of_day_time: '22:00',
  };

  const sampleEntries: QueueEntry[] = [
    {
      id: 'q-1',
      clinicId: 'clinic-1',
      patientId: 'p-1',
      patientName: 'عمر أحمد خليل',
      doctorId: 'doc-1',
      state: 'in_consultation',
      priority: 'normal',
      orderIndex: 0,
      autoClosed: false,
      createdAt: '2026-11-01T10:00:00Z',
      updatedAt: '2026-11-01T10:30:00Z',
      calledTime: '2026-11-01T10:30:00Z',
    },
    {
      id: 'q-2',
      clinicId: 'clinic-1',
      patientId: 'p-2',
      patientName: 'ياسين كريم شريف',
      doctorId: 'doc-1',
      state: 'waiting',
      priority: 'normal',
      orderIndex: 1,
      autoClosed: false,
      createdAt: '2026-11-01T10:05:00Z',
      updatedAt: '2026-11-01T10:05:00Z',
      arrivalTime: '2026-11-01T10:05:00Z',
    },
    {
      id: 'q-3',
      clinicId: 'clinic-1',
      patientId: 'p-3',
      patientName: 'نور أحمد سالم',
      doctorId: 'doc-2',
      state: 'waiting',
      priority: 'urgent',
      orderIndex: 2,
      autoClosed: false,
      createdAt: '2026-11-01T10:10:00Z',
      updatedAt: '2026-11-01T10:10:00Z',
      arrivalTime: '2026-11-01T10:10:00Z',
    },
    {
      id: 'q-4',
      clinicId: 'clinic-1',
      patientId: 'p-4',
      patientName: 'مريم طارق سعيد',
      doctorId: 'doc-1',
      state: 'completed',
      priority: 'normal',
      orderIndex: 3,
      autoClosed: false,
      createdAt: '2026-11-01T09:30:00Z',
      updatedAt: '2026-11-01T10:00:00Z',
    },
  ];

  describe('extractTvQueueState', () => {
    it('correctly splits entries into active consultations and upcoming waiting queue', () => {
      const tvState = extractTvQueueState(sampleEntries, defaultSettings);

      expect(tvState.activeConsultations).toHaveLength(1);
      expect(tvState.activeConsultations[0].patientName).toBe('عمر أحمد خليل');
      expect(tvState.activeConsultations[0].state).toBe('in_consultation');

      expect(tvState.upcomingWaiting).toHaveLength(2);
      // q-3 has urgent priority, so pure queue engine places it ahead of normal q-2
      expect(tvState.upcomingWaiting[0].id).toBe('q-3');
      expect(tvState.upcomingWaiting[1].id).toBe('q-2');

      // Completed / Left / Cancelled entries must be excluded from TV queue
      const completedFound = tvState.upcomingWaiting.some((e) => e.state === 'completed');
      expect(completedFound).toBe(false);
    });

    it('filters TV state by doctor if doctorId is provided', () => {
      const tvStateDoc1 = extractTvQueueState(sampleEntries, defaultSettings, 'doc-1');
      expect(tvStateDoc1.activeConsultations).toHaveLength(1);
      expect(tvStateDoc1.upcomingWaiting).toHaveLength(1);
      expect(tvStateDoc1.upcomingWaiting[0].id).toBe('q-2');

      const tvStateDoc2 = extractTvQueueState(sampleEntries, defaultSettings, 'doc-2');
      expect(tvStateDoc2.activeConsultations).toHaveLength(0);
      expect(tvStateDoc2.upcomingWaiting).toHaveLength(1);
      expect(tvStateDoc2.upcomingWaiting[0].id).toBe('q-3');
    });
  });

  describe('maskPatientNameForTv', () => {
    const fullName = 'عمر أحمد خليل';

    it('returns full name when mode is full', () => {
      expect(maskPatientNameForTv(fullName, 'full')).toBe('عمر أحمد خليل');
    });

    it('returns first name only when mode is first_name', () => {
      expect(maskPatientNameForTv(fullName, 'first_name')).toBe('عمر');
    });

    it('returns first name and initial when mode is initials', () => {
      expect(maskPatientNameForTv(fullName, 'initials')).toBe('عمر أ.');
    });

    it('returns ticket number fallback when mode is ticket_only', () => {
      expect(maskPatientNameForTv(fullName, 'ticket_only', '12')).toBe('تذكرة رقم 12');
    });
  });

  describe('shouldTriggerChime', () => {
    it('triggers chime when active patient changes', () => {
      expect(shouldTriggerChime('q-1', 'q-2')).toBe(true);
      expect(shouldTriggerChime(null, 'q-1')).toBe(true);
      expect(shouldTriggerChime('q-1', 'q-1')).toBe(false);
      expect(shouldTriggerChime('q-1', null)).toBe(false);
    });
  });
});
