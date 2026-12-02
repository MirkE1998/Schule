import type { Grade, GradeCategory } from '../db/types';

/** Alle wählbaren Einzelnoten: 1+ … 5-, 6 */
export const GRADE_VALUES = [0.7, 1, 1.3, 1.7, 2, 2.3, 2.7, 3, 3.3, 3.7, 4, 4.3, 4.7, 5, 5.3, 6];

export function gradeLabel(v: number): string {
  const base = Math.round(v);
  const diff = v - base;
  return `${base}${diff < -0.1 ? '+' : diff > 0.1 ? '-' : ''}`;
}

export const formatAvg = (v: number | undefined) => (v === undefined ? '–' : v.toFixed(2).replace('.', ','));

/** Zeugnisnote aus Schnitt: bis x,49 → x, ab x,5 → x+1 */
export const roundFinal = (avg: number) => Math.min(6, Math.max(1, Math.floor(avg + 0.5)));

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined);

export interface StudentResult {
  perCategory: Record<string, number | undefined>;
  counts: Record<string, number>;
  average?: number; // gewichteter Schnitt
  suggestion?: number; // gerundete Gesamtnote
}

/**
 * Gewichteter Schnitt. Kategorien ohne Noten werden ignoriert und die
 * übrigen Gewichte entsprechend hochgerechnet.
 */
export function computeStudent(studentId: string, categories: GradeCategory[], grades: Grade[]): StudentResult {
  const perCategory: Record<string, number | undefined> = {};
  const counts: Record<string, number> = {};
  let sum = 0;
  let wsum = 0;
  for (const c of categories) {
    const vals = grades.filter((g) => g.studentId === studentId && g.categoryId === c.id).map((g) => g.value);
    const m = mean(vals);
    perCategory[c.id] = m;
    counts[c.id] = vals.length;
    if (m !== undefined && c.weight > 0) { sum += m * c.weight; wsum += c.weight; }
  }
  const average = wsum ? sum / wsum : undefined;
  return { perCategory, counts, average, suggestion: average === undefined ? undefined : roundFinal(average) };
}

export function gradeColor(v: number | undefined) {
  if (v === undefined) return 'text-slate-400';
  if (v < 2.5) return 'text-green-600 dark:text-green-400';
  if (v < 3.5) return 'text-lime-600 dark:text-lime-400';
  if (v < 4.5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}
