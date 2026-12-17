import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ClipboardCheck, ClipboardList, ListChecks, Pencil } from 'lucide-react';
import { put } from '../../db/store';
import { deleteClass, ensureLesson } from '../../db/actions';
import { useClass } from '../../hooks/useClass';
import { Button, Empty, IconButton, Page, Segmented } from '../../components/ui';
import { ClassForm } from './ClassForm';
import StudentsTab from './StudentsTab';
import { todayISO, nowHHMM } from '../../lib/dates';
import { tabRegistry } from './tabs';

export default function ClassPage() {
  const { classId } = useParams();
  const { cls, students } = useClass(classId);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'schueler';
  const [edit, setEdit] = useState(false);
  const nav = useNavigate();
  if (!cls) return <Page title="Klasse" back="/klassen"><Empty title="Klasse nicht gefunden" /></Page>;

  async function startLesson() {
    const id = await ensureLesson(cls!.id, todayISO(), undefined, nowHHMM());
    nav(`/klassen/${cls!.id}/stunde/${id}`);
  }

  const tabs = [{ value: 'schueler', label: 'Schüler' }, ...tabRegistry.map((t) => ({ value: t.id, label: t.label }))];
  const Active = tab === 'schueler' ? StudentsTab : tabRegistry.find((t) => t.id === tab)?.Component ?? StudentsTab;

  return (
    <Page
      title={`${cls.name} · ${cls.subject}`}
      subtitle={`${students.length} Schüler · ${cls.schoolYear}${cls.archived ? ' · archiviert' : ''}`}
      back="/klassen"
      actions={<IconButton label="Klasse bearbeiten" onClick={() => setEdit(true)}><Pencil size={22} /></IconButton>}
    >
      <div className="mb-4 grid grid-cols-3 gap-2">
        <Button className="flex-col !gap-1 py-2 text-sm" onClick={startLesson}><ClipboardCheck /> Stunde</Button>
        <Button variant="secondary" className="flex-col !gap-1 py-2 text-sm" onClick={() => nav(`/klassen/${cls.id}/schnellbewertung`)}><ListChecks /> Benoten</Button>
        <Button variant="secondary" className="flex-col !gap-1 py-2 text-sm" onClick={() => nav(`/anwesenheit?klasse=${cls.id}`)}><ClipboardList /> Liste</Button>
      </div>
      <Segmented className="mb-4" value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} options={tabs} />
      <Active classId={cls.id} />

      <ClassForm
        open={edit}
        onClose={() => setEdit(false)}
        title="Klasse bearbeiten"
        initial={{ name: cls.name, schoolYear: cls.schoolYear, subject: cls.subject, gradeLevel: cls.gradeLevel }}
        onSave={async (v) => { await put('classes', { ...cls, ...v, gradeLevel: v.gradeLevel ?? cls.gradeLevel }); setEdit(false); }}
        extra={
          <div className="mt-6 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button variant="secondary" onClick={async () => { await put('classes', { ...cls, archived: !cls.archived }); setEdit(false); }}>
              {cls.archived ? 'Wiederherstellen' : 'Archivieren'}
            </Button>
            <Button variant="danger" onClick={async () => {
              if (!confirm(`Klasse ${cls.name} mit allen Schülern, Noten und Stunden endgültig löschen?`)) return;
              await deleteClass(cls.id);
              nav('/klassen', { replace: true });
            }}>Löschen</Button>
          </div>
        }
      />
    </Page>
  );
}
