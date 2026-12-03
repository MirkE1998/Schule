/** Stundenbewertung pro Kind: ++ = 2 … -- = -2 */
export type Rating = 2 | 1 | 0 | -1 | -2;
export const RATINGS: Rating[] = [2, 1, 0, -1, -2];

export const RATING: Record<Rating, { label: string; pill: string }> = {
  2: { label: '++', pill: 'bg-green-600 text-white' },
  1: { label: '+', pill: 'bg-lime-500 text-slate-900' },
  0: { label: '0', pill: 'bg-slate-400 text-white dark:bg-slate-500' },
  [-1]: { label: '−', pill: 'bg-amber-500 text-slate-900' },
  [-2]: { label: '−−', pill: 'bg-red-600 text-white' },
} as Record<Rating, { label: string; pill: string }>;

export const ratingLabel = (r: number) => RATING[r as Rating]?.label ?? '';

/** Ø als "+0,8" / "−1,0" */
export function formatRatingAvg(v: number | undefined) {
  if (v === undefined) return '–';
  const s = Math.abs(v).toFixed(1).replace('.', ',');
  return v > 0.05 ? `+${s}` : v < -0.05 ? `−${s}` : '0';
}

export function ratingStats(lessons: { ratings?: Record<string, number> }[], studentId: string) {
  const counts: Record<number, number> = { 2: 0, 1: 0, 0: 0, [-1]: 0, [-2]: 0 };
  let sum = 0;
  let n = 0;
  for (const l of lessons) {
    const r = l.ratings?.[studentId];
    if (r === undefined) continue;
    counts[r]++;
    sum += r;
    n++;
  }
  return { counts, n, average: n ? sum / n : undefined };
}
