import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { getState, put, remove, uid, useData } from '../../db/store';
import { Button, Card, Empty, Field, Input, Page, Section, Segmented, Select, Sheet } from '../../components/ui';
import { formatValue, genderLabel, parseValue, UNITS, unitShort } from '../../lib/performance';
import type { Discipline, Gender, GradeTable, Unit } from '../../db/types';

export default function DisciplinePage() {
  const { disciplineId } = useParams();
  const data = useData();
  const nav = useNavigate();
  const d = disciplineId ? data.disciplines[disciplineId] : undefined;
  const tables = useMemo(
    () => Object.values(data.gradeTables).filter((t) => t.disciplineId === disciplineId)
      .sort((a, b) => a.gradeLevel - b.gradeLevel || a.gender.localeCompare(b.gender)),
    [data.gradeTables, disciplineId],
  );
  const [addOpen, setAddOpen] = useState(false);
  if (!d) return <Page title="Disziplin" back="/disziplinen"><Empty title="Nicht gefunden" /></Page>;
  const update = (p: Partial<Discipline>) => put('disciplines', { ...d, ...p });

  return (
    <Page title={d.name} back="/disziplinen">
      <Section title="Einstellungen">
        <Field label="Name"><Input defaultValue={d.name} onBlur={(e) => e.target.value.trim() && update({ name: e.target.value.trim() })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Einheit">
            <Select value={d.unit} onChange={(e) => update({ unit: e.target.value as Unit })}>
              {UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </Select>
          </Field>
          <Field label="Besser ist">
            <Segmented value={d.better} onChange={(better) => update({ better })} options={[{ value: 'lower', label: 'weniger' }, { value: 'higher', label: 'mehr' }]} />
          </Field>
        </div>
      </Section>

      <Section title="Notentabellen" action={<Button variant="ghost" className="!min-h-8 !px-2" onClick={() => setAddOpen(true)}><Plus size={18} /> Tabelle</Button>}>
        <p className="mb-3 px-1 text-sm text-slate-500">
          Grenzwert je Note: {d.better === 'lower' ? 'höchstens' : 'mindestens'} dieser Wert für die Note. Schlechter als Note 5 = 6.
          Gilt je Klassenstufe und Geschlecht („Alle“ als Rückfall).
        </p>
        {tables.length === 0 && <Empty title="Noch keine Tabelle" text="Ohne Tabelle werden Messwerte gespeichert, aber nicht benotet." />}
        {tables.map((t) => <TableEditor key={t.id} d={d} t={t} />)}
      </Section>

      <Button variant="ghost" className="w-full !text-red-600" onClick={async () => {
        const st = getState().data;
        const ms = Object.values(st.measurements).filter((m) => m.disciplineId === d.id);
        if (!confirm(`„${d.name}“ mit ${tables.length} Tabellen und ${ms.length} Messwerten löschen?`)) return;
        const msIds = new Set(ms.map((m) => m.id));
        await remove('grades', Object.values(st.grades).filter((g) => g.measurementId && msIds.has(g.measurementId)).map((g) => g.id));
        await remove('measurements', [...msIds]);
        await remove('gradeTables', tables.map((t) => t.id));
        await remove('disciplines', [d.id]);
        nav('/disziplinen', { replace: true });
      }}><Trash2 size={18} /> Disziplin löschen</Button>

      <AddTableSheet open={addOpen} onClose={() => setAddOpen(false)} d={d} existing={tables} />
    </Page>
  );
}

function TableEditor({ d, t }: { d: Discipline; t: GradeTable }) {
  return (
    <Card className="mb-3 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="font-semibold">Klasse {t.gradeLevel} · {genderLabel(t.gender)}</div>
        <button className="flex h-10 w-10 items-center justify-center text-red-600" aria-label="Tabelle löschen"
          onClick={() => confirm('Tabelle löschen?') && remove('gradeTables', [t.id])}><Trash2 size={18} /></button>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <label key={i} className="text-center">
            <span className="text-xs font-semibold text-slate-500">Note {i + 1}</span>
            <Input
              className="!px-1 text-center"
              inputMode="decimal"
              defaultValue={formatValue(d.unit, t.thresholds[i])}
              onBlur={(e) => {
                const v = parseValue(d.unit, e.target.value);
                const th = [...t.thresholds];
                th[i] = v ?? NaN;
                put('gradeTables', { ...t, thresholds: th });
              }}
            />
          </label>
        ))}
      </div>
      <div className="mt-1 text-right text-xs text-slate-400">{d.better === 'lower' ? '≤' : '≥'} Wert in {unitShort[d.unit]}</div>
    </Card>
  );
}

function AddTableSheet({ open, onClose, d, existing }: { open: boolean; onClose: () => void; d: Discipline; existing: GradeTable[] }) {
  const [level, setLevel] = useState(7);
  const [gender, setGender] = useState<Gender | 'all'>('all');
  const dup = existing.some((t) => t.gradeLevel === level && t.gender === gender);
  return (
    <Sheet open={open} onClose={onClose} title="Neue Notentabelle">
      <Field label="Klassenstufe"><Input type="number" inputMode="numeric" value={level} onChange={(e) => setLevel(Number(e.target.value))} /></Field>
      <Field label="Geschlecht">
        <Segmented value={gender} onChange={setGender} options={[{ value: 'all', label: 'Alle' }, { value: 'w', label: 'Mädchen' }, { value: 'm', label: 'Jungen' }, { value: 'd', label: 'Divers' }]} />
      </Field>
      {dup && <p className="mb-3 text-sm text-amber-600">Diese Tabelle gibt es schon.</p>}
      <Button big className="w-full" disabled={dup || !level} onClick={async () => {
        await put('gradeTables', { id: uid(), disciplineId: d.id, gradeLevel: level, gender, thresholds: [] });
        onClose();
      }}>Anlegen</Button>
    </Sheet>
  );
}
