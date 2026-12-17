import { useNavigate } from 'react-router-dom';
import { CalendarPlus, ClipboardCheck } from 'lucide-react';
import { ensureLesson } from '../../db/actions';
import { useClass } from '../../hooks/useClass';
import { Button, Card, Empty, ListRow } from '../../components/ui';
import { DEVIATIONS, STATUS } from '../../lib/attendance';
import { AttendanceListLink } from './AttendanceListPage';
import { formatShort, nowHHMM, todayISO } from '../../lib/dates';

export default function LessonsTab({ classId }: { classId: string }) {
  const { lessons } = useClass(classId);
  const nav = useNavigate();
  return (
    <>
      <Button variant="secondary" className="mb-3 w-full" onClick={async () => {
        const id = await ensureLesson(classId, todayISO(), undefined, nowHHMM());
        nav(`/klassen/${classId}/stunde/${id}`);
      }}><CalendarPlus size={18} /> Stunde heute</Button>
      {lessons.length > 0 && <AttendanceListLink classId={classId} />}
      {lessons.length === 0 ? (
        <Empty icon={<ClipboardCheck size={44} />} title="Noch keine Stunden" text="Starte eine Stunde, um Anwesenheit und Protokoll zu erfassen." />
      ) : (
        <Card>
          {lessons.map((l) => {
            const vals = Object.values(l.attendance);
            return (
              <ListRow
                key={l.id}
                to={`/klassen/${classId}/stunde/${l.id}`}
                title={`${formatShort(l.date)}${l.start ? ` · ${l.start}` : ''}`}
                subtitle={l.topic || 'ohne Thema'}
                right={
                  <div className="flex gap-1">
                    {DEVIATIONS.map((k) => {
                      const n = vals.filter((v) => v === k).length;
                      return n ? <span key={k} className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${STATUS[k].tile}`}>{n}{STATUS[k].short}</span> : null;
                    })}
                  </div>
                }
              />
            );
          })}
        </Card>
      )}
    </>
  );
}
