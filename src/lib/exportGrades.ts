import type { Data } from '../db/store';
import { sortStudents } from '../db/actions';
import { computeStudent } from './grades';
import { attendanceStats, DEVIATIONS, isHeld, STATUS } from './attendance';
import { ratingStats } from './rating';

export function gradeOverview(data: Data, classId: string) {
  const cls = data.classes[classId];
  const students = sortStudents(Object.values(data.students).filter((s) => s.classId === classId));
  const categories = Object.values(data.categories).filter((c) => c.classId === classId).sort((a, b) => a.order - b.order);
  const grades = Object.values(data.grades).filter((g) => g.classId === classId);
  const lessons = Object.values(data.lessons).filter((l) => l.classId === classId && isHeld(l));
  const rows = students.map((s) => {
    const r = computeStudent(s.id, categories, grades);
    const att = attendanceStats(lessons, s.id);
    const rating = ratingStats(lessons, s.id);
    return {
      s, r, att, rating,
      final: s.finalGradeOverride ?? r.suggestion,
      grades: grades.filter((g) => g.studentId === s.id).sort((a, b) => a.date.localeCompare(b.date)),
    };
  });
  return { cls, categories, rows, lessonCount: lessons.length };
}

const num = (v: number | undefined) => (v === undefined ? '' : v.toFixed(2).replace('.', ','));
const q = (v: string | number) => {
  const s = String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV für Excel/Numbers (Semikolon, Dezimalkomma, UTF-8 mit BOM). */
export function gradesCsv(data: Data, classId: string) {
  const { categories, rows } = gradeOverview(data, classId);
  const header = [
    'Nachname', 'Vorname', 'Geschlecht',
    ...categories.map((c) => `${c.name} (${c.weight} %)`),
    'Schnitt gewichtet', 'Vorschlag', 'Gesamtnote', 'manuell',
    ...DEVIATIONS.map((k) => STATUS[k].label),
    'Stundenbewertung Ø (-2 bis +2)', 'Stunden bewertet',
  ];
  const lines = rows.map(({ s, r, att, rating, final }) => [
    s.lastName, s.firstName, s.gender ?? '',
    ...categories.map((c) => num(r.perCategory[c.id])),
    num(r.average), r.suggestion ?? '', final ?? '', s.finalGradeOverride !== undefined ? 'ja' : '',
    ...DEVIATIONS.map((k) => att.counts[k]),
    num(rating.average), rating.n,
  ]);
  return '﻿' + [header, ...lines].map((l) => l.map(q).join(';')).join('\r\n');
}
