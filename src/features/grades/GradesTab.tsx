import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListChecks, SlidersHorizontal } from 'lucide-react';
import { useClass } from '../../hooks/useClass';
import { Button, Card, cx, Empty } from '../../components/ui';
import { computeStudent, formatAvg, gradeColor } from '../../lib/grades';
import { CategoriesSheet } from './CategoriesSheet';
import { exportActions } from './exportActions';

export default function GradesTab({ classId }: { classId: string }) {
  const { students, categories, grades } = useClass(classId);
  const [catOpen, setCatOpen] = useState(false);
  const nav = useNavigate();
  const rows = useMemo(() => students.map((s) => ({ s, r: computeStudent(s.id, categories, grades) })), [students, categories, grades]);

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <Button onClick={() => nav(`/klassen/${classId}/schnellbewertung`)}><ListChecks size={18} /> Benoten</Button>
        <Button variant="secondary" onClick={() => setCatOpen(true)}><SlidersHorizontal size={18} /> Kategorien</Button>
      </div>
      <p className="mb-3 px-1 text-sm text-slate-500">
        {categories.map((c) => `${c.name} ${c.weight} %`).join(' · ') || 'Keine Kategorien'}
      </p>
      {students.length === 0 ? <Empty title="Keine Schüler" /> : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-slate-800">
                <th className="px-3 py-2 font-medium">Name</th>
                {categories.map((c) => <th key={c.id} className="px-1 py-2 text-center font-medium">{c.name.split(/[ /]/)[0].slice(0, 7)}</th>)}
                <th className="px-2 py-2 text-center font-medium">Ø</th>
                <th className="px-2 py-2 text-center font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ s, r }) => {
                const final = s.finalGradeOverride ?? r.suggestion;
                return (
                  <tr key={s.id} onClick={() => nav(`/klassen/${classId}/schueler/${s.id}`)}
                    className="cursor-pointer border-b border-slate-100 last:border-0 active:bg-slate-100 dark:border-slate-800 dark:active:bg-slate-800">
                    <td className="max-w-[8rem] truncate py-3 pl-3 pr-1 font-medium">{s.lastName}, {s.firstName[0]}.</td>
                    {categories.map((c) => (
                      <td key={c.id} className={cx('px-1 py-3 text-center tabular-nums', gradeColor(r.perCategory[c.id]))}>
                        {formatAvg(r.perCategory[c.id])}<span className="ml-0.5 hidden text-[10px] text-slate-400 sm:inline">{r.counts[c.id] ? `(${r.counts[c.id]})` : ''}</span>
                      </td>
                    ))}
                    <td className="px-2 py-3 text-center tabular-nums text-slate-600 dark:text-slate-400">{formatAvg(r.average)}</td>
                    <td className={cx('px-2 py-3 text-center text-lg font-bold', gradeColor(final))}>
                      {final ?? '–'}{s.finalGradeOverride !== undefined && <span className="text-xs text-slate-400">✎</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
      {exportActions.map(({ id, Component }) => <Component key={id} classId={classId} />)}
      <CategoriesSheet open={catOpen} onClose={() => setCatOpen(false)} classId={classId} />
    </>
  );
}
