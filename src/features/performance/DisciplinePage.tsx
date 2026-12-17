import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { getState, put, remove, uid, useData } from '../../db/store';
import { Button, Card, Empty, Field, Input, Page, Section, Segmented, Select, Sheet } from '../../components/ui';
import { gradeLabel } from '../../lib/grades';
import { DEFAULT_POINT_SCALE, formatPoints, formatValue, genderLabel, isCriteria, parseValue, tendencySteps, UNITS, unitShort } from '../../lib/performance';
import { recomputeDiscipline } from '../../db/actions';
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
        {!isCriteria(d) && <div className="grid grid-cols-2 gap-3">
          <Field label="Einheit">
            <Select value={d.unit} onChange={(e) => update({ unit: e.target.value as Unit })}>
              {UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </Select>
          </Field>
          <Field label="Besser ist">
            <Segmented value={d.better} onChange={(better) => update({ better }).then(() => recomputeDiscipline(d.id))} options={[{ value: 'lower', label: 'weniger' }, { value: 'higher', label: 'mehr' }]} />
          </Field>
        </div>}
      </Section>

      {isCriteria(d) ? <CriteriaEditor d={d} /> : <Section title="Notentabellen" action={<Button variant="ghost" className="!min-h-8 !px-2" onClick={() => setAddOpen(true)}><Plus size={18} /> Tabelle</Button>}>
        <p className="mb-3 px-1 text-sm text-slate-500">
          Grenzwert je Note: {d.better === 'lower' ? 'höchstens' : 'mindestens'} dieser Wert für die Note. Schlechter als Note 5 = 6.
          Gilt je Klassenstufe und Geschlecht („Alle“ als Rückfall).
        </p>
        {tables.length === 0 && <Empty title="Noch keine Tabelle" text="Ohne Tabelle werden Messwerte gespeichert, aber nicht benotet." />}
        {tables.map((t) => <TableEditor key={t.id} d={d} t={t} />)}
      </Section>}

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
                put('gradeTables', { ...t, thresholds: th }).then(() => recomputeDiscipline(d.id));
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

/** Kriterien-Disziplin: Kriterien verwalten und Punkteschnitt → Note festlegen. */
function CriteriaEditor({ d }: { d: Discipline }) {
  const [name, setName] = useState('');
  const criteria = d.criteria ?? [];
  const scale = d.pointScale ?? DEFAULT_POINT_SCALE;
  const save = async (p: Partial<Discipline>) => { await put('disciplines', { ...d, ...p }); await recomputeDiscipline(d.id); };
  const add = () => {
    if (!name.trim()) return;
    save({ criteria: [...criteria, { id: uid(), name: name.trim() }] });
    setName('');
  };
  return (
    <>
      <Section title="Kriterien">
        <p className="mb-3 px-1 text-sm text-slate-500">Pro Kriterium vergibst du 1–10 Punkte. Der Schnitt aller Kriterien ergibt die Note.</p>
        <div className="mb-2 space-y-2">
          {criteria.map((c, i) => (
            <div key={c.id} className="flex items-center gap-2">
              <span className="w-6 text-center text-sm text-slate-500">{i + 1}.</span>
              <Input className="flex-1" defaultValue={c.name}
                onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== c.name && put('disciplines', { ...d, criteria: criteria.map((x) => (x.id === c.id ? { ...x, name: e.target.value.trim() } : x)) })} />
              <button className="flex h-12 w-10 items-center justify-center text-red-600" aria-label="Kriterium löschen" onClick={() => {
                if (confirm(`Kriterium „${c.name}“ löschen? Bereits vergebene Punkte dafür entfallen, Schnitt und Noten werden neu berechnet.`)) {
                  save({ criteria: criteria.filter((x) => x.id !== c.id) });
                }
              }}><Trash2 size={20} /></button>
            </div>
          ))}
          {criteria.length === 0 && <p className="px-1 text-sm text-amber-600">Noch keine Kriterien – lege mindestens eins an.</p>}
        </div>
        <div className="flex gap-2">
          <Input placeholder="z. B. Technik, Fairness, Taktik, Körperspannung" value={name} onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()} />
          <Button disabled={!name.trim()} onClick={add}><Plus size={18} /></Button>
        </div>
      </Section>

      <Section title="Punkteschnitt → Note">
        <p className="mb-3 px-1 text-sm text-slate-500">Mindest-Schnitt für die Note. Darunter = 6. Gilt für alle Klassen.</p>
        <Card className="p-3">
          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <label key={i} className="text-center">
                <span className="text-xs font-semibold text-slate-500">Note {i + 1}</span>
                <Input className="!px-1 text-center" inputMode="decimal" defaultValue={String(scale[i] ?? '').replace('.', ',')}
                  onBlur={(e) => {
                    const v = Number(e.target.value.replace(',', '.'));
                    const next = [...scale];
                    next[i] = Number.isFinite(v) && e.target.value.trim() ? v : NaN;
                    save({ pointScale: next });
                  }} />
              </label>
            ))}
          </div>
          <div className="mt-1 text-right text-xs text-slate-400">≥ Punkteschnitt (1–10)</div>
          <div className="mt-3 border-t border-slate-200 pt-2 text-xs text-slate-500 dark:border-slate-800">
            <div className="mb-1 font-semibold">Mit Tendenz (je Note oberes Drittel = +, unteres = −):</div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
              {tendencySteps(scale).map((t) => <span key={t.grade}><b className="text-slate-700 dark:text-slate-300">{gradeLabel(t.grade)}</b> ab {formatPoints(t.from)}</span>)}
              <span><b className="text-slate-700 dark:text-slate-300">6</b> darunter</span>
            </div>
          </div>
        </Card>
      </Section>
    </>
  );
}
