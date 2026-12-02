import { useEffect, useState } from 'react';
import { Button, Field, Input, Sheet } from '../../components/ui';
import { guessGradeLevel } from '../../db/actions';

export interface ClassFormValue { name: string; schoolYear: string; subject: string; gradeLevel?: number }

export function ClassForm({ open, onClose, onSave, initial, title, extra }: {
  open: boolean; onClose: () => void; onSave: (v: ClassFormValue) => void; initial: ClassFormValue; title: string; extra?: React.ReactNode;
}) {
  const [v, setV] = useState(initial);
  useEffect(() => { if (open) setV(initial); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const level = v.gradeLevel ?? guessGradeLevel(v.name);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Field label="Name"><Input autoFocus placeholder="z. B. 7b" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fach"><Input value={v.subject} onChange={(e) => setV({ ...v, subject: e.target.value })} /></Field>
        <Field label="Schuljahr"><Input value={v.schoolYear} onChange={(e) => setV({ ...v, schoolYear: e.target.value })} /></Field>
      </div>
      <Field label="Klassenstufe" hint="Wird für die Notentabellen der Leistungsmessung verwendet.">
        <Input type="number" inputMode="numeric" min={1} max={13} value={level}
          onChange={(e) => setV({ ...v, gradeLevel: Number(e.target.value) || undefined })} />
      </Field>
      <Button big className="w-full" disabled={!v.name.trim()} onClick={() => onSave({ ...v, gradeLevel: level })}>Speichern</Button>
      {extra}
    </Sheet>
  );
}
