import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Printer } from 'lucide-react';
import { Button, cx, Empty, IconButton, Page, Segmented } from '../../components/ui';
import { ClassChips } from '../tools/ClassChips';
import { useToolClass } from '../tools/useToolClass';
import { isHeld, STATUS, type Deviation } from '../../lib/attendance';
import { formatDate, fromISO, todayISO } from '../../lib/dates';
import type { Lesson, Student } from '../../db/types';

const fmtDay = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });
const fmtDM = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' });

/** Zelle wie auf der Papierliste: x = anwesend, leer = gefehlt, sonst Kürzel. */
function cellText(st: Deviation | undefined) {
  if (!st) return 'x';
  if (st === 'absent') return '';
  return STATUS[st].short;
}
const isThere = (st: Deviation | undefined) => st !== 'absent' && st !== 'excused';
const countThere = (s: Student, lessons: Lesson[]) => lessons.filter((l) => isThere(l.attendance[s.id])).length;
const nameOf = (s: Student) => `${s.lastName}, ${s.firstName}`;

const LEGEND = `x = anwesend · leer = gefehlt · ${(['excused', 'late', 'noKit', 'injured', 'inactiveExcused', 'inactiveUnexcused'] as Deviation[]).map((k) => `${STATUS[k].short} = ${STATUS[k].label}`).join(' · ')}`;
const PRINT_COLS = 10;
const TEMPLATE_COLS = 5;
const TEMPLATE_MIN_ROWS = 32;

type PrintMode = 'data' | 'template';

export default function AttendanceListPage() {
  const { classes, cls, students, data, setClass } = useToolClass();
  const [printMode, setPrintMode] = useState<PrintMode>('data');
  const scroller = useRef<HTMLDivElement>(null);
  const lessons = useMemo(
    () => Object.values(data.lessons).filter((l) => l.classId === cls?.id && isHeld(l))
      .sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? '').localeCompare(b.start ?? '')),
    [data.lessons, cls?.id],
  );
  // Neueste Stunden sind rechts → beim Öffnen ans Ende scrollen
  useEffect(() => { scroller.current?.scrollTo({ left: scroller.current.scrollWidth }); }, [cls?.id, lessons.length]);

  if (!cls) return <Page title="Anwesenheitsliste" back={true}><Empty title="Noch keine Klasse" /></Page>;

  const sticky = 'sticky z-[1] bg-white dark:bg-slate-900';
  const th = 'border border-slate-300 dark:border-slate-700';

  return (
    <>
      <div className="print:hidden">
        <Page title="Anwesenheitsliste" subtitle={`${cls.name} · ${students.length} Schüler · ${lessons.length} Stunden`} back={true} wide
          actions={<IconButton label="Drucken / PDF" onClick={() => window.print()}><Printer size={24} /></IconButton>}>
          <ClassChips classes={classes} value={cls.id} onChange={setClass} />
          <p className="mb-3 text-sm text-slate-500">{LEGEND}</p>

          {students.length === 0 ? <Empty title="Keine Schüler in dieser Klasse" /> : (
            <div ref={scroller} className="overflow-x-auto rounded-xl ring-1 ring-slate-200 dark:ring-slate-800">
              <table className="border-separate border-spacing-0 bg-white text-sm dark:bg-slate-900">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800">
                    <th className={cx(th, sticky, 'left-0 w-10 min-w-10 !bg-slate-100 py-2 dark:!bg-slate-800')}>Nr.</th>
                    <th className={cx(th, sticky, 'left-10 min-w-40 !bg-slate-100 px-2 text-left sm:min-w-52 dark:!bg-slate-800')}>Name</th>
                    {lessons.map((l) => (
                      <th key={l.id} className={cx(th, 'min-w-12 px-1 py-1 font-semibold')}>
                        <Link to={`/klassen/${cls.id}/stunde/${l.id}`} className={cx('block leading-tight', l.date === todayISO() && 'text-brand')}>
                          <span className="block text-xs font-normal text-slate-500">{fmtDay.format(fromISO(l.date))}</span>
                          {fmtDM.format(fromISO(l.date))}
                        </Link>
                      </th>
                    ))}
                    <th className={cx(th, 'sticky right-0 z-[1] min-w-20 !bg-slate-100 px-2 dark:!bg-slate-800')}>Anwesend</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s, i) => {
                    const n = countThere(s, lessons);
                    return (
                      <tr key={s.id}>
                        <td className={cx(th, sticky, 'left-0 text-center tabular-nums text-slate-500')}>{i + 1}</td>
                        <td className={cx(th, sticky, 'left-10 max-w-52 truncate px-2 py-2')}>
                          <Link to={`/klassen/${cls.id}/schueler/${s.id}`}>{nameOf(s)}</Link>
                        </td>
                        {lessons.map((l) => {
                          const st = l.attendance[s.id];
                          return (
                            <td key={l.id} className={cx(th, 'h-10 text-center font-semibold',
                              st === 'absent' && 'bg-red-50 dark:bg-red-950/40',
                              st && st !== 'absent' && STATUS[st].tile)}>
                              {cellText(st)}
                            </td>
                          );
                        })}
                        <td className={cx(th, 'sticky right-0 z-[1] bg-white px-2 text-center tabular-nums dark:bg-slate-900')}>
                          <b>{n}</b><span className="text-slate-500">/{lessons.length}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {lessons.length === 0 && students.length > 0 && (
            <p className="mt-3 text-sm text-slate-500">Noch keine Stunden erfasst. Stunden legst du in der Klasse unter „Stunden“ an.</p>
          )}

          <div className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <div className="mb-2 font-semibold">Drucken / PDF</div>
            <Segmented<PrintMode> className="mb-3" value={printMode} onChange={setPrintMode} options={[
              { value: 'data', label: 'Mit erfassten Stunden' },
              { value: 'template', label: 'Leere Vorlage mit Namen' },
            ]} />
            <p className="mb-3 text-sm text-slate-500">
              {printMode === 'data'
                ? `Je ${PRINT_COLS} Stunden pro Seite, A4 hoch.`
                : `Wie die Papierliste: Namen eingetragen, ${TEMPLATE_COLS} leere Datumsspalten zum Ausfüllen.`}
              {' '}Tipp iPad: Drucken → Vorschau mit zwei Fingern aufziehen → Teilen → „In Dateien sichern“ ergibt ein PDF.
            </p>
            <Button className="w-full" onClick={() => window.print()}><Printer size={18} /> Drucken / PDF</Button>
          </div>
        </Page>
      </div>

      <PrintSheets className="hidden print:block" title={`Anwesenheitsliste ${cls.name}${cls.subject ? ` · ${cls.subject}` : ''}`}
        subtitle={`Schuljahr ${cls.schoolYear} · Stand ${formatDate(todayISO())}`}
        students={students} lessons={lessons} mode={printMode} />
    </>
  );
}

function PrintSheets({ className, title, subtitle, students, lessons, mode }: {
  className: string; title: string; subtitle: string; students: Student[]; lessons: Lesson[]; mode: PrintMode;
}) {
  const td = 'border border-black px-1';
  if (mode === 'template') {
    const rows = Math.max(students.length, TEMPLATE_MIN_ROWS);
    return (
      <div className={cx(className, 'bg-white text-black')}>
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="mb-3 text-xs italic">Anwesend: x eintragen · leer = gefehlt</p>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-200">
              <th className={cx(td, 'w-10 py-2')}>Nr.</th>
              <th className={td}>Name</th>
              {Array.from({ length: TEMPLATE_COLS }, (_, i) => (
                <th key={i} className={cx(td, 'w-[11%] align-top')}>Datum:<div className="mx-1 mt-3 border-b border-black" /></th>
              ))}
              <th className={cx(td, 'w-20')}>Anwesend</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, i) => (
              <tr key={i} className="h-[7.4mm] break-inside-avoid">
                <td className={cx(td, 'text-center')}>{i + 1}</td>
                <td className={td}>{students[i] ? nameOf(students[i]) : ''}</td>
                {Array.from({ length: TEMPLATE_COLS }, (_, j) => <td key={j} className={td} />)}
                <td className={td} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const chunks: Lesson[][] = [];
  for (let i = 0; i < lessons.length; i += PRINT_COLS) chunks.push(lessons.slice(i, i + PRINT_COLS));
  if (chunks.length === 0) chunks.push([]);
  return (
    <div className={cx(className, 'bg-white text-black')}>
      {chunks.map((chunk, ci) => (
        <section key={ci} className={cx(ci > 0 && 'break-before-page')}>
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="mb-1 text-xs">{subtitle}{chunks.length > 1 ? ` · Seite ${ci + 1}/${chunks.length}` : ''}</p>
          <p className="mb-3 text-xs italic">{LEGEND}</p>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-200">
                <th className={cx(td, 'w-10 py-2')}>Nr.</th>
                <th className={td}>Name</th>
                {chunk.map((l) => (
                  <th key={l.id} className={cx(td, 'w-[8%] text-xs leading-tight')}>
                    <div className="font-normal">{fmtDay.format(fromISO(l.date))}</div>{fmtDM.format(fromISO(l.date))}
                  </th>
                ))}
                {Array.from({ length: chunks.length > 1 ? PRINT_COLS - chunk.length : 0 }, (_, j) => <th key={`e${j}`} className={cx(td, 'w-[8%]')} />)}
                <th className={cx(td, 'w-20 text-xs')}>Anwesend<br />gesamt</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s, i) => (
                <tr key={s.id} className="h-[7.4mm] break-inside-avoid">
                  <td className={cx(td, 'text-center')}>{i + 1}</td>
                  <td className={cx(td, 'whitespace-nowrap')}>{nameOf(s)}</td>
                  {chunk.map((l) => <td key={l.id} className={cx(td, 'text-center font-semibold')}>{cellText(l.attendance[s.id])}</td>)}
                  {Array.from({ length: chunks.length > 1 ? PRINT_COLS - chunk.length : 0 }, (_, j) => <td key={`e${j}`} className={td} />)}
                  <td className={cx(td, 'text-center tabular-nums')}>{countThere(s, lessons)}/{lessons.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

export function AttendanceListLink({ classId }: { classId: string }) {
  return (
    <Link to={`/anwesenheit?klasse=${classId}`}
      className="mb-3 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white font-medium ring-1 ring-slate-200 active:bg-slate-100 dark:bg-slate-900 dark:ring-slate-700">
      <ClipboardList size={18} /> Anwesenheitsliste
    </Link>
  );
}
