import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function Page({ title, subtitle, back, actions, children, wide }: {
  title: ReactNode; subtitle?: ReactNode; back?: string | true; actions?: ReactNode; children: ReactNode; wide?: boolean;
}) {
  const nav = useNavigate();
  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-slate-50/90 backdrop-blur dark:border-slate-800/70 dark:bg-slate-950/90">
        <div className={cx('mx-auto flex min-h-14 items-center gap-1 px-2', wide ? 'max-w-6xl' : 'max-w-3xl')}>
          {back ? (
            <button
              aria-label="Zurück"
              onClick={() => (back === true ? nav(-1) : nav(back))}
              className="flex h-12 w-12 items-center justify-center rounded-full text-brand active:bg-slate-200 dark:active:bg-slate-800"
            >
              <ChevronLeft size={28} />
            </button>
          ) : <div className="w-3" />}
          <div className="min-w-0 flex-1 py-2">
            <h1 className="truncate text-xl font-semibold">{title}</h1>
            {subtitle && <div className="truncate text-sm text-slate-500">{subtitle}</div>}
          </div>
          <div className="flex items-center gap-1 pr-1">{actions}</div>
        </div>
      </header>
      <div className={cx('mx-auto px-4 pb-8 pt-4', wide ? 'max-w-6xl' : 'max-w-3xl')}>{children}</div>
    </div>
  );
}

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white active:bg-brand-dark disabled:opacity-40',
  secondary: 'bg-white text-slate-900 ring-1 ring-slate-200 active:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:active:bg-slate-800 disabled:opacity-40',
  danger: 'bg-red-600 text-white active:bg-red-700 disabled:opacity-40',
  ghost: 'text-brand active:bg-slate-200 dark:active:bg-slate-800 disabled:opacity-40',
};

export function Button({ variant = 'primary', className, big, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; big?: boolean }) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex min-h-touch select-none items-center justify-center gap-2 rounded-xl px-4 font-medium transition-colors [&>svg]:shrink-0',
        big && 'min-h-14 text-lg',
        variants[variant],
        className,
      )}
    />
  );
}

export function IconButton({ label, children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      {...p}
      className={cx('flex h-12 w-12 items-center justify-center rounded-full text-brand active:bg-slate-200 dark:active:bg-slate-800 disabled:opacity-40', className)}
    >
      {children}
    </button>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('rounded-2xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800', className)}>
      {children}
    </div>
  );
}

export function Section({ title, action, children }: { title?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-6">
      {(title || action) && (
        <div className="mb-2 flex min-h-8 items-center justify-between px-1">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function ListRow({ to, onClick, title, subtitle, left, right, chevron = true }: {
  to?: string; onClick?: () => void; title: ReactNode; subtitle?: ReactNode; left?: ReactNode; right?: ReactNode; chevron?: boolean;
}) {
  const inner = (
    <>
      {left}
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{title}</div>
        {subtitle && <div className="truncate text-sm text-slate-500">{subtitle}</div>}
      </div>
      {right}
      {(to || onClick) && chevron && <ChevronRight size={20} className="shrink-0 text-slate-400" />}
    </>
  );
  const cls = 'flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left active:bg-slate-100 dark:active:bg-slate-800 border-b border-slate-100 last:border-b-0 dark:border-slate-800';
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  if (onClick) return <button onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1 block text-sm font-medium text-slate-600 dark:text-slate-400">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

const inputCls = 'w-full rounded-xl border-0 bg-white px-3 py-3 text-base ring-1 ring-slate-300 focus:ring-2 focus:ring-brand dark:bg-slate-900 dark:ring-slate-700';

export function Input(p: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cx(inputCls, p.className)} />;
}
export function TextArea(p: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...p} className={cx(inputCls, p.className)} />;
}
export function Select(p: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cx(inputCls, 'appearance-none', p.className)} />;
}

export function Segmented<T extends string | number>({ options, value, onChange, className }: {
  options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string;
}) {
  return (
    <div className={cx('flex rounded-xl bg-slate-200 p-1 dark:bg-slate-800', className)}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-11 flex-1 rounded-lg px-2 text-sm font-medium',
            o.value === value ? 'bg-white shadow-sm dark:bg-slate-950' : 'text-slate-600 dark:text-slate-400',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-slate-50 pb-safe sm:max-w-lg sm:rounded-3xl dark:bg-slate-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between bg-slate-50 px-4 pt-3 dark:bg-slate-950">
          <h2 className="text-lg font-semibold">{title}</h2>
          <IconButton label="Schließen" onClick={onClose}><X /></IconButton>
        </div>
        <div className="px-4 pb-6 pt-2">{children}</div>
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {icon && <div className="mb-3 text-slate-400">{icon}</div>}
      <div className="text-lg font-medium">{title}</div>
      {text && <div className="mt-1 text-slate-500">{text}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Avatar({ student, size = 40 }: { student: { firstName: string; lastName: string; photo?: string }; size?: number }) {
  if (student.photo) {
    return <img src={student.photo} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />;
  }
  const initials = (student.firstName[0] ?? '') + (student.lastName[0] ?? '');
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-slate-200 font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
    >
      {initials.toUpperCase()}
    </div>
  );
}
