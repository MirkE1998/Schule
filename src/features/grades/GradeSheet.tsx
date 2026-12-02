import { useEffect, useState } from 'react';
import { put, remove, uid } from '../../db/store';
import { Button, Field, Input, Segmented, Sheet } from '../../components/ui';
import { GradePicker } from './GradePicker';
import type { Grade, GradeCategory } from '../../db/types';
import { todayISO } from '../../lib/dates';

export function GradeSheet({ open, onClose, classId, studentId, categories, grade }: {
  open: boolean; onClose: () => void; classId: string; studentId: string; categories: GradeCategory[]; grade?: Grade;
}) {
  const [cat, setCat] = useState('');
  const [value, setValue] = useState<number | undefined>();
  const [date, setDate] = useState(todayISO());
  const [comment, setComment] = useState('');
  useEffect(() => {
    if (!open) return;
    setCat(grade?.categoryId ?? categories[0]?.id ?? '');
    setValue(grade?.value);
    setDate(grade?.date ?? todayISO());
    setComment(grade?.comment ?? '');
  }, [open, grade, categories]);

  async function save() {
    if (value === undefined || !cat) return;
    await put('grades', { ...(grade ?? { id: uid(), classId, studentId }), categoryId: cat, value, date, comment: comment.trim() || undefined });
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title={grade ? 'Note bearbeiten' : 'Neue Note'}>
      {categories.length > 1 && (
        <Field label="Kategorie">
          <Segmented value={cat} onChange={setCat} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        </Field>
      )}
      <div className="mb-4"><GradePicker compact value={value} onPick={setValue} /></div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Datum"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Kommentar"><Input value={comment} placeholder="z. B. Korbleger" onChange={(e) => setComment(e.target.value)} /></Field>
      </div>
      {grade?.measurementId && <p className="mb-3 text-xs text-slate-500">Diese Note stammt aus einer Leistungsmessung und wird bei Änderung des Messwerts neu berechnet.</p>}
      <div className={grade ? 'grid grid-cols-2 gap-2' : ''}>
        {grade && <Button variant="secondary" className="!text-red-600" onClick={async () => { await remove('grades', [grade.id]); onClose(); }}>Löschen</Button>}
        <Button big className="w-full" disabled={value === undefined || !cat} onClick={save}>Speichern</Button>
      </div>
    </Sheet>
  );
}
