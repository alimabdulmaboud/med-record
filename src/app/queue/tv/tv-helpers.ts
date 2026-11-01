import { computeQueueOrder } from '@/lib/queue/engine';
import type { QueueClinicSettings, QueueEntry } from '@/lib/queue/types';

export type TvPrivacyMode = 'full' | 'first_name' | 'initials' | 'ticket_only';

export interface TvQueueState {
  activeConsultations: QueueEntry[];
  upcomingWaiting: QueueEntry[];
}

/**
 * Filters and partitions the live queue into active consultations and upcoming waiting entries.
 */
export function extractTvQueueState(
  entries: QueueEntry[],
  settings: QueueClinicSettings,
  doctorFilter?: string
): TvQueueState {
  // 1. Filter by doctor if requested
  const filtered = doctorFilter && doctorFilter !== 'all'
    ? entries.filter((e) => e.doctorId === doctorFilter)
    : entries;

  // 2. Active consultations currently inside with a doctor
  const activeConsultations = filtered.filter((e) => e.state === 'in_consultation');

  // 3. Compute order for waiting patients using the pure queue engine
  const computed = computeQueueOrder(filtered, settings);
  const upcomingWaiting = computed.filter((e) => e.state === 'waiting');

  return {
    activeConsultations,
    upcomingWaiting,
  };
}

/**
 * Masks patient names to respect patient confidentiality in public waiting areas.
 */
export function maskPatientNameForTv(
  name: string,
  mode: TvPrivacyMode = 'first_name',
  ticketNumber?: string | number
): string {
  if (!name || name.trim() === '') {
    return ticketNumber ? `تذكرة رقم ${ticketNumber}` : 'مريض';
  }

  const parts = name.trim().split(/\s+/);

  switch (mode) {
    case 'full':
      return name;

    case 'first_name':
      return parts[0];

    case 'initials':
      if (parts.length === 1) return parts[0];
      return `${parts[0]} ${parts[1].charAt(0)}.`;

    case 'ticket_only':
      return ticketNumber ? `تذكرة رقم ${ticketNumber}` : parts[0];

    default:
      return parts[0];
  }
}

/**
 * Determines whether a transition warranting an auditory chime has occurred.
 */
export function shouldTriggerChime(
  prevActiveId: string | null,
  nextActiveId: string | null
): boolean {
  if (!nextActiveId) return false;
  return prevActiveId !== nextActiveId;
}

/**
 * Plays a pleasant, two-tone synthetic hospital chime using the Web Audio API.
 * Frequency 1: 587.33 Hz (D5)
 * Frequency 2: 880.00 Hz (A5)
 * Zero external MP3 or network dependencies.
 */
export function playHospitalChime(): void {
  if (typeof window === 'undefined') return;

  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Audio suspended until user gesture
      });
    }

    const now = ctx.currentTime;

    // Tone 1: D5 (587.33 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.exponentialRampToValueAtTime(0.3, now + 0.05);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.6);

    // Tone 2: A5 (880.00 Hz) - slightly delayed ding-dong effect
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880.0, now + 0.28);
    gain2.gain.setValueAtTime(0.001, now + 0.28);
    gain2.gain.exponentialRampToValueAtTime(0.35, now + 0.33);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.28);
    osc2.stop(now + 1.25);
  } catch (err) {
    console.warn('Audio chime playback failed:', err);
  }
}
