import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useData } from '../../db/store';
import { Button, cx, Field, Input, Sheet, TextArea } from '../../components/ui';
import type { Topic } from '../../db/types';

export type TopicFormValue = Pick<Topic, 'name' | 'totalUE' | 'classIds' | 'description'>;

export function TopicForm({ open, onClose, onSave, initial, title, extra }: {
  open: boolean; onClose: () => void; onSave: (v: TopicFormValue) => void; initial: TopicFormValue; title: string; extra?: React.ReactNode;
}) {
  const data = useData();
  const [v, setV] = useState(initial);
  useEffect(() => { if (open) setV(initial); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const classes = Object.values(data.classes).filter((c) => !c.archived).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  const toggle = (id: string) => setV({ ...v, classIds: v.classIds.includes(id) ? v.classIds.filter((x) => x !== id) : [...v.classIds, id] });
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Field label="Thema"><Input autoFocus placeholder="z. B. Basketball, Ringen & Kämpfen, Turnen" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
      <Field label="Anzahl Unterrichtseinheiten (UE)">
        <div className="flex items-center gap-3">
          <button className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200 dark:bg-slate-800" aria-label="weniger" onClick={(e) => { e.preventDefault(); setV({ ...v, totalUE: Math.max(1, v.totalUE - 1) }); }}><Minus /></button>
          <Input type="number" inputMode="numeric" className="w-24 text-center text-xl font-semibold" value={v.totalUE}
            onChange={(e) => setV({ ...v, totalUE: Math.max(1, Number(e.target.value) || 1) })} />
          <button className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200 dark:bg-slate-800" aria-label="mehr" onClick={(e) => { e.preventDefault(); setV({ ...v, totalUE: v.totalUE + 1 }); }}><Plus /></button>
        </div>
      </Field>
      <div className="mb-4">
        <span className="mb-1 block text-sm font-medium text-slate-600 dark:text-slate-400">Klassen</span>
        <div className="flex flex-wrap gap-2">
          {classes.map((c) => (
            <button key={c.id} onClick={() => toggle(c.id)}
              className={cx('min-h-11 rounded-full px-4 font-semibold', v.classIds.includes(c.id) ? 'bg-brand text-white' : 'bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700')}>
              {v.classIds.includes(c.id) ? '✓ ' : ''}{c.name}
            </button>
          ))}
          {classes.length === 0 && <span className="text-sm text-slate-500">Noch keine Klassen angelegt.</span>}
        </div>
      </div>
      <Field label="Beschreibung / Ziele (optional)">
        <TextArea value={v.description ?? ''} onChange={(e) => setV({ ...v, description: e.target.value })} />
      </Field>
      <Button big className="w-full" disabled={!v.name.trim()} onClick={() => onSave({ ...v, name: v.name.trim(), description: v.description?.trim() || undefined })}>Speichern</Button>
      {extra}
    </Sheet>
  );
}
