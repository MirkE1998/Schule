import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { put, useData } from '../../db/store';
import { Button, Card, cx, Segmented, Sheet } from '../../components/ui';
import { activeTopicsFor, formatUE, heldBy, nextPlan, plansOf, ueRanges } from '../../lib/planning';
import { formatShort } from '../../lib/dates';
import type { Lesson, LessonPlan, Topic } from '../../db/types';

/** Planungs-Karte oben in der Stunde: Was ist heute dran? */
export default function LessonPlanCard({ lesson }: { lesson: Lesson }) {
  const data = useData();
  const [choose, setChoose] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const lessons = useMemo(() => Object.values(data.lessons), [data.lessons]);
  const topics = activeTopicsFor(data.topics, lesson.classId);
  const plan = lesson.planId ? data.plans[lesson.planId] : undefined;
  const topic = plan ? data.topics[plan.topicId] : undefined;

  const select = (t: Topic, p: LessonPlan) => {
    put('lessons', { ...lesson, planId: p.id, topic: lesson.topic || `${t.name}: ${p.title}` });
    setChoose(false);
  };

  // Vorschlag: nächste noch nicht gehaltene Stunde des (ersten) aktiven Themas
  const suggestion = (() => {
    for (const t of topics) {
      const p = nextPlan(plansOf(t.id, data.plans), lessons, lesson.classId, lesson.id);
      if (p) return { t, p };
    }
    return undefined;
  })();

  if (!plan || !topic) {
    if (topics.length === 0) {
      return (
        <Link to="/planung" className="mb-3 flex items-center gap-2 px-1 text-sm text-slate-500">
          <BookOpen size={16} /> Kein Thema für diese Klasse geplant · <span className="text-brand">Planung öffnen</span>
        </Link>
      );
    }
    return (
      <Card className="mb-4 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500"><BookOpen size={16} /> Was ist heute dran?</div>
        {suggestion ? (
          <>
            <div className="mt-2 text-sm text-slate-500">{suggestion.t.name} · {formatUE(ueRanges(plansOf(suggestion.t.id, data.plans))[suggestion.p.id])}{suggestion.p.ue === 2 ? ' · Doppelstunde' : ''}</div>
            <div className="text-xl font-semibold">{suggestion.p.title}</div>
            {suggestion.p.goal && <div className="text-slate-600 dark:text-slate-400">{suggestion.p.goal}</div>}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button onClick={() => select(suggestion.t, suggestion.p)}>Übernehmen</Button>
              <Button variant="secondary" onClick={() => setChoose(true)}>Andere wählen</Button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-slate-500">Alle vorbereiteten Stunden sind schon gehalten.</p>
            <Button variant="secondary" className="mt-3 w-full" onClick={() => setChoose(true)}>Stunde wählen</Button>
          </>
        )}
        <PlanChooser open={choose} onClose={() => setChoose(false)} topics={topics} classId={lesson.classId} lessonId={lesson.id} onSelect={select} />
      </Card>
    );
  }

  const range = ueRanges(plansOf(topic.id, data.plans))[plan.id];
  const long = (plan.content?.length ?? 0) > 280;
  return (
    <Card className="mb-4 overflow-hidden">
      <div className="border-l-4 border-brand p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm text-slate-500">
              <Link to={`/planung/${topic.id}`} className="font-semibold text-brand">{topic.name}</Link> · {range ? formatUE(range) : ''} von {topic.totalUE}{plan.ue === 2 ? ' · Doppelstunde' : ''}
            </div>
            <div className="text-2xl font-bold">{plan.title}</div>
            {plan.goal && <div className="mt-0.5 text-slate-600 dark:text-slate-400">🎯 {plan.goal}</div>}
          </div>
          <Button variant="ghost" className="shrink-0 !px-2 text-sm" onClick={() => setChoose(true)}>Ändern</Button>
        </div>
        {plan.content && (
          <div className="mt-3">
            <div className={cx('whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-[15px] leading-relaxed dark:bg-slate-950', long && !expanded && 'line-clamp-6')}>{plan.content}</div>
            {long && (
              <button className="mt-1 flex items-center gap-1 text-sm text-brand" onClick={() => setExpanded(!expanded)}>
                {expanded ? <><ChevronUp size={16} /> weniger</> : <><ChevronDown size={16} /> ganzen Ablauf zeigen</>}
              </button>
            )}
          </div>
        )}
        {plan.material && <div className="mt-2 text-sm"><b>Material:</b> {plan.material}</div>}
        <Link to={`/planung/${topic.id}/stunde/${plan.id}`} className="mt-2 inline-block text-sm text-brand">Vorbereitung bearbeiten →</Link>
      </div>
      <PlanChooser open={choose} onClose={() => setChoose(false)} topics={topics.length ? topics : [topic]} classId={lesson.classId} lessonId={lesson.id}
        currentPlanId={plan.id} onSelect={select}
        onClear={() => { put('lessons', { ...lesson, planId: undefined }); setChoose(false); }} />
    </Card>
  );
}

function PlanChooser({ open, onClose, topics, classId, lessonId, currentPlanId, onSelect, onClear }: {
  open: boolean; onClose: () => void; topics: Topic[]; classId: string; lessonId: string; currentPlanId?: string;
  onSelect: (t: Topic, p: LessonPlan) => void; onClear?: () => void;
}) {
  const data = useData();
  const [topicId, setTopicId] = useState(() => (currentPlanId && data.plans[currentPlanId]?.topicId) || topics[0]?.id);
  const t = topics.find((x) => x.id === topicId) ?? topics[0];
  if (!open || !t) return null;
  const list = plansOf(t.id, data.plans);
  const ranges = ueRanges(list);
  const held = heldBy(Object.values(data.lessons).filter((l) => l.id !== lessonId), classId);
  return (
    <Sheet open onClose={onClose} title="Stunde aus Planung wählen">
      {topics.length > 1 && <Segmented className="mb-3" value={t.id} onChange={setTopicId} options={topics.map((x) => ({ value: x.id, label: x.name }))} />}
      {list.length === 0 && <p className="mb-3 text-slate-500">In „{t.name}“ sind noch keine Stunden vorbereitet.</p>}
      <div className="space-y-2">
        {list.map((p) => (
          <button key={p.id} onClick={() => onSelect(t, p)}
            className={cx('flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1',
              p.id === currentPlanId ? 'bg-brand-light ring-brand dark:bg-green-950' : 'bg-white ring-slate-200 active:bg-slate-100 dark:bg-slate-900 dark:ring-slate-800')}>
            <div className="w-14 shrink-0 text-xs font-semibold text-slate-500">{formatUE(ranges[p.id])}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{p.title}</div>
              {p.goal && <div className="truncate text-sm text-slate-500">{p.goal}</div>}
            </div>
            {held[p.id] && <span className="flex shrink-0 items-center gap-1 text-xs text-brand"><CheckCircle2 size={14} /> {formatShort(held[p.id].date)}</span>}
          </button>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <Link to={`/planung/${t.id}`} className="flex-1"><Button variant="secondary" className="w-full">Thema öffnen</Button></Link>
        {onClear && <Button variant="ghost" className="flex-1 !text-red-600" onClick={onClear}>Keine Planung</Button>}
      </div>
    </Sheet>
  );
}
