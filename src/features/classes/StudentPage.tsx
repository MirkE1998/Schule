import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Camera, Trash2 } from 'lucide-react';
import { put } from '../../db/store';
import { deleteStudent } from '../../db/actions';
import { useClass } from '../../hooks/useClass';
import { Avatar, Button, Card, Empty, Field, Input, Page, Section, Segmented, TextArea } from '../../components/ui';
import { resizePhoto } from '../../lib/image';
import { attendanceStats, DEVIATIONS, STATUS } from '../../lib/attendance';
import type { Gender, Student } from '../../db/types';
import { studentSections } from './studentSections';

export default function StudentPage() {
  const { classId, studentId } = useParams();
  const { cls, students, lessons } = useClass(classId);
  const s = students.find((x) => x.id === studentId);
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  if (!cls || !s) return <Page title="Schüler" back={`/klassen/${classId}`}><Empty title="Nicht gefunden" /></Page>;

  const update = (patch: Partial<Student>) => put('students', { ...s, ...patch });
  const { counts, total } = attendanceStats(lessons, s.id);

  return (
    <Page title={`${s.firstName} ${s.lastName}`} subtitle={cls.name} back={`/klassen/${cls.id}`}>
      <div className="mb-6 flex items-center gap-4">
        <button className="relative" onClick={() => fileRef.current?.click()} aria-label="Foto ändern">
          <Avatar student={s} size={88} />
          <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white"><Camera size={16} /></span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) await update({ photo: await resizePhoto(f) });
          e.target.value = '';
        }} />
        <div className="text-sm text-slate-500">
          {s.photo ? <button className="text-red-600" onClick={() => update({ photo: undefined })}>Foto entfernen</button> : 'Foto tippen zum Hinzufügen (für „Namen lernen“)'}
        </div>
      </div>

      <Section title={`Anwesenheit · ${total} Stunden`}>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {DEVIATIONS.map((k) => (
            <Card key={k} className="p-2 text-center">
              <div className={`mx-auto mb-1 h-2 w-8 rounded-full ${STATUS[k].dot}`} />
              <div className="text-2xl font-semibold">{counts[k]}</div>
              <div className="text-[11px] leading-tight text-slate-500">{STATUS[k].label}</div>
            </Card>
          ))}
        </div>
      </Section>

      {studentSections.map(({ id, Component }) => <Component key={id} classId={cls.id} studentId={s.id} />)}

      <Section title="Stammdaten">
        <StudentFields key={s.id} s={s} update={update} />
      </Section>

      <Button variant="ghost" className="w-full !text-red-600" onClick={async () => {
        if (!confirm(`${s.firstName} ${s.lastName} mit allen Noten und Messwerten löschen?`)) return;
        await deleteStudent(s.id);
        nav(`/klassen/${cls.id}`, { replace: true });
      }}><Trash2 size={18} /> Schüler löschen</Button>
    </Page>
  );
}

function StudentFields({ s, update }: { s: Student; update: (p: Partial<Student>) => void }) {
  const [first, setFirst] = useState(s.firstName);
  const [last, setLast] = useState(s.lastName);
  const [notes, setNotes] = useState(s.notes ?? '');
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Vorname"><Input value={first} onChange={(e) => setFirst(e.target.value)} onBlur={() => first !== s.firstName && update({ firstName: first.trim() })} /></Field>
        <Field label="Nachname"><Input value={last} onChange={(e) => setLast(e.target.value)} onBlur={() => last !== s.lastName && update({ lastName: last.trim() })} /></Field>
      </div>
      <Field label="Geschlecht (für Leistungstabellen)">
        <Segmented<Gender | ''> value={s.gender ?? ''} onChange={(g) => update({ gender: g || undefined })}
          options={[{ value: 'w', label: 'w' }, { value: 'm', label: 'm' }, { value: 'd', label: 'd' }, { value: '', label: '–' }]} />
      </Field>
      <Field label="Notizen">
        <TextArea rows={4} value={notes} placeholder="z. B. Asthma-Spray in der Tasche, Schwimmabzeichen Silber …"
          onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (s.notes ?? '') && update({ notes })} />
      </Field>
    </>
  );
}
