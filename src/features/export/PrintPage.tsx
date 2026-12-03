import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Printer } from 'lucide-react';
import { useData } from '../../db/store';
import { Button, Empty } from '../../components/ui';
import { gradeOverview } from '../../lib/exportGrades';
import { formatAvg, gradeLabel } from '../../lib/grades';
import { DEVIATIONS, STATUS } from '../../lib/attendance';
import { formatDate, todayISO } from '../../lib/dates';
import { formatRatingAvg } from '../../lib/rating';

export default function PrintPage() {
  const { classId } = useParams();
  const data = useData();
  const nav = useNavigate();
  const [details, setDetails] = useState(false);
  if (!classId || !data.classes[classId]) return <Empty title="Klasse nicht gefunden" />;
  const { cls, categories, rows, lessonCount } = gradeOverview(data, classId);

  return (
    <div className="print-page min-h-full bg-white text-slate-900">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white p-3 print:hidden">
        <Button variant="ghost" onClick={() => nav(`/klassen/${classId}?tab=noten`)}><ChevronLeft /> Zurück</Button>
        <label className="flex min-h-touch items-center gap-2 px-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-green-600" checked={details} onChange={(e) => setDetails(e.target.checked)} />
          Einzelnoten
        </label>
        <div className="flex-1" />
        <Button onClick={() => window.print()}><Printer size={18} /> Drucken / PDF</Button>
      </div>
      <p className="px-6 pt-3 text-xs text-slate-500 print:hidden">Tipp iPad: Drucken → mit zwei Fingern auf die Vorschau aufziehen → Teilen → „In Dateien sichern“ ergibt ein PDF.</p>

      <div className="mx-auto max-w-4xl p-6 text-sm">
        <h1 className="text-2xl font-bold">Notenübersicht {cls!.name} · {cls!.subject}</h1>
        <p className="mb-4 text-slate-600">
          Schuljahr {cls!.schoolYear} · Stand {formatDate(todayISO())} · {rows.length} Schüler · {lessonCount} erfasste Stunden ·
          Gewichtung: {categories.map((c) => `${c.name} ${c.weight} %`).join(', ')}
        </p>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-800 text-left">
              <th className="py-1.5 pr-2">Name</th>
              {categories.map((c) => <th key={c.id} className="px-1 text-center">{c.name}</th>)}
              <th className="px-1 text-center">Ø</th>
              <th className="px-1 text-center">Note</th>
              {DEVIATIONS.map((k) => <th key={k} className="w-8 px-1 text-center" title={STATUS[k].label}>{STATUS[k].short}</th>)}
              <th className="px-1 text-center" title="Ø Stundenbewertung">Bew.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ s, r, att, rating, final, grades }) => (
              <tr key={s.id} className="break-inside-avoid border-b border-slate-300 align-top">
                <td className="py-1.5 pr-2">
                  <div className="font-medium">{s.lastName}, {s.firstName}</div>
                  {details && grades.length > 0 && (
                    <div className="mt-0.5 text-xs text-slate-600">
                      {categories.map((c) => {
                        const gs = grades.filter((g) => g.categoryId === c.id);
                        return gs.length ? <div key={c.id}>{c.name}: {gs.map((g) => `${gradeLabel(g.value)}${g.comment ? ` (${g.comment})` : ''}`).join(', ')}</div> : null;
                      })}
                    </div>
                  )}
                </td>
                {categories.map((c) => <td key={c.id} className="px-1 py-1.5 text-center tabular-nums">{formatAvg(r.perCategory[c.id])}</td>)}
                <td className="px-1 py-1.5 text-center tabular-nums">{formatAvg(r.average)}</td>
                <td className="px-1 py-1.5 text-center text-base font-bold">{final ?? '–'}{s.finalGradeOverride !== undefined ? '*' : ''}</td>
                {DEVIATIONS.map((k) => <td key={k} className="px-1 py-1.5 text-center tabular-nums text-slate-600">{att.counts[k] || ''}</td>)}
                <td className="px-1 py-1.5 text-center tabular-nums">{rating.n ? formatRatingAvg(rating.average) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-500">
          * manuell festgelegt · Bew. = Ø Stundenbewertung (−2 bis +2) · {DEVIATIONS.map((k) => `${STATUS[k].short} = ${STATUS[k].label}`).join(' · ')}
        </p>
      </div>
    </div>
  );
}
