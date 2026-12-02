import type { Discipline, Gender, GradeTable, Unit } from '../db/types';

export const UNITS: { value: Unit; label: string; better: 'lower' | 'higher' }[] = [
  { value: 's', label: 'Sekunden', better: 'lower' },
  { value: 'min', label: 'Minuten:Sekunden', better: 'lower' },
  { value: 'm', label: 'Meter', better: 'higher' },
  { value: 'cm', label: 'Zentimeter', better: 'higher' },
  { value: 'reps', label: 'Wiederholungen', better: 'higher' },
  { value: 'pts', label: 'Punkte', better: 'higher' },
];
export const unitShort: Record<Unit, string> = { s: 's', min: 'min', m: 'm', cm: 'cm', reps: 'x', pts: 'P.' };

/** Akzeptiert "7,85", "7.85", "12:30" (mm:ss) – Zeiten werden in Sekunden gespeichert. */
export function parseValue(unit: Unit, raw: string): number | undefined {
  const s = raw.trim().replace(',', '.');
  if (!s) return undefined;
  if (s.includes(':')) {
    const [m, sec] = s.split(':');
    const v = Number(m) * 60 + Number(sec || 0);
    return Number.isFinite(v) ? v : undefined;
  }
  const v = Number(s);
  if (!Number.isFinite(v)) return undefined;
  return unit === 'min' ? v * 60 : v; // "12" bei Minuten = 12 min
}

export function formatValue(unit: Unit, v: number | undefined): string {
  if (v === undefined || v === null || Number.isNaN(v)) return '';
  switch (unit) {
    case 'min': {
      const m = Math.floor(v / 60);
      const s = v - m * 60;
      return `${m}:${s < 10 ? '0' : ''}${Number.isInteger(s) ? s : s.toFixed(1)}`.replace('.', ',');
    }
    case 's': return v.toFixed(2).replace('.', ',');
    case 'm': return v.toFixed(2).replace('.', ',');
    default: return String(Math.round(v * 100) / 100).replace('.', ',');
  }
}

export function findTable(tables: GradeTable[], disciplineId: string, gradeLevel: number, gender?: Gender) {
  const cands = tables.filter((t) => t.disciplineId === disciplineId && t.gradeLevel === gradeLevel);
  return cands.find((t) => gender && t.gender === gender) ?? cands.find((t) => t.gender === 'all');
}

export function gradeFromTable(d: Discipline, t: GradeTable | undefined, value: number | undefined): number | undefined {
  if (!t || value === undefined) return undefined;
  for (let i = 0; i < t.thresholds.length; i++) {
    const th = t.thresholds[i];
    if (th === undefined || th === null || Number.isNaN(th)) continue;
    if (d.better === 'lower' ? value <= th : value >= th) return i + 1;
  }
  return 6;
}

export const genderLabel = (g: Gender | 'all' | undefined) =>
  g === 'm' ? 'Jungen' : g === 'w' ? 'Mädchen' : g === 'd' ? 'Divers' : 'Alle';
