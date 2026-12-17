import { getState, put, putMany, remove, uid } from './store';
import type { Gender, Grade, Lesson, Measurement, SchoolClass, Student } from './types';
import { averageScores, gradeFor, isCriteria } from '../lib/performance';
import { currentSchoolYear } from '../lib/dates';

const values = <T,>(r: Record<string, T>) => Object.values(r);

export function guessGradeLevel(name: string) {
  const m = name.match(/\d+/);
  return m ? Number(m[0]) : 5;
}

export async function createClass(input: { name: string; schoolYear?: string; subject?: string; gradeLevel?: number }) {
  const c: SchoolClass = {
    id: uid(),
    name: input.name.trim(),
    schoolYear: input.schoolYear || currentSchoolYear(),
    subject: input.subject || 'Sport',
    gradeLevel: input.gradeLevel ?? guessGradeLevel(input.name),
    createdAt: Date.now(),
  };
  await put('classes', c);
  const praxis = uid();
  await putMany('categories', [
    { id: praxis, classId: c.id, name: 'Praxis', weight: 70, order: 0 },
    { id: uid(), classId: c.id, name: 'Theorie / Verhalten', weight: 30, order: 1 },
  ]);
  await put('classes', { ...c, measurementCategoryId: praxis });
  return c.id;
}

export async function deleteClass(classId: string) {
  const d = getState().data;
  const of = <T extends { classId: string; id: string }>(r: Record<string, T>) => values(r).filter((x) => x.classId === classId).map((x) => x.id);
  await remove('students', of(d.students));
  await remove('slots', of(d.slots));
  await remove('lessons', of(d.lessons));
  await remove('categories', of(d.categories));
  await remove('grades', of(d.grades));
  await remove('measurements', of(d.measurements));
  await remove('classes', [classId]);
}

export async function deleteStudent(studentId: string) {
  const d = getState().data;
  await remove('grades', values(d.grades).filter((g) => g.studentId === studentId).map((g) => g.id));
  await remove('measurements', values(d.measurements).filter((m) => m.studentId === studentId).map((m) => m.id));
  const touched = values(d.lessons)
    .filter((l) => studentId in l.attendance || (l.studentNotes && studentId in l.studentNotes) || (l.ratings && studentId in l.ratings))
    .map((l) => {
      const attendance = { ...l.attendance };
      delete attendance[studentId];
      const studentNotes = { ...l.studentNotes };
      delete studentNotes[studentId];
      const ratings = { ...l.ratings };
      delete ratings[studentId];
      return { ...l, attendance, studentNotes, ratings };
    });
  await putMany('lessons', touched);
  await remove('students', [studentId]);
}

/** Eine Zeile pro Schüler, optional „Nachname, Vorname“ / „Vorname Nachname“ und (m)/(w) */
export function parseNameList(text: string): { firstName: string; lastName: string; gender?: Gender }[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      let gender: Gender | undefined;
      const gm = line.match(/[\s,;\t]+\(?\s*(m|w|d)\s*\)?$/i);
      if (gm) { gender = gm[1].toLowerCase() as Gender; line = line.slice(0, gm.index).trim(); }
      line = line.replace(/^\d+[.)]\s*/, '');
      if (line.includes(',') || line.includes('\t') || line.includes(';')) {
        const [last, first] = line.split(/[,;\t]/).map((s) => s.trim());
        return { firstName: first ?? '', lastName: last ?? '', gender };
      }
      const parts = line.split(/\s+/);
      if (parts.length === 1) return { firstName: parts[0], lastName: '', gender };
      return { firstName: parts.slice(0, -1).join(' '), lastName: parts[parts.length - 1], gender };
    });
}

export async function addStudents(classId: string, list: { firstName: string; lastName: string; gender?: Gender }[]) {
  const now = Date.now();
  const recs: Student[] = list.map((s, i) => ({ id: uid(), classId, ...s, createdAt: now + i }));
  await putMany('students', recs);
}

export function sortStudents<T extends { firstName: string; lastName: string }>(list: T[]) {
  return [...list].sort((a, b) => a.lastName.localeCompare(b.lastName, 'de') || a.firstName.localeCompare(b.firstName, 'de'));
}

/**
 * Stunde für Klasse + Datum öffnen oder anlegen. Verhindert Doppelte:
 * Ohne Stundenplan-Platz wird eine vorhandene Stunde des Tages wiederverwendet;
 * mit Platz wird eine an diesem Tag ohne Platz begonnene Stunde übernommen.
 */
export async function ensureLesson(classId: string, date: string, slotId?: string, start?: string) {
  const sameDay = values(getState().data.lessons).filter((l) => l.classId === classId && l.date === date)
    .sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''));
  if (slotId) {
    const exact = sameDay.find((l) => l.slotId === slotId);
    if (exact) return exact.id;
    const loose = sameDay.find((l) => !l.slotId);
    if (loose) { await put('lessons', { ...loose, slotId, start: loose.start ?? start }); return loose.id; }
  } else if (sameDay.length) {
    const now = start ?? '99:99';
    return ([...sameDay].reverse().find((l) => (l.start ?? '') <= now) ?? sameDay[0]).id;
  }
  const l: Lesson = { id: uid(), classId, date, slotId, start, attendance: {} };
  await put('lessons', l);
  return l.id;
}

/**
 * Messwert speichern (ein Wert pro Schüler × Disziplin × Datum) und die
 * daraus berechnete Note als Einzelnote in die Leistungs-Kategorie der Klasse übernehmen.
 * Bei Kriterien-Disziplinen werden `scores` übergeben; der Wert ist dann der Punkteschnitt.
 */
export async function saveMeasurement(input: {
  classId: string; studentId: string; disciplineId: string; date: string; value?: number; scores?: Record<string, number>;
}) {
  const d = getState().data;
  const disc = d.disciplines[input.disciplineId];
  const existing = values(d.measurements).find(
    (m) => m.studentId === input.studentId && m.disciplineId === input.disciplineId && m.date === input.date,
  );
  const linked = existing && values(d.grades).find((g) => g.measurementId === existing.id);
  const scores = input.scores && Object.keys(input.scores).length ? input.scores : undefined;
  const value = disc && isCriteria(disc) ? averageScores(disc, scores) : input.value;
  if (value === undefined) {
    if (existing) await remove('measurements', [existing.id]);
    if (linked) await remove('grades', [linked.id]);
    return;
  }
  const base = { classId: input.classId, studentId: input.studentId, disciplineId: input.disciplineId, date: input.date };
  const m: Measurement = { ...(existing ?? { id: uid(), ...base }), value, scores };
  if (!scores) delete m.scores;
  await put('measurements', m);

  const cls = d.classes[input.classId];
  const student = d.students[input.studentId];
  const categoryId = cls?.measurementCategoryId && d.categories[cls.measurementCategoryId] ? cls.measurementCategoryId : undefined;
  const grade = disc && cls && value !== undefined ? gradeFor(disc, values(d.gradeTables), cls.gradeLevel, student?.gender, value) : undefined;
  if (grade === undefined || !categoryId) {
    if (linked) await remove('grades', [linked.id]);
    return;
  }
  const g: Grade = linked
    ? { ...linked, value: grade, categoryId, date: m.date }
    : { id: uid(), classId: m.classId, studentId: m.studentId, categoryId, value: grade, date: m.date, comment: disc.name, measurementId: m.id };
  await put('grades', g);
}

/** Nach Änderung von Notentabelle, Punkteskala oder Kriterien: alle Messwerte der Disziplin neu bewerten. */
export async function recomputeDiscipline(disciplineId: string) {
  const ms = values(getState().data.measurements).filter((m) => m.disciplineId === disciplineId);
  for (const m of ms) {
    await saveMeasurement({ classId: m.classId, studentId: m.studentId, disciplineId, date: m.date, value: m.value, scores: m.scores });
  }
}
