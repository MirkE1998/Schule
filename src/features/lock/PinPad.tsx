import { Delete } from 'lucide-react';
import { cx } from '../../components/ui';

export function PinDots({ length, max = 8 }: { length: number; max?: number }) {
  return (
    <div className="flex h-6 items-center justify-center gap-3">
      {Array.from({ length: Math.max(4, Math.min(max, length + (length < max ? 1 : 0))) }).map((_, i) => (
        <span key={i} className={cx('h-3.5 w-3.5 rounded-full', i < length ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-700')} />
      ))}
    </div>
  );
}

export function PinPad({ value, onChange, onSubmit, disabled, max = 8 }: {
  value: string; onChange: (v: string) => void; onSubmit: () => void; disabled?: boolean; max?: number;
}) {
  const press = (d: string) => !disabled && value.length < max && onChange(value + d);
  const key = 'flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full text-3xl font-light bg-white ring-1 ring-slate-200 active:bg-slate-200 dark:bg-slate-900 dark:ring-slate-800 dark:active:bg-slate-700 disabled:opacity-40';
  return (
    <div className="grid grid-cols-3 gap-5">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button key={d} className={key} disabled={disabled} onClick={() => press(d)}>{d}</button>
      ))}
      <button className={cx(key, 'text-base font-medium')} disabled={disabled || !value} aria-label="Löschen" onClick={() => onChange(value.slice(0, -1))}>
        <Delete />
      </button>
      <button className={key} disabled={disabled} onClick={() => press('0')}>0</button>
      <button
        className={cx(key, 'bg-brand text-lg font-semibold text-white ring-0 active:bg-brand-dark dark:bg-brand')}
        disabled={disabled || value.length < 4}
        onClick={onSubmit}
      >
        OK
      </button>
    </div>
  );
}
