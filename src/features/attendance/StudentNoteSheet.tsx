import { useEffect, useState } from 'react';
import { Button, Sheet, TextArea } from '../../components/ui';
import type { Student } from '../../db/types';

/** Schnellbausteine für typische Hallen-Notizen (werden an den Text angehängt). */
const QUICK = ['sehr engagiert', 'gut mitgearbeitet', 'Helfer/in', 'unkonzentriert', 'störend', 'Regelverstoß', 'Fortschritt', 'Hilfe nötig'];

export function StudentNoteSheet({ student, note, onClose, onSave }: {
  student?: Student; note: string; onClose: () => void; onSave: (text: string) => void;
}) {
  const [text, setText] = useState(note);
  useEffect(() => { if (student) setText(note); }, [student, note]);
  if (!student) return null;
  const add = (q: string) => setText((t) => (t.trim() ? `${t.trim()}, ${q}` : q));
  return (
    <Sheet open onClose={onClose} title={`Notiz: ${student.firstName} ${student.lastName}`}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button key={q} onClick={() => add(q)}
            className="min-h-10 rounded-full bg-white px-3 text-sm ring-1 ring-slate-200 active:bg-slate-200 dark:bg-slate-900 dark:ring-slate-700">
            + {q}
          </button>
        ))}
      </div>
      <TextArea rows={4} autoFocus value={text} placeholder="Notiz für diese Stunde …" onChange={(e) => setText(e.target.value)} />
      <div className={note ? 'mt-4 grid grid-cols-2 gap-2' : 'mt-4'}>
        {note && <Button variant="secondary" className="!text-red-600" onClick={() => onSave('')}>Löschen</Button>}
        <Button big className="w-full" onClick={() => onSave(text)}>Speichern</Button>
      </div>
    </Sheet>
  );
}
