import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Ruler } from 'lucide-react';
import { useData } from '../../db/store';
import { Button, Card, Empty, ListRow } from '../../components/ui';
import { findTable, isCriteria } from '../../lib/performance';

export default function PerformanceTab({ classId }: { classId: string }) {
  const data = useData();
  const cls = data.classes[classId];
  const list = useMemo(() => Object.values(data.disciplines).sort((a, b) => a.name.localeCompare(b.name, 'de')), [data.disciplines]);
  const ms = useMemo(() => Object.values(data.measurements).filter((m) => m.classId === classId), [data.measurements, classId]);
  const tables = Object.values(data.gradeTables);
  if (!cls) return null;
  return (
    <>
      {list.length === 0 ? (
        <Empty icon={<Ruler size={44} />} title="Noch keine Disziplinen" action={<Link to="/disziplinen"><Button>Disziplinen anlegen</Button></Link>} />
      ) : (
        <Card className="mb-3">
          {list.map((d) => {
            const n = new Set(ms.filter((m) => m.disciplineId === d.id).map((m) => m.studentId)).size;
            const hasTable = isCriteria(d) || !!(findTable(tables, d.id, cls.gradeLevel, 'm') || findTable(tables, d.id, cls.gradeLevel, 'w'));
            return (
              <ListRow key={d.id} to={`/klassen/${classId}/messen/${d.id}`} title={d.name}
                subtitle={`${isCriteria(d) ? `${d.criteria?.length ?? 0} Kriterien · ` : ''}${n ? `${n} Schüler bewertet` : 'noch keine Werte'}${hasTable ? '' : ` · keine Tabelle für Kl. ${cls.gradeLevel}`}`} />
            );
          })}
        </Card>
      )}
      <Link to="/disziplinen" className="block"><Button variant="ghost" className="w-full">Disziplinen & Notentabellen verwalten</Button></Link>
    </>
  );
}
