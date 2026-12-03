import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, CheckCircle2, Pencil, Plus } from 'lucide-react';
import { put, putMany, remove, uid, useData } from '../../db/store';
import { Button, Card, cx, Empty, IconButton, Page, Section } from '../../components/ui';
import { TopicForm } from './TopicForm';
import { UEBar } from './UEBar';
import { formatUE, heldBy, plansOf, topicProgress, ueRanges } from '../../lib/planning';
import { formatShort } from '../../lib/dates';

export default function TopicPage() {
  const { topicId } = useParams();
  const data = useData();
  const nav = useNavigate();
  const [edit, setEdit] = useState(false);
  const t = topicId ? data.topics[topicId] : undefined;
  const list = useMemo(() => (t ? plansOf(t.id, data.plans) : []), [t, data.plans]);
  const lessons = useMemo(() => Object.values(data.lessons), [data.lessons]);
  if (!t) return <Page title="Thema" back="/planung"><Empty title="Thema nicht gefunden" /></Page>;

  const ranges = ueRanges(list);
  const { planned, free } = topicProgress(t, list, lessons);
  const classIds = t.classIds.filter((cid) => data.classes[cid]);
  const held = Object.fromEntries(classIds.map((cid) => [cid, heldBy(lessons, cid)]));

  async function addPlan(ue: 1 | 2) {
    const id = uid();
    await put('plans', { id, topicId: t!.id, order: (list[list.length - 1]?.order ?? 0) + 1, title: `Stunde ${list.length + 1}`, ue });
    nav(`/planung/${t!.id}/stunde/${id}`);
  }
  async function move(i: number, dir: -1 | 1) {
    const a = list[i];
    const b = list[i + dir];
    if (!a || !b) return;
    await putMany('plans', [{ ...a, order: b.order }, { ...b, order: a.order }]);
  }

  return (
    <Page title={t.name} subtitle={`${planned} von ${t.totalUE} UE geplant${t.archived ? ' · abgeschlossen' : ''}`} back="/planung"
      actions={<IconButton label="Thema bearbeiten" onClick={() => setEdit(true)}><Pencil size={22} /></IconButton>}>
      {t.description && <p className="mb-4 whitespace-pre-wrap text-slate-600 dark:text-slate-400">{t.description}</p>}

      <Card className="mb-5 space-y-2 p-4">
        <UEBar total={t.totalUE} planned={planned} done={0} value={planned} label="Plan" />
        {classIds.map((cid) => {
          const p = topicProgress(t, list, lessons, cid);
          return <UEBar key={cid} label={data.classes[cid].name} total={t.totalUE} planned={p.planned} done={p.done} />;
        })}
        <p className={cx('pt-1 text-sm', free < 0 ? 'text-amber-600' : 'text-slate-500')}>
          {free > 0 ? `Noch ${free} UE frei zum Planen.` : free === 0 ? 'Alle UE sind verplant.' : `${-free} UE zu viel geplant!`}
          {classIds.length === 0 && ' · Ordne das Thema einer Klasse zu (Stift oben rechts).'}
        </p>
      </Card>

      <Section title="Stunden">
        {list.length === 0 && <Empty title="Noch keine Stunden vorbereitet" text="Lege die Stunden dieses Themas an – als Einzel- (1 UE) oder Doppelstunde (2 UE)." />}
        {list.length > 0 && (
          <Card>
            {list.map((p, i) => (
              <div key={p.id} className="flex items-center border-b border-slate-100 last:border-0 dark:border-slate-800">
                <Link to={`/planung/${t.id}/stunde/${p.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-2 active:bg-slate-100 dark:active:bg-slate-800">
                  <div className="w-16 shrink-0 text-xs font-semibold text-slate-500">
                    {formatUE(ranges[p.id])}
                    <div className={cx('mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px]', p.ue === 2 ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300' : 'bg-slate-100 dark:bg-slate-800')}>{p.ue === 2 ? 'Doppel' : 'Einzel'}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{p.title}</div>
                    {p.goal && <div className="truncate text-sm text-slate-500">{p.goal}</div>}
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {classIds.filter((cid) => held[cid][p.id]).map((cid) => (
                        <span key={cid} className="inline-flex items-center gap-1 rounded bg-brand-light px-1.5 py-0.5 text-[11px] font-semibold text-brand-dark dark:bg-green-950 dark:text-green-400">
                          <CheckCircle2 size={12} /> {data.classes[cid].name} · {formatShort(held[cid][p.id].date)}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
                <div className="flex flex-col pr-1">
                  <button className="flex h-8 w-10 items-center justify-center text-slate-400 disabled:opacity-20" disabled={i === 0} aria-label="nach oben" onClick={() => move(i, -1)}><ArrowUp size={18} /></button>
                  <button className="flex h-8 w-10 items-center justify-center text-slate-400 disabled:opacity-20" disabled={i === list.length - 1} aria-label="nach unten" onClick={() => move(i, 1)}><ArrowDown size={18} /></button>
                </div>
              </div>
            ))}
          </Card>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => addPlan(1)}><Plus size={18} /> Einzelstunde</Button>
          <Button variant="secondary" onClick={() => addPlan(2)}><Plus size={18} /> Doppelstunde</Button>
        </div>
      </Section>

      <TopicForm open={edit} onClose={() => setEdit(false)} title="Thema bearbeiten"
        initial={{ name: t.name, totalUE: t.totalUE, classIds: t.classIds, description: t.description }}
        onSave={async (v) => { await put('topics', { ...t, ...v }); setEdit(false); }}
        extra={
          <div className="mt-6 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button variant="secondary" onClick={async () => { await put('topics', { ...t, archived: !t.archived }); setEdit(false); }}>
              {t.archived ? 'Wieder aktivieren' : 'Abschließen'}
            </Button>
            <Button variant="danger" onClick={async () => {
              if (!confirm(`Thema „${t.name}“ mit ${list.length} vorbereiteten Stunden löschen? Gehaltene Stunden und ihre Protokolle bleiben erhalten.`)) return;
              await remove('plans', list.map((p) => p.id));
              await remove('topics', [t.id]);
              nav('/planung', { replace: true });
            }}>Löschen</Button>
          </div>
        } />
    </Page>
  );
}
