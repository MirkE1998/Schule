import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, CalendarDays, Plus } from 'lucide-react';
import { put, uid, useData } from '../../db/store';
import { Button, Card, Empty, IconButton, Page, Section } from '../../components/ui';
import { TopicForm } from './TopicForm';
import { UEBar } from './UEBar';
import { plansOf, topicProgress } from '../../lib/planning';
import type { Topic } from '../../db/types';

export default function PlanningPage() {
  const data = useData();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const topics = useMemo(() => Object.values(data.topics).sort((a, b) => b.createdAt - a.createdAt), [data.topics]);
  const lessons = useMemo(() => Object.values(data.lessons), [data.lessons]);
  const active = topics.filter((t) => !t.archived);
  const archived = topics.filter((t) => t.archived);

  const card = (t: Topic) => {
    const list = plansOf(t.id, data.plans);
    const { planned } = topicProgress(t, list, lessons);
    return (
      <Link key={t.id} to={`/planung/${t.id}`} className="block border-b border-slate-100 px-4 py-3 last:border-0 active:bg-slate-100 dark:border-slate-800 dark:active:bg-slate-800">
        <div className="flex items-baseline justify-between gap-2">
          <div className="truncate text-lg font-semibold">{t.name}</div>
          <div className="shrink-0 text-sm text-slate-500">{list.length} Stunden · {planned}/{t.totalUE} UE geplant</div>
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {t.classIds.map((cid) => data.classes[cid] && <span key={cid} className="rounded-md bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand-dark dark:bg-green-950 dark:text-green-400">{data.classes[cid].name}</span>)}
          {t.classIds.length === 0 && <span className="text-xs text-amber-600">keiner Klasse zugeordnet</span>}
        </div>
        <div className="mt-2 space-y-1">
          {t.classIds.filter((cid) => data.classes[cid]).map((cid) => {
            const p = topicProgress(t, list, lessons, cid);
            return <UEBar key={cid} label={data.classes[cid].name} total={t.totalUE} planned={p.planned} done={p.done} compact />;
          })}
        </div>
      </Link>
    );
  };

  return (
    <Page title="Planung" actions={
      <>
        <Link to="/stundenplan"><IconButton label="Stundenplan"><CalendarDays size={24} /></IconButton></Link>
        <IconButton label="Thema anlegen" onClick={() => setOpen(true)}><Plus size={28} /></IconButton>
      </>
    }>
      {active.length === 0 ? (
        <Empty icon={<BookOpen size={48} />} title="Noch keine Themen"
          text="Lege ein Unterrichtsthema mit begrenzten UE an, ordne es Klassen zu und bereite die einzelnen Stunden vor."
          action={<Button onClick={() => setOpen(true)}><Plus size={18} /> Thema anlegen</Button>} />
      ) : <Card>{active.map(card)}</Card>}
      {archived.length > 0 && (
        <Section>
          <Button variant="ghost" className="mt-4 w-full" onClick={() => setShowArchived(!showArchived)}>
            {showArchived ? 'Abgeschlossene ausblenden' : `Abgeschlossene Themen (${archived.length})`}
          </Button>
          {showArchived && <Card>{archived.map(card)}</Card>}
        </Section>
      )}
      <TopicForm open={open} onClose={() => setOpen(false)} title="Neues Thema"
        initial={{ name: '', totalUE: 12, classIds: [], description: '' }}
        onSave={async (v) => {
          const id = uid();
          await put('topics', { id, ...v, createdAt: Date.now() });
          setOpen(false);
          nav(`/planung/${id}`);
        }} />
    </Page>
  );
}
