import { useMemo } from 'react';
import { useData } from '../db/store';
import { sortStudents } from '../db/actions';

/** Klasse inkl. sortierter Schüler, Stunden (neueste zuerst) und Kategorien. */
export function useClass(classId: string | undefined) {
  const data = useData();
  return useMemo(() => {
    const cls = classId ? data.classes[classId] : undefined;
    const students = sortStudents(Object.values(data.students).filter((s) => s.classId === classId));
    const lessons = Object.values(data.lessons).filter((l) => l.classId === classId)
      .sort((a, b) => b.date.localeCompare(a.date) || (b.start ?? '').localeCompare(a.start ?? ''));
    const categories = Object.values(data.categories).filter((c) => c.classId === classId).sort((a, b) => a.order - b.order);
    const grades = Object.values(data.grades).filter((g) => g.classId === classId);
    return { cls, students, lessons, categories, grades, data };
  }, [data, classId]);
}
