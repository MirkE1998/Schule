import { useMemo } from 'react';
import { useData } from '../../db/store';
import { Card, cx, ListRow, Section } from '../../components/ui';
import { formatPoints, formatValue, gradeFor, isCriteria, unitShort } from '../../lib/performance';
import { gradeColor, gradeLabel } from '../../lib/grades';
import { formatDate } from '../../lib/dates';

export default function StudentMeasurements({ classId, studentId }: { classId: string; studentId: string }) {
  const data = useData();
  const list = useMemo(() => Object.values(data.measurements).filter((m) => m.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date)), [data.measurements, studentId]);
  const cls = data.classes[classId];
  const s = data.students[studentId];
  if (!list.length || !cls) return null;
  const tables = Object.values(data.gradeTables);
  return (
    <Section title="Leistungsmessungen">
      <Card>
        {list.map((m) => {
          const d = data.disciplines[m.disciplineId];
          if (!d) return null;
          const g = gradeFor(d, tables, cls.gradeLevel, s?.gender, m.value);
          return (
            <ListRow key={m.id} to={`/klassen/${classId}/messen/${d.id}`} chevron={false} title={d.name} subtitle={formatDate(m.date)}
              right={<div className="flex items-center gap-3"><span className="tabular-nums">{isCriteria(d) ? `Ø ${formatPoints(m.value)} P.` : `${formatValue(d.unit, m.value)} ${unitShort[d.unit]}`}</span><span className={cx('w-9 text-center text-xl font-bold', gradeColor(g))}>{g !== undefined ? gradeLabel(g) : ''}</span></div>} />
          );
        })}
      </Card>
    </Section>
  );
}
