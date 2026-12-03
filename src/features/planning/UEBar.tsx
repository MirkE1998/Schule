import { cx } from '../../components/ui';

/** Fortschrittsbalken: gehalten (grün) · geplant (hell) · frei (grau). */
export function UEBar({ total, planned, done, label, compact, value }: { total: number; planned: number; done: number; label?: string; compact?: boolean; value?: number }) {
  const pct = (n: number) => `${Math.min(100, (n / Math.max(total, 1)) * 100)}%`;
  const over = planned > total;
  return (
    <div className={cx('flex items-center gap-2', compact ? 'text-xs' : 'text-sm')}>
      {label && <span className="w-10 shrink-0 font-semibold">{label}</span>}
      <div className={cx('relative flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800', compact ? 'h-2' : 'h-3')}>
        <div className={cx('absolute inset-y-0 left-0', over ? 'bg-amber-300' : 'bg-green-200 dark:bg-green-900')} style={{ width: pct(planned) }} />
        <div className="absolute inset-y-0 left-0 bg-brand" style={{ width: pct(done) }} />
      </div>
      <span className={cx('shrink-0 tabular-nums', over ? 'text-amber-600' : 'text-slate-500')}>{value ?? done}/{total} UE</span>
    </div>
  );
}
