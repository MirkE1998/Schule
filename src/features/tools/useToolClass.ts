import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData, useSettings } from '../../db/store';
import { sortStudents } from '../../db/actions';
import { nextSlot } from '../../lib/timetable';
import { canParticipate } from '../../lib/attendance';
import { todayISO } from '../../lib/dates';

/**
 * Klasse für Tools: aus ?klasse=…, sonst die laufende/nächste Stunde, sonst die erste Klasse.
 * Liefert auch die heute anwesenden (aktiv teilnehmenden) Schüler.
 */
export function useToolClass() {
  const data = useData();
  const settings = useSettings();
  const [params, setParams] = useSearchParams();
  return useMemo(() => {
    const classes = Object.values(data.classes).filter((c) => !c.archived).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
    const fromSlot = nextSlot(Object.values(data.slots), settings);
    const id = params.get('klasse') ?? (fromSlot && fromSlot.date === todayISO() ? fromSlot.slot.classId : undefined) ?? classes[0]?.id;
    const cls = id ? data.classes[id] : undefined;
    const students = sortStudents(Object.values(data.students).filter((s) => s.classId === id));
    const todayLessons = Object.values(data.lessons).filter((l) => l.classId === id && l.date === todayISO() && !l.cancelled);
    const hasAttendance = todayLessons.length > 0;
    const present = students.filter((s) => todayLessons.every((l) => canParticipate(l.attendance[s.id])));
    return {
      classes, cls, students, present, hasAttendance, data,
      setClass: (cid: string) => setParams({ klasse: cid }, { replace: true }),
    };
  }, [data, settings, params, setParams]);
}
