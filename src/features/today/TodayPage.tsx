import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CalendarDays, ClipboardCheck, NotebookPen, Play } from 'lucide-react';
import { useData, useSettings } from '../../db/store';
import { ensureLesson } from '../../db/actions';
import { Button, Card, cx, Empty, IconButton, ListRow, Page, Section } from '../../components/ui';
import { formatLong, formatShort, fromISO, isoWeek, nowHHMM, todayISO, WEEKDAYS_LONG } from '../../lib/dates';
import { nextSlot, slotsForDate, weekTypeFor } from '../../lib/timetable';
import { DEVIATIONS, STATUS } from '../../lib/attendance';
import type { TimetableSlot } from '../../db/types';
import { activeTopicsFor, formatUE, nextPlan, plansOf, ueRanges } from '../../lib/planning';

export default function TodayPage() {
  const data = useData();
  const settings = useSettings();
  const nav = useNavigate();
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((n) => n + 1), 30_000); return () => clearInterval(t); }, []);

  const today = todayISO();
  const slots = useMemo(() => Object.values(data.slots).filter((s) => data.classes[s.classId] && !data.classes[s.classId].archived), [data.slots, data.classes]);
  const todays = slotsForDate(slots, today, settings);
  const upcoming = nextSlot(slots, settings);
  const wt = weekTypeFor(new Date(), settings);
  const now = nowHHMM();
  const lessons = Object.values(data.lessons);
  const lessonFor = (slot: TimetableSlot, date: string) => lessons.find((l) => l.classId === slot.classId && l.date === date && l.slotId === slot.id);
  const overdue = !settings.lastBackupAt || Date.now() - settings.lastBackupAt > 14 * 86_400_000;

  async function open(slot: TimetableSlot, date: string, hash = '') {
    const id = await ensureLesson(slot.classId, date, slot.id, slot.start);
    nav(`/klassen/${slot.classId}/stunde/${id}${hash}`);
  }

  const hero = upcoming && (() => {
    const { slot, date, state } = upcoming;
    const cls = data.classes[slot.classId];
    const lesson = lessonFor(slot, date);
    const prev = lessons.filter((l) => l.classId === slot.classId && l.date < date && (l.topic || l.homework)).sort((a, b) => b.date.localeCompare(a.date))[0];
    const label = state === 'now' ? 'Läuft jetzt' : state === 'next' ? 'Als Nächstes' : `${WEEKDAYS_LONG[(fromISO(date).getDay() || 7) - 1]}, ${formatShort(date).split(', ')[1] ?? ''}`;
    return (
      <Card className={cx('mb-6 p-5', state === 'now' && 'ring-2 ring-brand dark:ring-brand')}>
        <div className={cx('text-sm font-semibold uppercase tracking-wide', state === 'now' ? 'text-brand' : 'text-slate-500')}>{label}</div>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <div className="text-4xl font-bold">{cls?.name}</div>
          <div className="text-right text-lg tabular-nums text-slate-600 dark:text-slate-300">{slot.start}–{slot.end}</div>
        </div>
        <div className="text-slate-500">{[cls?.subject, slot.room].filter(Boolean).join(' · ')}</div>
        {(() => {
          // Planung: zugeordnete oder nächste vorbereitete Stunde
          const planned = lesson?.planId ? data.plans[lesson.planId] : undefined;
          let t = planned ? data.topics[planned.topicId] : undefined;
          let p = planned;
          if (!p) {
            for (const topic of activeTopicsFor(data.topics, slot.classId)) {
              const np = nextPlan(plansOf(topic.id, data.plans), lessons, slot.classId, lesson?.id);
              if (np) { t = topic; p = np; break; }
            }
          }
          if (!p || !t) return null;
          const r = ueRanges(plansOf(t.id, data.plans))[p.id];
          return (
            <div className="mt-3 rounded-xl border-l-4 border-brand bg-brand-light/60 p-3 text-sm dark:bg-green-950/40">
              <div className="text-xs font-semibold uppercase text-brand-dark dark:text-green-400">{planned ? 'Geplant' : 'Als Nächstes dran'} · {t.name} · {r ? formatUE(r) : ''}</div>
              <div className="text-base font-semibold">{p.title}</div>
              {p.goal && <div className="text-slate-600 dark:text-slate-400">{p.goal}</div>}
              {p.material && <div className="text-slate-600 dark:text-slate-400">Material: {p.material}</div>}
            </div>
          );
        })()}
        {prev && (
          <div className="mt-3 rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
            <div className="text-xs font-semibold uppercase text-slate-500">Letzte Stunde ({formatShort(prev.date)})</div>
            {prev.topic && <div>{prev.topic}</div>}
            {prev.homework && <div className="text-slate-600 dark:text-slate-400">Mitbringen: {prev.homework}</div>}
          </div>
        )}
        {lesson && Object.keys(lesson.attendance).length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {DEVIATIONS.map((k) => {
              const n = Object.values(lesson.attendance).filter((v) => v === k).length;
              return n ? <span key={k} className={`rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS[k].tile}`}>{n}× {STATUS[k].label}</span> : null;
            })}
          </div>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button big onClick={() => open(slot, date)}><ClipboardCheck /> Anwesenheit</Button>
          <Button big variant="secondary" onClick={() => open(slot, date, '#protokoll')}><NotebookPen /> Notizen</Button>
        </div>
      </Card>
    );
  })();

  return (
    <Page
      title="Heute"
      subtitle={`${formatLong(today)} · KW ${isoWeek(new Date())}${wt ? ` · ${wt}-Woche` : ''}`}
      actions={<Link to="/stundenplan"><IconButton label="Stundenplan"><CalendarDays size={24} /></IconButton></Link>}
    >
      {overdue && (
        <Link to="/einstellungen" className="mb-4 flex items-center gap-2 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
          <AlertTriangle size={18} className="shrink-0" /> {settings.lastBackupAt ? 'Letztes Backup ist über 2 Wochen alt.' : 'Noch kein Backup gemacht.'} Jetzt sichern →
        </Link>
      )}

      {hero}

      {slots.length === 0 ? (
        <Empty icon={<CalendarDays size={44} />} title="Noch kein Stundenplan" text="Trage deine Sportstunden ein, dann zeigt Pfiff hier immer die nächste Stunde."
          action={<Link to="/stundenplan"><Button>Stundenplan anlegen</Button></Link>} />
      ) : (
        <Section title="Stunden heute">
          <Card>
            {todays.length === 0 && <div className="px-4 py-3 text-slate-500">Heute keine Stunden 🎉</div>}
            {todays.map((s) => {
              const done = s.end <= now;
              const running = s.start <= now && now < s.end;
              const lesson = lessonFor(s, today);
              return (
                <ListRow key={s.id} onClick={() => open(s, today)}
                  left={<div className={cx('w-14 text-sm tabular-nums', running ? 'font-semibold text-brand' : 'text-slate-500')}>{s.start}<br />{s.end}</div>}
                  title={<span className={done ? 'text-slate-400' : ''}>{data.classes[s.classId]?.name}</span>}
                  subtitle={lesson?.topic || s.room}
                  right={lesson ? <ClipboardCheck size={18} className="text-brand" /> : undefined} />
              );
            })}
          </Card>
        </Section>
      )}

      <QuickStart />
    </Page>
  );
}

/** Stunde ohne Stundenplan starten (Vertretung, Zusatzstunde). */
function QuickStart() {
  const data = useData();
  const nav = useNavigate();
  const classes = Object.values(data.classes).filter((c) => !c.archived).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  if (!classes.length) return null;
  return (
    <Section title="Stunde ohne Plan starten">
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
