import { useMemo, useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { put, remove, uid, useData, useSettings } from '../../db/store';
import { Button, Card, Empty, Field, IconButton, Input, ListRow, Page, Section, Segmented, Select, Sheet } from '../../components/ui';
import { WEEKDAYS, WEEKDAYS_LONG } from '../../lib/dates';
import type { TimetableSlot, WeekType } from '../../db/types';

export default function TimetablePage() {
  const data = useData();
  const settings = useSettings();
  const [edit, setEdit] = useState<Partial<TimetableSlot> | null>(null);
  const slots = useMemo(() => Object.values(data.slots).sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start)), [data.slots]);
  const days = [1, 2, 3, 4, 5, 6].filter((d) => d <= 5 || slots.some((s) => s.weekday === d));
  const classes = Object.values(data.classes).filter((c) => !c.archived);

  return (
    <Page title="Stundenplan" back={true} actions={<IconButton label="Stunde hinzufügen" onClick={() => setEdit({})}><Plus size={28} /></IconButton>}>
      {settings.abWeeks === 'off' && <p className="mb-4 px-1 text-sm text-slate-500">A/B-Wochen sind aus (in den Einstellungen aktivierbar).</p>}
      {slots.length === 0 && <Empty icon={<CalendarDays size={44} />} title="Noch keine Stunden im Plan" action={<Button onClick={() => setEdit({})}>Stunde hinzufügen</Button>} />}
      {slots.length > 0 && days.map((d) => {
        const list = slots.filter((s) => s.weekday === d);
        return (
          <Section key={d} title={WEEKDAYS_LONG[d - 1]} action={<Button variant="ghost" className="!min-h-8 !px-2" onClick={() => setEdit({ weekday: d as TimetableSlot['weekday'] })}><Plus size={16} /></Button>}>
            <Card>
              {list.length === 0 && <div className="px-4 py-3 text-sm text-slate-400">frei</div>}
              {list.map((s) => (
                <ListRow key={s.id} onClick={() => setEdit(s)}
                  left={<div className="w-14 text-sm tabular-nums text-slate-500">{s.start}<br />{s.end}</div>}
                  title={data.classes[s.classId]?.name ?? '?'}
                  subtitle={[s.room, s.weekType !== 'all' && `${s.weekType}-Woche`].filter(Boolean).join(' · ')} />
              ))}
            </Card>
          </Section>
        );
      })}
      <SlotSheet slot={edit} onClose={() => setEdit(null)} classes={classes} ab={settings.abWeeks !== 'off'} />
    </Page>
  );
}

function SlotSheet({ slot, onClose, classes, ab }: {
  slot: Partial<TimetableSlot> | null; onClose: () => void; classes: { id: string; name: string }[]; ab: boolean;
}) {
  const [v, setV] = useState<Partial<TimetableSlot>>({});
  const [lastKey, setLastKey] = useState<unknown>(null);
  if (slot !== lastKey) {
    setLastKey(slot);
    if (slot) setV({ weekday: 1, start: '08:00', end: '09:30', weekType: 'all', classId: classes[0]?.id, ...slot });
  }
  const valid = v.classId && v.start && v.end && v.weekday;
  return (
    <Sheet open={!!slot} onClose={onClose} title={slot?.id ? 'Stunde bearbeiten' : 'Stunde hinzufügen'}>
      {classes.length === 0 ? <p>Lege zuerst eine Klasse an.</p> : (
        <>
          <Field label="Klasse">
            <Select value={v.classId} onChange={(e) => setV({ ...v, classId: e.target.value })}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Tag">
            <Segmented value={v.weekday ?? 1} onChange={(d) => setV({ ...v, weekday: d as TimetableSlot['weekday'] })}
              options={WEEKDAYS.slice(0, 5).map((l, i) => ({ value: i + 1, label: l }))} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Beginn"><Input type="time" value={v.start} onChange={(e) => setV({ ...v, start: e.target.value })} /></Field>
            <Field label="Ende"><Input type="time" value={v.end} onChange={(e) => setV({ ...v, end: e.target.value })} /></Field>
          </div>
          <Field label="Ort / Halle"><Input value={v.room ?? ''} placeholder="z. B. Halle 2" onChange={(e) => setV({ ...v, room: e.target.value })} /></Field>
          {ab && (
            <Field label="Woche">
              <Segmented<WeekType> value={v.weekType ?? 'all'} onChange={(weekType) => setV({ ...v, weekType })}
                options={[{ value: 'all', label: 'Jede' }, { value: 'A', label: 'A-Woche' }, { value: 'B', label: 'B-Woche' }]} />
            </Field>
          )}
          <div className={slot?.id ? 'grid grid-cols-2 gap-2' : ''}>
            {slot?.id && <Button variant="secondary" className="!text-red-600" onClick={async () => { await remove('slots', [slot.id!]); onClose(); }}>Löschen</Button>}
            <Button big className="w-full" disabled={!valid} onClick={async () => {
              await put('slots', { id: v.id ?? uid(), classId: v.classId!, weekday: v.weekday!, start: v.start!, end: v.end!, weekType: v.weekType ?? 'all', room: v.room?.trim() || undefined });
              onClose();
            }}>Speichern</Button>
          </div>
        </>
      )}
    </Sheet>
  );
}
