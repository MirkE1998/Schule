import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Ruler } from 'lucide-react';
import { put, uid, useData } from '../../db/store';
import { Button, Card, Empty, Field, IconButton, Input, ListRow, Page, Segmented, Select, Sheet } from '../../components/ui';
import { DEFAULT_POINT_SCALE, isCriteria, UNITS } from '../../lib/performance';
import type { Unit } from '../../db/types';

export default function DisciplinesPage() {
  const data = useData();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<Unit>('s');
  const [kind, setKind] = useState<'measured' | 'criteria'>('measured');
  const list = useMemo(() => Object.values(data.disciplines).sort((a, b) => a.name.localeCompare(b.name, 'de')), [data.disciplines]);
  const tableCount = (id: string) => Object.values(data.gradeTables).filter((t) => t.disciplineId === id).length;

  return (
    <Page title="Disziplinen" back={true} actions={<IconButton label="Disziplin anlegen" onClick={() => setOpen(true)}><Plus size={28} /></IconButton>}>
      {list.length === 0 ? (
        <Empty icon={<Ruler size={44} />} title="Noch keine Disziplinen" action={<Button onClick={() => setOpen(true)}>Disziplin anlegen</Button>} />
      ) : (
        <Card>
          {list.map((d) => (
            <ListRow key={d.id} to={`/disziplinen/${d.id}`} title={d.name}
              subtitle={isCriteria(d)
                ? `Kriterien: ${d.criteria?.map((c) => c.name).join(', ') || 'noch keine'}`
                : `${UNITS.find((u) => u.value === d.unit)?.label} · ${d.better === 'lower' ? 'weniger ist besser' : 'mehr ist besser'} · ${tableCount(d.id)} Notentabellen`} />
          ))}
        </Card>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Neue Disziplin">
        <Field label="Name"><Input autoFocus placeholder={kind === 'criteria' ? 'z. B. Ringen & Kämpfen' : 'z. B. 800-m-Lauf'} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Art der Bewertung">
          <Segmented value={kind} onChange={setKind} options={[{ value: 'measured', label: 'Messwert' }, { value: 'criteria', label: 'Eigene Kriterien (1–10 P.)' }]} />
        </Field>
        {kind === 'measured' ? (
          <Field label="Einheit">
            <Select value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
              {UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </Select>
          </Field>
        ) : (
          <p className="mb-4 text-sm text-slate-500">Für Disziplinen ohne Messwert, z. B. Ringen & Kämpfen, Turnen, Tanz. Kriterien legst du im nächsten Schritt an. Pro Kriterium vergibst du 1–10 Punkte, der Schnitt ergibt die Note.</p>
        )}
        <Button big className="w-full" disabled={!name.trim()} onClick={async () => {
          const id = uid();
          await put('disciplines', kind === 'criteria'
            ? { id, name: name.trim(), unit: 'pts', better: 'higher', kind: 'criteria', criteria: [], pointScale: [...DEFAULT_POINT_SCALE] }
            : { id, name: name.trim(), unit, better: UNITS.find((u) => u.value === unit)!.better });
          setOpen(false); setName('');
          nav(`/disziplinen/${id}`);
        }}>Anlegen</Button>
      </Sheet>
    </Page>
  );
}
