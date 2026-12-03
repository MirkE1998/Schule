import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../../db/store';
import { Card, Section } from '../../components/ui';
import { formatShort } from '../../lib/dates';

/** Alle Stundennotizen eines Schülers, neueste zuerst. */
export default function StudentLessonNotes({ classId, studentId }: { classId: string; studentId: string }) {
  const data = useData();
  const list = useMemo(
    () => Object.values(data.lessons)
      .filter((l) => l.classId === classId && l.studentNotes?.[studentId])
      .sort((a, b) => b.date.localeCompare(a.date)),
    [data.lessons, classId, studentId],
  );
  if (!list.length) return null;
  return (
    <Section title={`Stundennotizen (${list.length})`}>
      <Card>
        {list.map((l) => (
          <Link key={l.id} to={`/klassen/${classId}/stunde/${l.id}`}
            className="block border-b border-slate-100 px-4 py-3 last:border-0 active:bg-slate-100 dark:border-slate-800 dark:active:bg-slate-800">
            <div className="text-xs font-semibold text-slate-500">{formatShort(l.date)}{l.topic ? ` · ${l.topic}` : ''}</div>
            <div className="whitespace-pre-wrap">{l.studentNotes![studentId]}</div>
          </Link>
        ))}
      </Card>
    </Section>
  );
}
