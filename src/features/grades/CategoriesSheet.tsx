import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { put, remove, uid } from '../../db/store';
import { useClass } from '../../hooks/useClass';
import { Button, Field, Input, Select, Sheet } from '../../components/ui';

export function CategoriesSheet({ open, onClose, classId }: { open: boolean; onClose: () => void; classId: string }) {
  const { cls, categories, grades } = useClass(classId);
  const [name, setName] = useState('');
  const sum = categories.reduce((a, c) => a + c.weight, 0);
  if (!cls) return null;
  return (
    <Sheet open={open} onClose={onClose} title="Kategorien & Gewichtung">
      <div className="mb-2 space-y-2">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center gap-2">
            <Input className="flex-1" defaultValue={c.name} onBlur={(e) => e.target.value.trim() && put('categories', { ...c, name: e.target.value.trim() })} />
            <div className="relative w-24">
              <Input type="number" inputMode="numeric" className="pr-7 text-right" value={c.weight}
                onChange={(e) => put('categories', { ...c, weight: Math.max(0, Number(e.target.value) || 0) })} />
              <span className="pointer-events-none absolute right-3 top-3 text-slate-500">%</span>
            </div>
            <button className="flex h-12 w-10 items-center justify-center text-red-600" aria-label="Kategorie löschen" onClick={async () => {
              const n = grades.filter((g) => g.categoryId === c.id).length;
              if (!confirm(n ? `„${c.name}“ und ${n} Noten darin löschen?` : `„${c.name}“ löschen?`)) return;
              await remove('grades', grades.filter((g) => g.categoryId === c.id).map((g) => g.id));
              await remove('categories', [c.id]);
            }}><Trash2 size={20} /></button>
          </div>
        ))}
      </div>
      <p className={`mb-4 text-sm ${sum === 100 ? 'text-slate-500' : 'text-amber-600'}`}>
        Summe: {sum} %{sum !== 100 && ' – wird automatisch anteilig umgerechnet'}
      </p>
      <div className="mb-6 flex gap-2">
        <Input placeholder="Neue Kategorie" value={name} onChange={(e) => setName(e.target.value)} />
        <Button disabled={!name.trim()} onClick={async () => {
          await put('categories', { id: uid(), classId, name: name.trim(), weight: 0, order: categories.length });
          setName('');
        }}><Plus size={18} /></Button>
      </div>
      <Field label="Noten aus Leistungsmessungen eintragen in" hint="Messwerte werden über die Notentabelle bewertet und automatisch als Einzelnote übernommen.">
        <Select value={cls.measurementCategoryId ?? ''} onChange={(e) => put('classes', { ...cls, measurementCategoryId: e.target.value || undefined })}>
          <option value="">– nicht übernehmen –</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </Field>
    </Sheet>
  );
}
