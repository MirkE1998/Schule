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

// ------------------------------------------------------------ Kriterien-Disziplinen

export const DEFAULT_POINT_SCALE = [9, 7.5, 6, 4.5, 3];
export const isCriteria = (d: Discipline) => d.kind === 'criteria';

/** Schnitt der vergebenen Punkte (nur Kriterien, die es noch gibt). */
export function averageScores(d: Discipline, scores: Record<string, number> | undefined): number | undefined {
  const vals = (d.criteria ?? []).map((c) => scores?.[c.id]).filter((v): v is number => typeof v === 'number');
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : undefined;
}

/** Notenbänder aus der Punkteskala: Note g gilt ab `from` bis unter `to` (Note 1 bis 10 Punkte). */
export function scaleBands(scale: number[]) {
  const bands: { grade: number; from: number; to: number }[] = [];
  let upper = 10;
  for (let i = 0; i < 5; i++) {
    const th = scale[i];
    if (typeof th !== 'number' || Number.isNaN(th)) continue;
    bands.push({ grade: i + 1, from: th, to: upper });
    upper = th;
  }
  return bands;
}

/**
 * Note mit Tendenz aus dem Punkteschnitt: Innerhalb eines Notenbands
 * oberes Drittel = „+“, mittleres = glatt, unteres Drittel = „−“ (z. B. 2,3 = 2−). Unter allen Schwellen = 6.
 */
export function gradeFromScale(scale: number[], avg: number | undefined): number | undefined {
  if (avg === undefined) return undefined;
  for (const b of scaleBands(scale)) {
    if (avg < b.from) continue;
    const span = b.to - b.from;
    const frac = span > 0 ? Math.min(1, (avg - b.from) / span + 1e-9) : 0.5; // +ε: Grenzwert zählt zur besseren Stufe
    const t = frac >= 2 / 3 ? -0.3 : frac < 1 / 3 ? 0.3 : 0;
    return Math.round((b.grade + t) * 10) / 10;
  }
  return 6;
}

/** Ab welchem Punkteschnitt gilt welche Note mit Tendenz – zur Anzeige. */
export function tendencySteps(scale: number[]) {
  return scaleBands(scale).flatMap((b) => {
    const third = (b.to - b.from) / 3;
    return [
      { grade: b.grade - 0.3, from: b.from + 2 * third },
      { grade: b.grade, from: b.from + third },
      { grade: b.grade + 0.3, from: b.from },
    ];
  });
}

/** Note für einen Messwert – Notentabelle (Messwert) oder Punkteskala (Kriterien). */
export function gradeFor(d: Discipline, tables: GradeTable[], gradeLevel: number, gender: Gender | undefined, value: number | undefined) {
  if (isCriteria(d)) return gradeFromScale(d.pointScale ?? DEFAULT_POINT_SCALE, value);
  return gradeFromTable(d, findTable(tables, d.id, gradeLevel, gender), value);
}

export const formatPoints = (v: number | undefined) => (v === undefined ? '–' : v.toFixed(1).replace('.', ','));
