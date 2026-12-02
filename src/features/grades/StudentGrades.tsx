import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { put } from '../../db/store';
import { useClass } from '../../hooks/useClass';
import { Button, Card, cx, ListRow, Section } from '../../components/ui';
import { computeStudent, formatAvg, gradeColor, gradeLabel } from '../../lib/grades';
import { formatDate } from '../../lib/dates';
import { GradeSheet } from './GradeSheet';
import type { Grade } from '../../db/types';

export default function StudentGrades({ classId, studentId }: { classId: string; studentId: string }) {
  const { categories, grades, data } = useClass(classId);
  const student = data.students[studentId];
  const mine = useMemo(() => grades.filter((g) => g.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date)), [grades, studentId]);
  const r = computeStudent(studentId, categories, grades);
  const [sheet, setSheet] = useState<{ grade?: Grade } | null>(null);
  if (!student) return null;
  const override = student.finalGradeOverride;

  return (
    <Section title="Noten" action={<Button variant="ghost" className="!min-h-8 !px-2" onClick={() => setSheet({})}><Plus size={18} /> Note</Button>}>
      <Card className="mb-3 p-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-sm text-slate-500">Gewichteter Schnitt</div>
            <div className="text-2xl font-semibold tabular-nums">{formatAvg(r.average)}</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-slate-500">{override !== undefined ? 'Gesamtnote (manuell)' : 'Vorschlag'}</div>
            <div className={cx('text-4xl font-bold', gradeColor(override ?? r.suggestion))}>{override ?? r.suggestion ?? '–'}</div>
          </div>
        </div>
        <div className="mt-3 text-xs text-slate-500">Gesamtnote festlegen:</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <button key={n} onClick={() => put('students', { ...student, finalGradeOverride: override === n ? undefined : n })}
              className={cx('min-h-11 rounded-lg font-semibold', override === n ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800')}>{n}</button>
          ))}
          <button onClick={() => put('students', { ...student, finalGradeOverride: undefined })}
            className={cx('min-h-11 rounded-lg text-xs font-semibold', override === undefined ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800')}>Auto</button>
        </div>
      </Card>
      {categories.map((c) => {
        const list = mine.filter((g) => g.categoryId === c.id);
        return (
          <div key={c.id} className="mb-3">
            <div className="mb-1 flex justify-between px-1 text-sm">
              <span className="font-medium">{c.name} <span className="text-slate-500">· {c.weight} %</span></span>
              <span className={cx('font-semibold tabular-nums', gradeColor(r.perCategory[c.id]))}>Ø {formatAvg(r.perCategory[c.id])}</span>
            </div>
            <Card>
              {list.length === 0 && <div className="px-4 py-3 text-sm text-slate-500">Noch keine Noten</div>}
              {list.map((g) => (
                <ListRow key={g.id} onClick={() => setSheet({ grade: g })} chevron={false}
                  left={<span className={cx('w-10 text-center text-xl font-bold', gradeColor(g.value))}>{gradeLabel(g.value)}</span>}
                  title={g.comment || '—'} subtitle={formatDate(g.date) + (g.measurementId ? ' · aus Messung' : '')} />
              ))}
            </Card>
          </div>
        );
      })}
      <GradeSheet open={!!sheet} onClose={() => setSheet(null)} classId={classId} studentId={studentId} categories={categories} grade={sheet?.grade} />
    </Section>
  );
}
