import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Ban, NotebookPen, Star, Trash2, Undo2 } from 'lucide-react';
import { put, remove } from '../../db/store';
import { useClass } from '../../hooks/useClass';
import { Avatar, Button, cx, Empty, Field, Input, Page, Section, Segmented, TextArea } from '../../components/ui';
import { RATING, RATINGS, type Rating } from '../../lib/rating';
import { DEVIATIONS, STATUS, type Deviation } from '../../lib/attendance';
import { formatLong } from '../../lib/dates';
import { StudentNoteSheet } from './StudentNoteSheet';
import LessonPlanCard from '../planning/LessonPlanCard';
import type { Lesson } from '../../db/types';

type Mode = 'attendance' | 'rating' | 'note';

export default function LessonPage() {
  const { classId, lessonId } = useParams();
  const { cls, students, data } = useClass(classId);
  const lesson = lessonId ? data.lessons[lessonId] : undefined;
  const [mode, setMode] = useState<Mode>('attendance');
  const [brush, setBrush] = useState<Deviation>('absent');
  const [ratingBrush, setRatingBrush] = useState<Rating>(1);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const nav = useNavigate();
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === '#protokoll') setTimeout(() => document.getElementById('protokoll')?.scrollIntoView({ behavior: 'smooth' }), 50);
  }, [hash]);
  if (!cls || !lesson) return <Page title="Stunde" back={`/klassen/${classId}`}><Empty title="Stunde nicht gefunden" /></Page>;

  const update = (patch: Partial<Lesson>) => put('lessons', { ...lesson, ...patch });
  function tap(studentId: string) {
    if (mode === 'note') { setNoteFor(studentId); return; }
    if (mode === 'rating') {
      const ratings = { ...lesson!.ratings };
      if (ratings[studentId] === ratingBrush) delete ratings[studentId];
      else ratings[studentId] = ratingBrush;
      update({ ratings });
      return;
    }
    const attendance = { ...lesson!.attendance };
    if (attendance[studentId] === brush) delete attendance[studentId];
    else attendance[studentId] = brush;
    update({ attendance });
  }
  const devCount = (k: Deviation) => students.filter((s) => lesson.attendance[s.id] === k).length;
  const notes = lesson.studentNotes ?? {};
  const ratings = lesson.ratings ?? {};
  const noteCount = students.filter((s) => notes[s.id]).length;
  const ratedCount = students.filter((s) => ratings[s.id] !== undefined).length;
  const present = students.filter((s) => !lesson.attendance[s.id] || lesson.attendance[s.id] === 'late').length;
  const brushCls = (active: boolean, activeCls: string) => cx(
    'flex min-h-14 flex-col items-center justify-center rounded-xl px-1 text-[11px] font-medium leading-tight',
    active ? `${activeCls} ring-2 ring-offset-2 ring-slate-900 ring-offset-slate-50 dark:ring-white dark:ring-offset-slate-950` : 'bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800',
  );

  return (
    <Page title={`${cls.name} · Stunde`} subtitle={`${formatLong(lesson.date)}${lesson.start ? ` · ${lesson.start}` : ''}`} back={`/klassen/${cls.id}?tab=stunden`} wide>
      {lesson.cancelled && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-slate-200 p-4 dark:bg-slate-800">
          <Ban className="shrink-0 text-slate-500" />
          <div className="flex-1 font-semibold">Diese Stunde fällt aus.<div className="text-sm font-normal text-slate-500">Sie zählt nicht in Anwesenheit und Statistik.</div></div>
          <Button variant="secondary" onClick={() => update({ cancelled: undefined })}><Undo2 size={18} /> Findet statt</Button>
        </div>
      )}
      <LessonPlanCard lesson={lesson} />
      <div className="sticky top-[57px] z-10 -mx-4 mb-3 bg-slate-50/95 px-4 pb-2 pt-1 backdrop-blur dark:bg-slate-950/95">
        <Segmented<Mode> className="mb-2" value={mode} onChange={setMode} options={[
          { value: 'attendance', label: 'Anwesenheit' },
          { value: 'rating', label: <span className="inline-flex items-center gap-1"><Star size={14} /> Bewertung</span> },
          { value: 'note', label: <span className="inline-flex items-center gap-1"><NotebookPen size={14} /> Notiz</span> },
        ]} />
        {mode === 'attendance' && (
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
            {DEVIATIONS.map((k) => (
              <button key={k} onClick={() => setBrush(k)} className={brushCls(brush === k, STATUS[k].tile)}>
                <span className="text-lg font-bold leading-none">{STATUS[k].short}</span>
                <span className="mt-0.5 line-clamp-2 text-center">{STATUS[k].label}</span>
              </button>
            ))}
          </div>
        )}
        {mode === 'rating' && (
          <div className="grid grid-cols-5 gap-1.5">
            {RATINGS.map((r) => (
              <button key={r} onClick={() => setRatingBrush(r)} className={cx(brushCls(ratingBrush === r, RATING[r].pill), '!text-2xl !font-bold')}>
                {RATING[r].label}
              </button>
            ))}
          </div>
        )}
        <div className="mt-2 text-center text-sm text-slate-500">
          <b className="text-slate-900 dark:text-slate-100">{present}</b> von {students.length} aktiv
          {DEVIATIONS.filter(devCount).map((k) => <span key={k}> · {devCount(k)} {STATUS[k].short}</span>)}
          {ratedCount > 0 && <span> · {ratedCount} bewertet</span>}
          {noteCount > 0 && <span> · {noteCount} Notiz{noteCount > 1 ? 'en' : ''}</span>}
          <span className="block text-xs">
            {mode === 'note' ? 'Schüler antippen, um eine Notiz für diese Stunde zu schreiben.'
              : mode === 'rating' ? 'Bewertung wählen, dann Schüler antippen. Nochmal tippen = Bewertung entfernen.'
              : 'Status wählen, dann Schüler antippen. Nochmal tippen = anwesend.'}
          </span>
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
                  <div className={cx('truncate text-sm', st ? 'opacity-80' : 'text-slate-500')}>
                    {mode === 'note' && notes[s.id] ? <i>{notes[s.id]}</i> : s.lastName}
                  </div>
                </div>
                {st && <span className="absolute right-2 top-2 text-lg font-bold">{STATUS[st].short}</span>}
                <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                  {notes[s.id] && <NotebookPen size={16} className={st ? 'opacity-90' : 'text-slate-500'} aria-label="hat Notiz" />}
                  {ratings[s.id] !== undefined && (
                    <span className={cx('min-w-7 rounded-md px-1.5 text-center text-sm font-bold leading-6 ring-1 ring-black/10', RATING[ratings[s.id] as Rating]?.pill)}>
                      {RATING[ratings[s.id] as Rating]?.label}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {noteCount > 0 && <div className="pt-8" />}
      {noteCount > 0 && (
        <Section title="Notizen zu Schülern">
          <div className="space-y-2">
            {students.filter((s) => notes[s.id]).map((s) => (
              <button key={s.id} onClick={() => setNoteFor(s.id)}
                className="flex w-full items-start gap-3 rounded-xl bg-white p-3 text-left ring-1 ring-slate-200 active:bg-slate-100 dark:bg-slate-900 dark:ring-slate-800">
                <Avatar student={s} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{s.firstName} {s.lastName}</div>
                  <div className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-400">{notes[s.id]}</div>
                </div>
              </button>
            ))}
          </div>
        </Section>
      )}

      <div id="protokoll" className="scroll-mt-16 pt-8" />
      <Section title="Stundenprotokoll">
        <ProtocolFields key={`${lesson.id}-${lesson.topic ?? ''}`} lesson={lesson} update={update} />
        {!lesson.cancelled && (
          <Button variant="secondary" className="mb-2 w-full" onClick={() => update({ cancelled: true })}><Ban size={18} /> Stunde fällt aus</Button>
        )}
        <Button variant="ghost" className="w-full !text-red-600" onClick={async () => {
          if (!confirm('Diese Stunde inkl. Anwesenheit löschen?')) return;
          await remove('lessons', [lesson.id]);
          nav(`/klassen/${cls.id}?tab=stunden`, { replace: true });
        }}><Trash2 size={18} /> Stunde löschen</Button>
      </Section>

      <StudentNoteSheet
        student={noteFor ? data.students[noteFor] : undefined}
        note={noteFor ? notes[noteFor] ?? '' : ''}
        onClose={() => setNoteFor(null)}
        onSave={(text) => {
          const studentNotes = { ...notes };
          if (text.trim()) studentNotes[noteFor!] = text.trim();
          else delete studentNotes[noteFor!];
          update({ studentNotes });
          setNoteFor(null);
        }}
      />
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
