import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { put, remove, uid } from '../../db/store';
import { useClass } from '../../hooks/useClass';
import { Avatar, Button, Card, cx, Empty, Field, Input, Page, Segmented } from '../../components/ui';
import { GradePicker } from './GradePicker';
import { gradeColor, gradeLabel } from '../../lib/grades';
import { STATUS } from '../../lib/attendance';
import { todayISO } from '../../lib/dates';

export default function QuickGradePage() {
  const { classId } = useParams();
  const { cls, students, categories, lessons, data } = useClass(classId);
  const nav = useNavigate();
  const [cat, setCat] = useState(categories[0]?.id ?? '');
  const [date, setDate] = useState(todayISO());
  const [comment, setComment] = useState('');
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  /** studentId → gradeId dieser Runde (damit Zurück-Korrigieren möglich ist) */
  const [given, setGiven] = useState<Record<string, string>>({});
  const todays = useMemo(() => lessons.find((l) => l.date === todayISO()), [lessons]);

  if (!cls) return <Page title="Benoten" back="/klassen"><Empty title="Klasse nicht gefunden" /></Page>;
  const back = `/klassen/${cls.id}?tab=noten`;

  if (!started) {
    return (
      <Page title="Schnell benoten" subtitle={cls.name} back={back}>
        <p className="mb-4 text-slate-600 dark:text-slate-400">Alle Schüler nacheinander: Note antippen → nächster Schüler.</p>
        {categories.length === 0 ? <Empty title="Erst eine Notenkategorie anlegen" /> : (
          <>
            <Field label="Kategorie">
              <Segmented value={cat} onChange={setCat} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
            </Field>
            <Field label="Kommentar (für alle)"><Input placeholder="z. B. Korbleger, Bodenturnen-Kür" value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
            <Field label="Datum"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Button big className="w-full" disabled={!cat || !students.length} onClick={() => setStarted(true)}>Los geht's ({students.length} Schüler)</Button>
          </>
        )}
      </Page>
    );
  }

  if (i >= students.length) {
    const n = Object.keys(given).length;
    return (
      <Page title="Fertig!" subtitle={`${n} Noten vergeben`} back={back}>
        <Card className="mb-4">
          {students.map((s) => {
            const g = given[s.id] ? data.grades[given[s.id]] : undefined;
            return (
              <button key={s.id} onClick={() => setI(students.indexOf(s))} className="flex min-h-12 w-full items-center justify-between border-b border-slate-100 px-4 last:border-0 dark:border-slate-800">
                <span>{s.lastName}, {s.firstName}</span>
                <span className={cx('text-lg font-bold', gradeColor(g?.value))}>{g ? gradeLabel(g.value) : '–'}</span>
              </button>
            );
          })}
        </Card>
        <Button big className="w-full" onClick={() => nav(back)}>Zur Notenübersicht</Button>
      </Page>
    );
  }

  const s = students[i];
  const current = given[s.id] ? data.grades[given[s.id]] : undefined;
  const status = todays?.attendance[s.id];

  async function pick(v: number) {
    const id = given[s.id] ?? uid();
    await put('grades', { id, classId: cls!.id, studentId: s.id, categoryId: cat, value: v, date, comment: comment.trim() || undefined });
    setGiven({ ...given, [s.id]: id });
    setI(i + 1);
  }

  return (
    <Page title={`${i + 1} / ${students.length}`} subtitle={`${categories.find((c) => c.id === cat)?.name}${comment ? ' · ' + comment : ''}`} back={back}>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className="h-full bg-brand transition-all" style={{ width: `${(i / students.length) * 100}%` }} />
      </div>
      <div className="mb-5 flex items-center gap-4">
        <Avatar student={s} size={72} />
        <div className="min-w-0">
          <div className="truncate text-3xl font-semibold">{s.firstName}</div>
          <div className="truncate text-lg text-slate-500">{s.lastName}</div>
          {status && <span className={`mt-1 inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS[status].tile}`}>Heute: {STATUS[status].label}</span>}
        </div>
      </div>
      <GradePicker value={current?.value} onPick={pick} />
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Button variant="secondary" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={20} /> Zurück</Button>
        <Button variant="secondary" disabled={!current} className="!text-red-600" onClick={async () => {
          if (!current) return;
          await remove('grades', [current.id]);
          const g = { ...given }; delete g[s.id]; setGiven(g);
        }}>Entfernen</Button>
        <Button variant="secondary" onClick={() => setI(i + 1)}>Weiter <ChevronRight size={20} /></Button>
      </div>
    </Page>
  );
}
