import type { Settings, TimetableSlot } from '../db/types';
import { fromISO, isoWeek, nowHHMM, toISO, weekday } from './dates';

export function weekTypeFor(date: Date, s: Settings): 'A' | 'B' | null {
  if (s.abWeeks === 'off') return null;
  const even = isoWeek(date) % 2 === 0;
  return (s.abWeeks === 'even-is-A') === even ? 'A' : 'B';
}

export function slotsForDate(slots: TimetableSlot[], iso: string, s: Settings) {
  const d = fromISO(iso);
  const wt = weekTypeFor(d, s);
  return slots
    .filter((x) => x.weekday === weekday(d) && (x.weekType === 'all' || !wt || x.weekType === wt))
    .sort((a, b) => a.start.localeCompare(b.start));
}

export interface UpcomingSlot { slot: TimetableSlot; date: string; state: 'now' | 'next' | 'later' }

/** Laufende bzw. nächste Stunde (heute oder in den nächsten 7 Tagen). */
export function nextSlot(slots: TimetableSlot[], s: Settings): UpcomingSlot | undefined {
  const now = nowHHMM();
  for (let i = 0; i < 8; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = toISO(d);
    for (const slot of slotsForDate(slots, iso, s)) {
      if (i === 0 && slot.end <= now) continue;
      const state = i === 0 && slot.start <= now ? 'now' : i === 0 ? 'next' : 'later';
      return { slot, date: iso, state };
    }
  }
  return undefined;
}
