import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Ban, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, ClipboardCheck, Pencil, Play, Undo2, Users } from 'lucide-react';
import { getState, put, remove, useData, useSettings } from '../../db/store';
import { ensureLesson } from '../../db/actions';
import { Button, cx, Empty, IconButton, Page, Section, Sheet } from '../../components/ui';
import { formatLong, isoWeek, nowHHMM, toISO, todayISO, weekday, WEEKDAYS } from '../../lib/dates';
import { slotsForDate, weekTypeFor } from '../../lib/timetable';
import { DEVIATIONS, STATUS } from '../../lib/attendance';
import type { Lesson, LessonPlan, Topic, TimetableSlot } from '../../db/types';
import { activeTopicsFor, formatUE, nextPlan, plansOf, ueRanges } from '../../lib/planning';
import type { Data as AppData } from '../../db/store';

/** Ein Eintrag im Wochenkalender: Stundenplan-Platz und/oder erfasste Stunde. */
interface Entry { key: string; date: string; classId: string; start?: string; end?: string; room?: string; slot?: TimetableSlot; lesson?: Lesson }

const fmtDM = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' });
const fmtRange = (a: Date, b: Date) => `${fmtDM.format(a)} – ${fmtDM.format(b)}`;

function mondayOf(d: Date, weekOffset: number) {
  const m = new Date(d);
  m.setHours(12, 0, 0, 0);
  m.setDate(m.getDate() - (weekday(m) - 1) + weekOffset * 7);
  return m;
}

/** Geplante Stunde: zugeordnet oder die nächste vorbereitete aus den aktiven Themen der Klasse. */
function planFor(data: AppData, classId: string, lesson?: Lesson): { topic: Topic; plan: LessonPlan; assigned: boolean } | undefined {
  if (lesson?.planId && data.plans[lesson.planId]) {
    const plan = data.plans[lesson.planId];
    const topic = data.topics[plan.topicId];
    return topic ? { topic, plan, assigned: true } : undefined;
  }
  const lessons = Object.values(data.lessons);
  for (const topic of activeTopicsFor(data.topics, classId)) {
    const plan = nextPlan(plansOf(topic.id, data.plans), lessons, classId, lesson?.id);
    if (plan) return { topic, plan, assigned: false };
  }
  return undefined;
}

export default function TodayPage() {
  const data = useData();
  const settings = useSettings();
  const nav = useNavigate();
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState<Entry | null>(null);
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((n) => n + 1), 30_000); return () => clearInterval(t); }, []);
  const todayRef = useRef<HTMLDivElement>(null);

  const today = todayISO();
  const now = nowHHMM();
  const monday = mondayOf(new Date(), offset);
  const wt = weekTypeFor(monday, settings);
  const activeClass = (id: string) => data.classes[id] && !data.classes[id].archived;
  const slots = useMemo(() => Object.values(data.slots).filter((s) => activeClass(s.classId)), [data.slots, data.classes]); // eslint-disable-line react-hooks/exhaustive-deps

  const days = useMemo(() => {
    const out: { iso: string; date: Date; entries: Entry[] }[] = [];
    for (let i = 0; i < 6; i++) {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      const iso = toISO(date);
      const dayLessons = Object.values(data.lessons).filter((l) => l.date === iso && activeClass(l.classId));
      const daySlots = slotsForDate(slots, iso, settings);
      const entries: Entry[] = daySlots.map((slot) => {
        const lesson = dayLessons.find((l) => l.slotId === slot.id);
        return { key: slot.id, date: iso, classId: slot.classId, start: slot.start, end: slot.end, room: slot.room, slot, lesson };
      });
      const slotIds = new Set(daySlots.map((s) => s.id));
      for (const l of dayLessons) {
        if (!l.slotId || !slotIds.has(l.slotId)) entries.push({ key: l.id, date: iso, classId: l.classId, start: l.start, lesson: l });
      }
      entries.sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''));
      out.push({ iso, date, entries });
    }
    // Samstag nur zeigen, wenn dort etwas liegt
    return out[5].entries.length ? out : out.slice(0, 5);
  }, [data.lessons, slots, settings, offset]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auf dem iPhone (Tage untereinander) direkt zum heutigen Tag springen
  useEffect(() => {
    if (offset === 0 && window.innerWidth < 640) todayRef.current?.scrollIntoView({ block: 'start' });
  }, [offset]);

  const overdue = !settings.lastBackupAt || Date.now() - settings.lastBackupAt > 14 * 86_400_000;
  const friday = new Date(monday); friday.setDate(monday.getDate() + days.length - 1);

  async function openEntry(e: Entry) {
    if (e.lesson && !e.lesson.cancelled) { nav(`/klassen/${e.classId}/stunde/${e.lesson.id}`); return; }
    if (e.date === today && e.slot) {
      const id = await ensureLesson(e.classId, e.date, e.slot.id, e.slot.start);
      nav(`/klassen/${e.classId}/stunde/${id}`);
      return;
    }
    setPicked(e); // Zukunft oder nicht erfasste vergangene Stunde: erst nachfragen
  }

  return (
    <Page
      title="Heute"
      subtitle={formatLong(today)}
      wide
      actions={<Link to="/stundenplan"><IconButton label="Stundenplan bearbeiten"><CalendarDays size={24} /></IconButton></Link>}
    >
      {overdue && (
        <Link to="/einstellungen" className="mb-4 flex items-center gap-2 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
          <AlertTriangle size={18} className="shrink-0" /> {settings.lastBackupAt ? 'Letztes Backup ist über 2 Wochen alt.' : 'Noch kein Backup gemacht.'} Jetzt sichern →
        </Link>
      )}

      <div className="mb-3 flex items-center gap-1">
        <IconButton label="Vorige Woche" onClick={() => setOffset(offset - 1)}><ChevronLeft size={26} /></IconButton>
        <div className="min-w-0 flex-1 text-center">
          <div className="font-semibold">KW {isoWeek(monday)}{wt ? ` · ${wt}-Woche` : ''}</div>
          <div className="text-sm text-slate-500">{fmtRange(monday, friday)}</div>
        </div>
        <IconButton label="Nächste Woche" onClick={() => setOffset(offset + 1)}><ChevronRight size={26} /></IconButton>
      </div>
      {offset !== 0 && (
        <Button variant="ghost" className="mb-2 w-full" onClick={() => setOffset(0)}>Zur aktuellen Woche</Button>
      )}

      {slots.length === 0 && Object.keys(data.lessons).length === 0 ? (
        <Empty icon={<CalendarDays size={44} />} title="Noch kein Stundenplan" text="Trage deine Stunden ein, dann zeigt Pfiff hier deine Woche."
          action={<Link to="/stundenplan"><Button>Stundenplan anlegen</Button></Link>} />
      ) : (
        <div className={cx('grid gap-3', days.length === 6 ? 'sm:grid-cols-6' : 'sm:grid-cols-5')}>
          {days.map((d) => {
            const isToday = d.iso === today;
            return (
              <div key={d.iso} ref={isToday ? todayRef : undefined} className="scroll-mt-16">
                <div className={cx('mb-1.5 flex items-baseline gap-2 px-1 sm:flex-col sm:items-center sm:gap-0',
                  isToday ? 'text-brand' : d.iso < today ? 'text-slate-400' : 'text-slate-600 dark:text-slate-300')}>
                  <span className="font-semibold">{WEEKDAYS[weekday(d.date) - 1]}</span>
                  <span className={cx('text-sm tabular-nums', isToday && 'rounded-full bg-brand px-2 font-semibold text-white')}>{fmtDM.format(d.date)}</span>
                </div>
                <div className={cx('space-y-2 rounded-2xl p-1.5', isToday ? 'bg-brand-light/60 dark:bg-green-950/30' : 'bg-slate-100 dark:bg-slate-900/60')}>
                  {d.entries.length === 0 && <div className="px-2 py-3 text-center text-sm text-slate-400">frei</div>}
                  {d.entries.map((e) => <EntryCard key={e.key} e={e} data={data} today={today} now={now} onClick={() => openEntry(e)} />)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <QuickStart />

      <EntrySheet entry={picked} data={data} today={today} onClose={() => setPicked(null)}
        onStart={async (e) => {
          const id = await ensureLesson(e.classId, e.date, e.slot?.id, e.start);
          setPicked(null);
          nav(`/klassen/${e.classId}/stunde/${id}`);
        }}
        onCancel={async (e) => {
          const id = await ensureLesson(e.classId, e.date, e.slot?.id, e.start);
          const l = getState().data.lessons[id] ?? { id, classId: e.classId, date: e.date, slotId: e.slot?.id, start: e.start, attendance: {} };
          await put('lessons', { ...l, cancelled: true });
          setPicked(null);
        }}
        onRestore={async (e) => {
          const l = e.lesson!;
          const empty = !Object.keys(l.attendance).length && !l.topic && !l.notes && !l.planId && !l.noPlan
            && !Object.keys(l.studentNotes ?? {}).length && !Object.keys(l.ratings ?? {}).length;
          if (empty) await remove('lessons', [l.id]); else await put('lessons', { ...l, cancelled: undefined });
          setPicked(null);
        }} />
    </Page>
  );
}

function EntryCard({ e, data, today, now, onClick }: { e: Entry; data: AppData; today: string; now: string; onClick: () => void }) {
  const cls = data.classes[e.classId];
  const past = e.date < today || (e.date === today && !!e.end && e.end <= now);
  const running = e.date === today && !!e.start && !!e.end && e.start <= now && now < e.end;
  const plan = e.lesson?.planId ? data.plans[e.lesson.planId] : undefined;
  const future = e.date > today || (e.date === today && !running && !past);
  const upcomingPlan = !e.lesson && future ? planFor(data, e.classId)?.plan : undefined;
  const line = plan?.title || e.lesson?.topic || (upcomingPlan ? `Plan: ${upcomingPlan.title}` : e.room);
  const att = e.lesson ? Object.values(e.lesson.attendance) : [];
  if (e.lesson?.cancelled) {
    return (
      <button onClick={onClick} className="block w-full rounded-xl bg-slate-50 p-2.5 text-left ring-1 ring-dashed ring-slate-300 dark:bg-slate-900/40 dark:ring-slate-700">
        <div className="flex items-center justify-between text-xs tabular-nums text-slate-400"><span className="line-through">{e.start ?? ''}{e.end ? `–${e.end}` : ''}</span><Ban size={14} /></div>
        <div className="text-lg font-bold leading-tight text-slate-400 line-through">{cls?.name}</div>
        <div className="text-sm font-medium text-slate-500">fällt aus</div>
      </button>
    );
  }
  return (
    <button onClick={onClick}
      className={cx('block w-full rounded-xl bg-white p-2.5 text-left shadow-sm ring-1 active:bg-slate-50 dark:bg-slate-900 dark:active:bg-slate-800',
        running ? 'ring-2 ring-brand' : 'ring-slate-200 dark:ring-slate-800',
        past && !e.lesson && 'opacity-60')}>
      <div className="flex items-center justify-between gap-2 text-xs tabular-nums text-slate-500">
        <span>{e.start ?? ''}{e.end ? `–${e.end}` : ''}</span>
        {running ? <span className="font-semibold text-brand">läuft</span>
          : e.lesson && e.date <= today ? <Check size={16} className="text-brand" aria-label="erfasst" /> : null}
      </div>
      <div className="text-lg font-bold leading-tight">{cls?.name}</div>
      {line && <div className={cx('line-clamp-2 text-sm', upcomingPlan ? 'text-slate-500' : 'text-slate-700 dark:text-slate-300')}>{line}</div>}
      {att.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {DEVIATIONS.map((k) => {
            const n = att.filter((v) => v === k).length;
            return n ? <span key={k} className={`rounded px-1 text-[11px] font-semibold ${STATUS[k].tile}`}>{n}{STATUS[k].short}</span> : null;
          })}
        </div>
      )}
      {past && !e.lesson && <div className="mt-0.5 text-xs text-slate-500">nicht erfasst</div>}
    </button>
  );
}

function EntrySheet({ entry, data, today, onClose, onStart, onCancel, onRestore }: {
  entry: Entry | null; data: AppData; today: string; onClose: () => void;
  onStart: (e: Entry) => void; onCancel: (e: Entry) => void; onRestore: (e: Entry) => void;
}) {
  const nav = useNavigate();
  if (!entry) return null;
  const cls = data.classes[entry.classId];
  const future = entry.date > today;
  const p = entry.lesson?.cancelled ? undefined : planFor(data, entry.classId);
  const range = p ? ueRanges(plansOf(p.topic.id, data.plans))[p.plan.id] : undefined;
  return (
    <Sheet open onClose={onClose} title={`${cls?.name ?? ''} · ${formatLong(entry.date)}`}>
      <p className="mb-3 text-slate-500">{[entry.start && `${entry.start}${entry.end ? `–${entry.end}` : ''}`, entry.room, cls?.subject].filter(Boolean).join(' · ')}</p>
      {p && (
        <div className="mb-4 rounded-xl border-l-4 border-brand bg-white p-3 text-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className="text-xs font-semibold uppercase text-brand-dark dark:text-green-400">Als Nächstes dran · {p.topic.name}{range ? ` · ${formatUE(range)}` : ''}</div>
          <div className="text-base font-semibold">{p.plan.title}</div>
          {p.plan.goal && <div className="text-slate-600 dark:text-slate-400">{p.plan.goal}</div>}
          {p.plan.material && <div className="text-slate-600 dark:text-slate-400">Material: {p.plan.material}</div>}
        </div>
      )}
      {entry.lesson?.cancelled ? (
        <>
          <p className="mb-3 font-semibold">Diese Stunde fällt aus.</p>
          <Button big className="mb-2 w-full" onClick={() => onRestore(entry)}><Undo2 /> Findet doch statt</Button>
        </>
      ) : future ? (
        <>
          <p className="mb-3 text-sm text-slate-500">Die Stunde liegt in der Zukunft. Du kannst sie schon vorbereiten (Thema, Spielestunde …) oder austragen.</p>
          <div className="mb-2 grid grid-cols-2 gap-2">
            <Button big onClick={() => onStart(entry)}><Pencil /> Vorbereiten</Button>
            <Button big variant="secondary" onClick={() => onCancel(entry)}><Ban /> Fällt aus</Button>
          </div>
        </>
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-500">Für diese Stunde ist noch nichts erfasst.</p>
          <div className="mb-2 grid grid-cols-2 gap-2">
            <Button big onClick={() => onStart(entry)}><ClipboardCheck /> Nachtragen</Button>
            <Button big variant="secondary" onClick={() => onCancel(entry)}><Ban /> Ist ausgefallen</Button>
          </div>
        </>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => { onClose(); nav(`/klassen/${entry.classId}`); }}><Users size={18} /> Klasse</Button>
        <Button variant="secondary" onClick={() => { onClose(); nav(p ? `/planung/${p.topic.id}/stunde/${p.plan.id}` : '/planung'); }}><BookOpen size={18} /> Planung</Button>
      </div>
    </Sheet>
  );
}

/** Stunde ohne Stundenplan starten (Vertretung, Zusatzstunde). */
function QuickStart() {
  const data = useData();
  const nav = useNavigate();
  const classes = Object.values(data.classes).filter((c) => !c.archived).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  if (!classes.length) return null;
  return (
    <Section title="Zusatzstunde / Vertretung heute">
      <div className="flex flex-wrap gap-2">
        {classes.map((c) => (
          <Button key={c.id} variant="secondary" onClick={async () => {
            const id = await ensureLesson(c.id, todayISO(), undefined, nowHHMM());
            nav(`/klassen/${c.id}/stunde/${id}`);
          }}><Play size={16} /> {c.name}</Button>
        ))}
      </div>
    </Section>
  );
}
