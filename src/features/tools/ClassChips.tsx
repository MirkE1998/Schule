import { cx } from '../../components/ui';

export function ClassChips({ classes, value, onChange }: { classes: { id: string; name: string }[]; value?: string; onChange: (id: string) => void }) {
  if (classes.length <= 1) return null;
  return (
    <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {classes.map((c) => (
        <button key={c.id} onClick={() => onChange(c.id)}
          className={cx('min-h-11 shrink-0 rounded-full px-5 font-semibold', c.id === value ? 'bg-brand text-white' : 'bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800')}>
          {c.name}
        </button>
      ))}
    </div>
  );
}
