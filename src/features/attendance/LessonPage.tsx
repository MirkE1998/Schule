import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { put, remove } from '../../db/store';
import { useClass } from '../../hooks/useClass';
import { Avatar, Button, cx, Empty, Field, Input, Page, Section, TextArea } from '../../components/ui';
import { DEVIATIONS, STATUS, type Deviation } from '../../lib/attendance';
import { formatLong } from '../../lib/dates';
import type { Lesson } from '../../db/types';

export default function LessonPage() {
  const { classId, lessonId } = useParams();
  const { cls, students, data } = useClass(classId);
  const lesson = lessonId ? data.lessons[lessonId] : undefined;
  const [brush, setBrush] = useState<Deviation>('absent');
  const nav = useNavigate();
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === '#protokoll') setTimeout(() => document.getElementById('protokoll')?.scrollIntoView({ behavior: 'smooth' }), 50);
  }, [hash]);
  if (!cls || !lesson) return <Page title="Stunde" back={`/klassen/${classId}`}><Empty title="Stunde nicht gefunden" /></Page>;

  const update = (patch: Partial<Lesson>) => put('lessons', { ...lesson, ...patch });
  function tap(studentId: string) {
    const attendance = { ...lesson!.attendance };
    if (attendance[studentId] === brush) delete attendance[studentId];
    else attendance[studentId] = brush;
    update({ attendance });
  }
  const devCount = (k: Deviation) => students.filter((s) => lesson.attendance[s.id] === k).length;
  const present = students.filter((s) => !lesson.attendance[s.id] || lesson.attendance[s.id] === 'late').length;

  return (
    <Page title={`${cls.name} · Anwesenheit`} subtitle={`${formatLong(lesson.date)}${lesson.start ? ` · ${lesson.start}` : ''}`} back={`/klassen/${cls.id}?tab=stunden`} wide>
      {/* Status-Pinsel */}
      <div className="sticky top-[57px] z-10 -mx-4 mb-3 bg-slate-50/95 px-4 pb-2 pt-1 backdrop-blur dark:bg-slate-950/95">
        <div className="grid grid-cols-5 gap-1.5">
          {DEVIATIONS.map((k) => (
            <button
              key={k}
              onClick={() => setBrush(k)}
              className={cx(
                'flex min-h-14 flex-col items-center justify-center rounded-xl px-1 text-[11px] font-medium leading-tight',
                brush === k ? `${STATUS[k].tile} ring-2 ring-offset-2 ring-slate-900 ring-offset-slate-50 dark:ring-white dark:ring-offset-slate-950` : 'bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800',
              )}
            >
              <span className="text-lg font-bold leading-none">{STATUS[k].short}</span>
              <span className="mt-0.5 line-clamp-2 text-center">{STATUS[k].label}</span>
            </button>
          ))}
        </div>
        <div className="mt-2 text-center text-sm text-slate-500">
          <b className="text-slate-900 dark:text-slate-100">{present}</b> von {students.length} aktiv
          {DEVIATIONS.filter(devCount).map((k) => <span key={k}> · {devCount(k)} {STATUS[k].short}</span>)}
          <span className="block text-xs">Status wählen, dann Schüler antippen. Nochmal tippen = anwesend.</span>
        </div>
      </div>

      {students.length === 0 ? <Empty title="Keine Schüler in dieser Klasse" /> : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {students.map((s) => {
            const st = lesson.attendance[s.id];
            return (
              <button
                key={s.id}
                onClick={() => tap(s.id)}
                className={cx(
                  'relative flex min-h-[4.5rem] items-center gap-2 rounded-2xl p-2 text-left transition-colors',
                  st ? STATUS[st].tile : 'bg-white ring-1 ring-slate-200 active:bg-slate-100 dark:bg-slate-900 dark:ring-slate-800',
                )}
              >
                <Avatar student={s} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{s.firstName}</div>
                  <div className={cx('truncate text-sm', st ? 'opacity-80' : 'text-slate-500')}>{s.lastName}</div>
                </div>
                {st && <span className="absolute right-2 top-2 text-lg font-bold">{STATUS[st].short}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div id="protokoll" className="scroll-mt-16 pt-8" />
      <Section title="Stundenprotokoll">
        <ProtocolFields key={lesson.id} lesson={lesson} update={update} />
        <Button variant="ghost" className="w-full !text-red-600" onClick={async () => {
          if (!confirm('Diese Stunde inkl. Anwesenheit löschen?')) return;
          await remove('lessons', [lesson.id]);
          nav(`/klassen/${cls.id}?tab=stunden`, { replace: true });
        }}><Trash2 size={18} /> Stunde löschen</Button>
      </Section>
    </Page>
  );
}

function ProtocolFields({ lesson, update }: { lesson: Lesson; update: (p: Partial<Lesson>) => void }) {
  const [topic, setTopic] = useState(lesson.topic ?? '');
  const [notes, setNotes] = useState(lesson.notes ?? '');
  const [homework, setHomework] = useState(lesson.homework ?? '');
  return (
    <>
      <Field label="Thema">
        <Input value={topic} placeholder="z. B. Basketball: Korbleger" onChange={(e) => setTopic(e.target.value)} onBlur={() => topic !== (lesson.topic ?? '') && update({ topic })} />
      </Field>
      <Field label="Notizen">
        <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (lesson.notes ?? '') && update({ notes })} />
      </Field>
      <Field label="Hausaufgabe / Material">
        <Input value={homework} placeholder="z. B. Hallenschuhe, Schwimmsachen" onChange={(e) => setHomework(e.target.value)} onBlur={() => homework !== (lesson.homework ?? '') && update({ homework })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Datum"><Input type="date" value={lesson.date} onChange={(e) => e.target.value && update({ date: e.target.value })} /></Field>
        <Field label="Beginn"><Input type="time" value={lesson.start ?? ''} onChange={(e) => update({ start: e.target.value || undefined })} /></Field>
      </div>
    </>
  );
}
