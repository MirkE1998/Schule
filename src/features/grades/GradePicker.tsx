import { cx } from '../../components/ui';
import { GRADE_VALUES, gradeLabel } from '../../lib/grades';

/** 1+ … 6 als großes Raster (3 Spalten = Plus / glatt / Minus). */
export function GradePicker({ value, onPick, compact }: { value?: number; onPick: (v: number) => void; compact?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {GRADE_VALUES.map((v) => (
        <button
          key={v}
          onClick={() => onPick(v)}
          className={cx(
            'rounded-xl font-semibold transition-colors',
            compact ? 'min-h-12 text-lg' : 'min-h-16 text-2xl',
            v === 6 && 'col-start-2',
            value !== undefined && Math.abs(value - v) < 0.01
              ? 'bg-brand text-white'
              : 'bg-white ring-1 ring-slate-200 active:bg-slate-200 dark:bg-slate-900 dark:ring-slate-800 dark:active:bg-slate-700',
          )}
        >
          {gradeLabel(v)}
        </button>
      ))}
    </div>
  );
}
