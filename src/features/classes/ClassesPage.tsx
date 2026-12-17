import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Plus, Users } from 'lucide-react';
import { useData } from '../../db/store';
import { createClass } from '../../db/actions';
import { Button, Card, Empty, IconButton, ListRow, Page, Section } from '../../components/ui';
import { ClassForm, type ClassFormValue } from './ClassForm';
import { currentSchoolYear } from '../../lib/dates';

export default function ClassesPage() {
  const data = useData();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const classes = useMemo(
    () => Object.values(data.classes).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })),
    [data.classes],
  );
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const s of Object.values(data.students)) c[s.classId] = (c[s.classId] ?? 0) + 1;
    return c;
  }, [data.students]);
  const active = classes.filter((c) => !c.archived);
  const archived = classes.filter((c) => c.archived);

  async function add(v: ClassFormValue) {
    const id = await createClass(v);
    setOpen(false);
    nav(`/klassen/${id}`);
  }

  return (
    <Page title="Klassen" actions={<>
      <IconButton label="Anwesenheitslisten" onClick={() => nav('/anwesenheit')}><ClipboardList size={26} /></IconButton>
      <IconButton label="Klasse anlegen" onClick={() => setOpen(true)}><Plus size={28} /></IconButton>
    </>}>
      {active.length === 0 ? (
        <Empty icon={<Users size={48} />} title="Noch keine Klassen" text="Lege deine erste Klasse an."
          action={<Button onClick={() => setOpen(true)}><Plus size={18} /> Klasse anlegen</Button>} />
      ) : (
        <Card>
          {active.map((c) => (
            <ListRow
              key={c.id}
              to={`/klassen/${c.id}`}
              left={<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-light font-bold text-brand-dark dark:bg-green-950 dark:text-green-400">{c.name}</div>}
              title={`${c.name} · ${c.subject}`}
              subtitle={`${counts[c.id] ?? 0} Schüler · ${c.schoolYear}`}
            />
          ))}
        </Card>
      )}
      {archived.length > 0 && (
        <Section title="">
          <Button variant="ghost" className="mt-4 w-full" onClick={() => setShowArchived(!showArchived)}>
            {showArchived ? 'Archiv ausblenden' : `Archiv (${archived.length})`}
          </Button>
          {showArchived && (
            <Card>
              {archived.map((c) => <ListRow key={c.id} to={`/klassen/${c.id}`} title={`${c.name} · ${c.subject}`} subtitle={c.schoolYear} />)}
            </Card>
          )}
        </Section>
      )}
      <ClassForm open={open} onClose={() => setOpen(false)} onSave={add} title="Neue Klasse"
        initial={{ name: '', schoolYear: currentSchoolYear(), subject: 'Sport', gradeLevel: undefined }} />
    </Page>
  );
}
