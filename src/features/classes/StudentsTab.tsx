import { useState } from 'react';
import { ClipboardPaste, UserPlus, Users } from 'lucide-react';
import { addStudents, parseNameList } from '../../db/actions';
import { useClass } from '../../hooks/useClass';
import { Avatar, Button, Card, Empty, Field, Input, ListRow, Segmented, Sheet, TextArea } from '../../components/ui';
import { attendanceStats, STATUS } from '../../lib/attendance';
import type { Gender } from '../../db/types';

export default function StudentsTab({ classId }: { classId: string }) {
  const { students, lessons } = useClass(classId);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setAddOpen(true)}><UserPlus size={18} /> Schüler</Button>
        <Button variant="secondary" onClick={() => setImportOpen(true)}><ClipboardPaste size={18} /> Liste einfügen</Button>
      </div>
      {students.length === 0 ? (
        <Empty icon={<Users size={44} />} title="Noch keine Schüler" text="Füge Schüler einzeln hinzu oder kopiere eine Namensliste hinein." />
      ) : (
        <Card>
          {students.map((s) => {
            const { counts } = attendanceStats(lessons, s.id);
            return (
              <ListRow
                key={s.id}
                to={`/klassen/${classId}/schueler/${s.id}`}
                left={<Avatar student={s} />}
                title={`${s.lastName}${s.lastName ? ', ' : ''}${s.firstName}`}
                right={
                  <div className="flex gap-1">
                    {(['noKit', 'absent', 'inactiveUnexcused', 'injured'] as const).filter((k) => counts[k]).map((k) => (
                      <span key={k} title={STATUS[k].label} className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${STATUS[k].tile}`}>
                        {counts[k]}{STATUS[k].short}
                      </span>
                    ))}
                  </div>
                }
              />
            );
          })}
        </Card>
      )}
      <AddStudentSheet open={addOpen} onClose={() => setAddOpen(false)} classId={classId} />
      <ImportSheet open={importOpen} onClose={() => setImportOpen(false)} classId={classId} />
    </>
  );
}

function AddStudentSheet({ open, onClose, classId }: { open: boolean; onClose: () => void; classId: string }) {
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  async function save(again: boolean) {
    await addStudents(classId, [{ firstName: first.trim(), lastName: last.trim(), gender: gender || undefined }]);
    setFirst(''); setLast('');
    if (!again) onClose();
  }
  return (
    <Sheet open={open} onClose={onClose} title="Schüler hinzufügen">
      <Field label="Vorname"><Input autoFocus value={first} onChange={(e) => setFirst(e.target.value)} /></Field>
      <Field label="Nachname"><Input value={last} onChange={(e) => setLast(e.target.value)} /></Field>
      <Field label="Geschlecht (für Leistungstabellen)">
        <Segmented value={gender} onChange={setGender} options={[{ value: 'w', label: 'w' }, { value: 'm', label: 'm' }, { value: 'd', label: 'd' }, { value: '', label: '–' }]} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={!first.trim()} onClick={() => save(true)}>+ Weiterer</Button>
        <Button disabled={!first.trim()} onClick={() => save(false)}>Speichern</Button>
      </div>
    </Sheet>
  );
}

function ImportSheet({ open, onClose, classId }: { open: boolean; onClose: () => void; classId: string }) {
  const [text, setText] = useState('');
  const parsed = parseNameList(text);
  return (
    <Sheet open={open} onClose={onClose} title="Namensliste einfügen">
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
        Eine Zeile pro Schüler. Erlaubt: „Vorname Nachname“, „Nachname, Vorname“ oder aus Excel kopiert (Tab-getrennt).
        Optional am Ende „m“ oder „w“.
      </p>
      <TextArea rows={8} autoFocus placeholder={'Müller, Anna w\nBen Schulz m\n…'} value={text} onChange={(e) => setText(e.target.value)} />
      {parsed.length > 0 && (
        <div className="mt-3 max-h-40 overflow-y-auto rounded-xl bg-white p-3 text-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          {parsed.map((p, i) => (
            <div key={i}><b>{p.lastName || '—'}</b>, {p.firstName} {p.gender && <span className="text-slate-500">({p.gender})</span>}</div>
          ))}
        </div>
      )}
      <Button big className="mt-4 w-full" disabled={!parsed.length} onClick={async () => {
        await addStudents(classId, parsed);
        setText('');
        onClose();
      }}>{parsed.length} Schüler übernehmen</Button>
    </Sheet>
  );
}
