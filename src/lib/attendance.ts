import type { AttendanceStatus, Lesson } from '../db/types';
import { todayISO } from './dates';

/** Zählt für Anwesenheit & Statistik: nicht ausgefallen und nicht in der Zukunft. */
export const isHeld = (l: Lesson, today = todayISO()) => !l.cancelled && l.date <= today;

export type Deviation = Exclude<AttendanceStatus, 'present'>;

export const STATUS: Record<Deviation, { label: string; short: string; tile: string; dot: string }> = {
  absent: { label: 'Fehlt', short: 'F', tile: 'bg-red-600 text-white', dot: 'bg-red-600' },
  excused: { label: 'Entschuldigt', short: 'E', tile: 'bg-orange-500 text-white', dot: 'bg-orange-500' },
  late: { label: 'Verspätet', short: 'V', tile: 'bg-yellow-400 text-slate-900', dot: 'bg-yellow-400' },
  noKit: { label: 'Ohne Sportzeug', short: 'S', tile: 'bg-violet-600 text-white', dot: 'bg-violet-600' },
  injured: { label: 'Verletzt / Attest', short: 'A', tile: 'bg-sky-600 text-white', dot: 'bg-sky-600' },
  inactiveExcused: { label: 'Inaktiv entschuldigt', short: 'IE', tile: 'bg-slate-500 text-white', dot: 'bg-slate-500' },
  inactiveUnexcused: { label: 'Inaktiv unentschuldigt', short: 'IU', tile: 'bg-pink-700 text-white', dot: 'bg-pink-700' },
};
export const DEVIATIONS = Object.keys(STATUS) as Deviation[];

/** Kann aktiv mitmachen (für Teams etc.) */
export const canParticipate = (s: Deviation | undefined) => !s || s === 'late';

export function attendanceStats(lessons: Lesson[], studentId: string) {
  const counts = Object.fromEntries(DEVIATIONS.map((k) => [k, 0])) as Record<Deviation, number>;
  let total = 0;
  const today = todayISO();
  for (const l of lessons) {
    if (!isHeld(l, today)) continue;
    total++;
    const s = l.attendance[studentId];
    if (s) counts[s]++;
  }
  return { counts, total };
}
