import type { AttendanceStatus, Lesson } from '../db/types';

export type Deviation = Exclude<AttendanceStatus, 'present'>;

export const STATUS: Record<Deviation, { label: string; short: string; tile: string; dot: string }> = {
  absent: { label: 'Fehlt', short: 'F', tile: 'bg-red-600 text-white', dot: 'bg-red-600' },
  excused: { label: 'Entschuldigt', short: 'E', tile: 'bg-orange-500 text-white', dot: 'bg-orange-500' },
  late: { label: 'Verspätet', short: 'V', tile: 'bg-yellow-400 text-slate-900', dot: 'bg-yellow-400' },
  noKit: { label: 'Ohne Sportzeug', short: 'S', tile: 'bg-violet-600 text-white', dot: 'bg-violet-600' },
  injured: { label: 'Verletzt / Attest', short: 'A', tile: 'bg-sky-600 text-white', dot: 'bg-sky-600' },
};
export const DEVIATIONS = Object.keys(STATUS) as Deviation[];

/** Kann aktiv mitmachen (für Teams etc.) */
export const canParticipate = (s: Deviation | undefined) => !s || s === 'late';

export function attendanceStats(lessons: Lesson[], studentId: string) {
  const counts: Record<Deviation, number> = { absent: 0, excused: 0, late: 0, noKit: 0, injured: 0 };
  let total = 0;
  for (const l of lessons) {
    total++;
    const s = l.attendance[studentId];
    if (s) counts[s]++;
  }
  return { counts, total };
}
