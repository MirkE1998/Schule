import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../../db/store';
import { Card, cx, Section } from '../../components/ui';
import { formatShort } from '../../lib/dates';
import { formatRatingAvg, RATING, RATINGS, ratingStats, type Rating } from '../../lib/rating';

/** Stundenbewertungen und -notizen eines Schülers, neueste zuerst. */
export default function StudentLessonNotes({ classId, studentId }: { classId: string; studentId: string }) {
  const data = useData();
  const lessons = useMemo(() => Object.values(data.lessons).filter((l) => l.classId === classId), [data.lessons, classId]);
  const list = useMemo(
    () => lessons
      .filter((l) => l.studentNotes?.[studentId] || l.ratings?.[studentId] !== undefined)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [lessons, studentId],
  );
  if (!list.length) return null;
  const stats = ratingStats(lessons, studentId);

  return (
    <Section title="Stunden: Bewertung & Notizen">
      {stats.n > 0 && (
        <Card className="mb-3 p-3">
          <div className="mb-2 flex items-baseline justify-between px-1">
            <span className="text-sm text-slate-500">{stats.n} {stats.n === 1 ? 'Stunde' : 'Stunden'} bewertet</span>
            <span className="text-sm text-slate-500">Ø <b className="text-xl text-slate-900 dark:text-slate-100">{formatRatingAvg(stats.average)}</b></span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {RATINGS.map((r) => (
              <div key={r} className="rounded-xl bg-slate-100 py-1.5 text-center dark:bg-slate-800">
                <span className={cx('inline-block min-w-8 rounded-md px-1.5 text-sm font-bold leading-6', RATING[r].pill)}>{RATING[r].label}</span>
                <div className="mt-0.5 text-lg font-semibold">{stats.counts[r]}</div>
              </div>
            ))}
          </div>
        </Card>
      )}
      <Card>
        {list.map((l) => {
          const r = l.ratings?.[studentId] as Rating | undefined;
          const note = l.studentNotes?.[studentId];
          return (
            <Link key={l.id} to={`/klassen/${classId}/stunde/${l.id}`}
              className="flex items-start gap-3 border-b border-slate-100 px-4 py-3 last:border-0 active:bg-slate-100 dark:border-slate-800 dark:active:bg-slate-800">
              <span className={cx('mt-0.5 w-9 shrink-0 rounded-md text-center text-sm font-bold leading-6', r !== undefined ? RATING[r].pill : 'text-slate-300')}>
                {r !== undefined ? RATING[r].label : '·'}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-500">{formatShort(l.date)}{l.topic ? ` · ${l.topic}` : ''}</div>
                {note && <div className="whitespace-pre-wrap">{note}</div>}
              </div>
            </Link>
          );
        })}
      </Card>
    </Section>
  );
}
