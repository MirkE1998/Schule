import { getState, put, putMany, uid } from './store';
import { addStudents, createClass, ensureLesson, saveMeasurement } from './actions';
import type { Discipline, GradeTable, TimetableSlot } from './types';
import { toISO } from '../lib/dates';

/** Frei erfundene Namen – keine echten Schüler. */
const NAMES: [string, string, 'm' | 'w'][] = [
  ['Lina', 'Achterberg', 'w'],
  ['Jonas', 'Brettschneider', 'm'],
  ['Mila', 'Dornhagen', 'w'],
  ['Emil', 'Falkenrath', 'm'],
  ['Ida', 'Grünewald', 'w'],
  ['Paul', 'Hollerbach', 'm'],
  ['Frieda', 'Kesselring', 'w'],
  ['Theo', 'Lindenmeyer', 'm'],
  ['Greta', 'Morgenroth', 'w'],
  ['Anton', 'Sonnenfeld', 'm'],
];

/** BEISPIELWERTE – keine offiziellen Tabellen. Bitte durch die eurer Fachschaft ersetzen. */
const DISCIPLINES: { d: Omit<Discipline, 'id'>; m: number[]; w: number[] }[] = [
  { d: { name: '50-m-Sprint', unit: 's', better: 'lower' }, m: [7.6, 8.1, 8.6, 9.2, 9.9], w: [8.0, 8.5, 9.0, 9.6, 10.3] },
  { d: { name: 'Weitsprung', unit: 'm', better: 'higher' }, m: [4.2, 3.8, 3.4, 3.0, 2.6], w: [3.9, 3.5, 3.1, 2.7, 2.3] },
  { d: { name: 'Cooper-Test', unit: 'm', better: 'higher' }, m: [2600, 2350, 2100, 1850, 1600], w: [2300, 2100, 1900, 1700, 1500] },
  { d: { name: 'Ballwurf (80 g)', unit: 'm', better: 'higher' }, m: [45, 38, 31, 25, 19], w: [32, 27, 22, 17, 13] },
];

export async function loadSampleData() {
  const classId = await createClass({ name: '7b', subject: 'Sport', gradeLevel: 7 });
  await addStudents(classId, NAMES.map(([firstName, lastName, gender]) => ({ firstName, lastName, gender })));

  // Stundenplan: Di 1.–2. Stunde, Do 5.–6. Stunde
  const slots: TimetableSlot[] = [
    { id: uid(), classId, weekday: 2, start: '08:00', end: '09:30', weekType: 'all', room: 'Halle 1' },
    { id: uid(), classId, weekday: 4, start: '11:30', end: '13:00', weekType: 'all', room: 'Halle 2' },
  ];
  await putMany('slots', slots);

  // Disziplinen + Beispieltabellen für Klassenstufe 7 (nur anlegen, wenn noch keine existieren)
  const discIds: string[] = [];
  if (Object.keys(getState().data.disciplines).length === 0) {
    const tables: GradeTable[] = [];
    for (const { d, m, w } of DISCIPLINES) {
      const id = uid();
      discIds.push(id);
      await put('disciplines', { id, ...d });
      tables.push({ id: uid(), disciplineId: id, gradeLevel: 7, gender: 'm', thresholds: m });
      tables.push({ id: uid(), disciplineId: id, gradeLevel: 7, gender: 'w', thresholds: w });
    }
    await putMany('gradeTables', tables);
  }

  const students = Object.values(getState().data.students).filter((s) => s.classId === classId)
    .sort((a, b) => a.createdAt - b.createdAt);
  const day = (offset: number) => { const d = new Date(); d.setDate(d.getDate() + offset); return toISO(d); };

  // Zwei vergangene Stunden mit Protokoll und Anwesenheit
  const l1 = await ensureLesson(classId, day(-7), undefined, '08:00');
  const l2 = await ensureLesson(classId, day(-5), undefined, '11:30');
  const lessons = getState().data.lessons;
  await put('lessons', {
    ...lessons[l1], topic: 'Sprint: Starttechnik & Reaktion', homework: 'Turnschuhe mit heller Sohle mitbringen',
    attendance: { [students[1].id]: 'noKit', [students[4].id]: 'excused', [students[7].id]: 'late' },
  });
  await put('lessons', {
    ...lessons[l2], topic: '50-m-Sprint – Messung', notes: 'Wind von vorne, Zeiten eher langsam.',
    attendance: { [students[1].id]: 'noKit', [students[5].id]: 'injured' },
  });

  // Sprintmessung → Noten werden automatisch in „Praxis“ übernommen
  if (discIds[0]) {
    const times = [8.4, 8.0, 9.1, 8.7, undefined, undefined, 9.4, 7.8, 8.9, 8.3];
    for (let i = 0; i < students.length; i++) {
      await saveMeasurement({ classId, studentId: students[i].id, disciplineId: discIds[0], date: day(-5), value: times[i] });
    }
  }

  // Unterrichtsplanung: Thema mit vorbereiteten Stunden
  const topicId = uid();
  await put('topics', { id: topicId, name: 'Basketball', totalUE: 8, classIds: [classId], description: 'Grundlagen Dribbling, Passen, Korbleger; Abschluss 3 gegen 3.', createdAt: Date.now() });
  await putMany('plans', [
    { id: uid(), topicId, order: 1, ue: 2, title: 'Ballgewöhnung & Dribbling', goal: 'Sicheres Dribbeln mit rechts und links',
      content: 'Aufwärmen: Dribbel-Fangen (10 min)\nHauptteil: Dribbel-Parcours mit Hütchen, Handwechsel\nSpiel: Dribbel-Klau\nAbschluss: Reflexion', material: '15 Basketbälle, 12 Hütchen' },
    { id: uid(), topicId, order: 2, ue: 2, title: 'Passen & Fangen', goal: 'Druck- und Bodenpass',
      content: 'Aufwärmen: Partnerpässe im Laufen\nHauptteil: Pass-Stationen\nSpiel: Parteiball 5 gegen 5', material: 'Basketbälle, Leibchen' },
    { id: uid(), topicId, order: 3, ue: 1, title: 'Korbleger', goal: 'Korbleger rechts im Zweierrhythmus', material: 'Körbe runterkurbeln' },
  ]);

  // Einige Theorie-/Verhaltensnoten
  const theory = Object.values(getState().data.categories).find((c) => c.classId === classId && c.order === 1);
  if (theory) {
    const vals = [2, 1.7, 3, 2.3, 1, 3.7, 2, 2.7, 1.3, 2];
    await putMany('grades', students.map((s, i) => ({
      id: uid(), classId, studentId: s.id, categoryId: theory.id, value: vals[i], date: day(-7), comment: 'Mitarbeit Sprint-Einheit',
    })));
  }
}
