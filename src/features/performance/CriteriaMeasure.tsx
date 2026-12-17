import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { saveMeasurement } from '../../db/actions';
import { Avatar, Button, Card, cx, Empty, Field, Input, Page, Sheet } from '../../components/ui';
import { averageScores, formatPoints, gradeFromScale, DEFAULT_POINT_SCALE } from '../../lib/performance';
import { gradeColor, gradeLabel } from '../../lib/grades';
import { formatShort, todayISO } from '../../lib/dates';
import type { Discipline, Measurement, SchoolClass, Student } from '../../db/types';

const POINTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Bewertung nach eigenen Kriterien: pro Kriterium 1–10 Punkte, Schnitt → Note. */
export default function CriteriaMeasure({ cls, d, students, measurements, categoryName }: {
  cls: SchoolClass; d: Discipline; students: Student[]; measurements: Measurement[]; categoryName?: string;
}) {
  const [date, setDate] = useState(todayISO());
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const criteria = d.criteria ?? [];
  const scale = d.pointScale ?? DEFAULT_POINT_SCALE;
  const dates = useMemo(() => [...new Set([todayISO(), ...measurements.map((m) => m.date)])].sort().reverse(), [measurements]);
  const forStudent = (id: string) => measurements.find((m) => m.studentId === id && m.date === date);
  const back = `/klassen/${cls.id}?tab=leistung`;

  if (criteria.length === 0) {
    return (
      <Page title={d.name} subtitle={cls.name} back={back}>
        <Empty title="Noch keine Kriterien" text="Lege zuerst die Kriterien an, nach denen du bewerten willst."
          action={<Link to={`/disziplinen/${d.id}`}><Button>Kriterien anlegen</Button></Link>} />
      </Page>
    );
  }

  const done = students.filter((s) => criteria.every((c) => forStudent(s.id)?.scores?.[c.id] !== undefined)).length;
  const open = openIdx !== null ? students[openIdx] : undefined;

  return (
    <Page title={d.name} subtitle={`${cls.name} · ${done}/${students.length} vollständig bewertet`} back={back}>
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <Field label="Datum der Bewertung">
          <Input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-44" />
        </Field>
        <div className="mb-4 flex flex-wrap gap-1">
          {dates.filter((x) => x !== date).slice(0, 4).map((x) => (
            <button key={x} onClick={() => setDate(x)} className="min-h-10 rounded-lg bg-slate-200 px-3 text-sm dark:bg-slate-800">{formatShort(x)}</button>
          ))}
        </div>
      </div>
      <p className="mb-2 px-1 text-sm text-slate-500">Kriterien: {criteria.map((c) => c.name).join(' · ')} — Schüler antippen zum Bewerten.</p>
      <Card>
        {students.map((s, i) => {
          const m = forStudent(s.id);
          const avg = averageScores(d, m?.scores);
          const grade = gradeFromScale(scale, avg);
          return (
            <button key={s.id} onClick={() => setOpenIdx(i)}
              className="flex min-h-16 w-full items-center gap-3 border-b border-slate-100 px-3 py-2 text-left last:border-0 active:bg-slate-100 dark:border-slate-800 dark:active:bg-slate-800">
              <Avatar student={s} size={36} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{s.firstName} {s.lastName}</div>
                <div className="flex flex-wrap gap-1 text-xs text-slate-500">
                  {criteria.map((c) => (
                    <span key={c.id} className={cx('rounded px-1.5 py-0.5', m?.scores?.[c.id] !== undefined ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' : 'text-slate-400')}>
                      {c.name.slice(0, 10)} {m?.scores?.[c.id] ?? '–'}
                    </span>
                  ))}
                </div>
              </div>
              <div className="w-14 text-right text-sm tabular-nums text-slate-500">Ø {formatPoints(avg)}</div>
              <div className={cx('w-10 text-center text-2xl font-bold', gradeColor(grade))}>{grade !== undefined ? gradeLabel(grade) : ''}</div>
            </button>
          );
        })}
      </Card>
      <p className="mt-3 px-1 text-xs text-slate-500">
        Note aus dem Punkteschnitt: {scale.map((t, i) => `${i + 1} ab ${String(t).replace('.', ',')}`).join(' · ')} (änderbar unter Disziplinen).
        {categoryName ? ` Noten werden automatisch in „${categoryName}“ eingetragen.` : ''}
      </p>

      {open && openIdx !== null && (
        <Sheet open onClose={() => setOpenIdx(null)} title={`${open.firstName} ${open.lastName}`}>
          <ScoreEditor key={open.id + date} d={d} m={forStudent(open.id)} onChange={(scores) =>
            saveMeasurement({ classId: cls.id, studentId: open.id, disciplineId: d.id, date, scores })} />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" disabled={openIdx === 0} onClick={() => setOpenIdx(openIdx - 1)}><ChevronLeft size={20} /> Vorheriger</Button>
            {openIdx < students.length - 1
              ? <Button onClick={() => setOpenIdx(openIdx + 1)}>Nächster <ChevronRight size={20} /></Button>
              : <Button onClick={() => setOpenIdx(null)}>Fertig</Button>}
          </div>
        </Sheet>
      )}
    </Page>
  );
}

function ScoreEditor({ d, m, onChange }: { d: Discipline; m?: Measurement; onChange: (scores: Record<string, number>) => void }) {
  const scores = m?.scores ?? {};
  const avg = averageScores(d, scores);
  const grade = gradeFromScale(d.pointScale ?? DEFAULT_POINT_SCALE, avg);
  return (
    <>
      {(d.criteria ?? []).map((c) => (
        <div key={c.id} className="mb-4">
          <div className="mb-1.5 flex justify-between px-1 text-sm font-medium">
            <span>{c.name}</span>
            <span className="text-slate-500">{scores[c.id] !== undefined ? `${scores[c.id]} P.` : '–'}</span>
          </div>
          <div className="grid grid-cols-10 gap-1">
            {POINTS.map((p) => (
              <button key={p}
                onClick={() => {
                  const next = { ...scores };
                  if (next[c.id] === p) delete next[c.id]; else next[c.id] = p;
                  onChange(next);
                }}
                className={cx('min-h-12 rounded-lg text-lg font-semibold',
                  scores[c.id] === p ? 'bg-brand text-white' : 'bg-white ring-1 ring-slate-200 active:bg-slate-200 dark:bg-slate-900 dark:ring-slate-800')}>
                {p}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between rounded-xl bg-slate-100 px-4 py-3 dark:bg-slate-800">
        <span className="text-slate-500">Schnitt <b className="text-xl text-slate-900 dark:text-slate-100">{formatPoints(avg)}</b> P.</span>
        <span className="text-slate-500">Note <b className={cx('text-3xl', gradeColor(grade))}>{grade !== undefined ? gradeLabel(grade) : '–'}</b></span>
      </div>
    </>
  );
}
