import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { put, remove, useData } from '../../db/store';
import { Button, Empty, Field, Input, Page, Segmented, TextArea } from '../../components/ui';
import { formatUE, plansOf, ueRanges } from '../../lib/planning';
import type { LessonPlan } from '../../db/types';

export default function PlanPage() {
  const { topicId, planId } = useParams();
  const data = useData();
  const nav = useNavigate();
  const t = topicId ? data.topics[topicId] : undefined;
  const p = planId ? data.plans[planId] : undefined;
  const list = useMemo(() => (t ? plansOf(t.id, data.plans) : []), [t, data.plans]);
  if (!t || !p) return <Page title="Stunde" back={`/planung/${topicId ?? ''}`}><Empty title="Nicht gefunden" /></Page>;
  const range = ueRanges(list)[p.id];
  const update = (patch: Partial<LessonPlan>) => put('plans', { ...p, ...patch });

  return (
    <Page title={p.title || 'Stunde'} subtitle={`${t.name} · ${formatUE(range)} von ${t.totalUE}`} back={`/planung/${t.id}`}>
      <Fields key={p.id} p={p} update={update} />
      <Button variant="ghost" className="w-full !text-red-600" onClick={async () => {
        if (!confirm('Diese vorbereitete Stunde löschen?')) return;
        await remove('plans', [p.id]);
        nav(`/planung/${t.id}`, { replace: true });
      }}><Trash2 size={18} /> Stunde löschen</Button>
    </Page>
  );
}

function Fields({ p, update }: { p: LessonPlan; update: (x: Partial<LessonPlan>) => void }) {
  const [title, setTitle] = useState(p.title);
  const [goal, setGoal] = useState(p.goal ?? '');
  const [content, setContent] = useState(p.content ?? '');
  const [material, setMaterial] = useState(p.material ?? '');
  return (
    <>
      <Field label="Titel"><Input value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => title.trim() && title !== p.title && update({ title: title.trim() })} /></Field>
      <Field label="Umfang">
        <Segmented<1 | 2> value={p.ue} onChange={(ue) => update({ ue })} options={[{ value: 1, label: 'Einzelstunde (1 UE)' }, { value: 2, label: 'Doppelstunde (2 UE)' }]} />
      </Field>
      <Field label="Ziel / Schwerpunkt">
        <Input value={goal} placeholder="z. B. Korbleger rechts sicher ausführen" onChange={(e) => setGoal(e.target.value)} onBlur={() => goal !== (p.goal ?? '') && update({ goal })} />
      </Field>
      <Field label="Ablauf">
        <TextArea rows={10} value={content} placeholder={'Aufwärmen: …\nHauptteil: …\nSpiel: …\nAbschluss: …'}
          onChange={(e) => setContent(e.target.value)} onBlur={() => content !== (p.content ?? '') && update({ content })} />
      </Field>
      <Field label="Material / Aufbau">
        <TextArea rows={3} value={material} placeholder="z. B. 15 Basketbälle, 6 Hütchen, Körbe runterkurbeln"
          onChange={(e) => setMaterial(e.target.value)} onBlur={() => material !== (p.material ?? '') && update({ material })} />
      </Field>
    </>
  );
}
