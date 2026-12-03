import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Timer } from 'lucide-react';
import { saveMeasurement } from '../../db/actions';
import { useClass } from '../../hooks/useClass';
import { Avatar, Card, cx, Empty, Field, Input, Page } from '../../components/ui';
import { findTable, formatValue, gradeFromTable, isCriteria, parseValue, unitShort } from '../../lib/performance';
import { gradeColor } from '../../lib/grades';
import { formatShort, todayISO } from '../../lib/dates';
import { StopwatchPanel } from './StopwatchPanel';
import CriteriaMeasure from './CriteriaMeasure';
import { useStopwatch } from './useStopwatch';
import type { Discipline, Student } from '../../db/types';

export default function MeasurePage() {
  const { classId, disciplineId } = useParams();
  const { cls, students, data } = useClass(classId);
  const d = disciplineId ? data.disciplines[disciplineId] : undefined;
  const [date, setDate] = useState(todayISO());
  const sw = useStopwatch();
  const [selectedLap, setSelectedLap] = useState<number>();
  const isTime = d?.unit === 's' || d?.unit === 'min';

  const ms = useMemo(() => Object.values(data.measurements).filter((m) => m.classId === classId && m.disciplineId === disciplineId), [data.measurements, classId, disciplineId]);
  const dates = useMemo(() => [...new Set([todayISO(), ...ms.map((m) => m.date)])].sort().reverse(), [ms]);
  const tables = useMemo(() => Object.values(data.gradeTables), [data.gradeTables]);
  if (!cls || !d) return <Page title="Messen" back={`/klassen/${classId}?tab=leistung`}><Empty title="Nicht gefunden" /></Page>;
  if (isCriteria(d)) {
    return <CriteriaMeasure cls={cls} d={d} students={students} measurements={ms}
      categoryName={cls.measurementCategoryId ? data.categories[cls.measurementCategoryId]?.name : undefined} />;
  }

  const save = (studentId: string, value: number | undefined) =>
    saveMeasurement({ classId: cls.id, studentId, disciplineId: d.id, date, value });

  function timeFor(studentId: string) {
    if (selectedLap !== undefined) {
      const lap = sw.laps.find((l) => l.id === selectedLap);
      if (!lap) return;
      sw.assign(lap.id, studentId);
      setSelectedLap(undefined);
      save(studentId, Math.round(lap.t / 10) / 100);
    } else if (sw.running) {
      const lap = sw.lap(studentId);
      save(studentId, Math.round(lap.t / 10) / 100);
    }
  }

  return (
    <Page title={d.name} subtitle={`${cls.name} · Klasse ${cls.gradeLevel}`} back={`/klassen/${cls.id}?tab=leistung`}>
      {isTime && (
        <div className="mb-4">
          <StopwatchPanel sw={sw} selectedLap={selectedLap} onSelectLap={setSelectedLap}
            nameOf={(id) => data.students[id]?.firstName ?? '?'} />
          <p className="mt-2 px-1 text-xs text-slate-500">
            Läuft die Uhr: <Timer size={12} className="inline" /> beim Schüler tippen = Zeit im Ziel übernehmen.
            Oder „Runde“ drücken und die Zeit später zuordnen (Runde antippen, dann <Timer size={12} className="inline" />).
          </p>
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <Field label="Datum der Messung">
          <Input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-44" />
        </Field>
        <div className="mb-4 flex flex-wrap gap-1">
          {dates.filter((x) => x !== date).slice(0, 4).map((x) => (
            <button key={x} onClick={() => setDate(x)} className="min-h-10 rounded-lg bg-slate-200 px-3 text-sm dark:bg-slate-800">{formatShort(x)}</button>
          ))}
        </div>
      </div>
      <Card>
        {students.map((s) => {
          const m = ms.find((x) => x.studentId === s.id && x.date === date);
          const grade = gradeFromTable(d, findTable(tables, d.id, cls.gradeLevel, s.gender), m?.value);
          return (
            <Row key={s.id} s={s} d={d} value={m?.value} grade={grade} onSave={(v) => save(s.id, v)}
              timeButton={isTime ? { active: sw.running || selectedLap !== undefined, onTap: () => timeFor(s.id) } : undefined} />
          );
        })}
      </Card>
      <p className="mt-3 px-1 text-xs text-slate-500">
        {cls.measurementCategoryId ? `Noten werden automatisch in „${data.categories[cls.measurementCategoryId]?.name}“ eingetragen.` : 'Noten werden nicht in die Notenübersicht übernommen (in den Kategorien einstellbar).'}
      </p>
    </Page>
  );
}

function Row({ s, d, value, grade, onSave, timeButton }: {
  s: Student; d: Discipline; value?: number; grade?: number; onSave: (v: number | undefined) => void;
  timeButton?: { active: boolean; onTap: () => void };
}) {
  const [text, setText] = useState(formatValue(d.unit, value));
  useEffect(() => setText(formatValue(d.unit, value)), [value, d.unit]);
  const commit = () => {
    const v = parseValue(d.unit, text);
    if (v !== value) onSave(v);
  };
  return (
    <div className="flex min-h-16 items-center gap-2 border-b border-slate-100 px-3 py-2 last:border-0 dark:border-slate-800">
      <Avatar student={s} size={36} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{s.firstName} {s.lastName[0] ?? ''}.</div>
        <div className="text-xs text-slate-500">{s.gender ?? '–'}</div>
      </div>
      {timeButton && (
        <button onClick={timeButton.onTap} disabled={!timeButton.active} aria-label="Zeit übernehmen"
          className={cx('flex h-12 w-12 items-center justify-center rounded-xl', timeButton.active ? 'bg-brand text-white active:bg-brand-dark' : 'bg-slate-100 text-slate-400 dark:bg-slate-800')}>
          <Timer />
        </button>
      )}
      <div className="relative w-24">
        <Input inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="!py-2.5 pr-8 text-right tabular-nums" />
        <span className="pointer-events-none absolute right-2 top-3 text-xs text-slate-400">{unitShort[d.unit]}</span>
      </div>
      <div className={cx('w-8 text-center text-2xl font-bold', gradeColor(grade))}>{grade ?? ''}</div>
    </div>
  );
}
