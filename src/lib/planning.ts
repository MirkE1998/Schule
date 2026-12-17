import type { Lesson, LessonPlan, Topic } from '../db/types';

export const plansOf = (topicId: string, plans: Record<string, LessonPlan>) =>
  Object.values(plans).filter((p) => p.topicId === topicId).sort((a, b) => a.order - b.order);

/** UE-Bereich jeder Stunde: Stunde 1 = UE 1, Doppelstunde danach = UE 2–3 … */
export function ueRanges(list: LessonPlan[]) {
  const r: Record<string, { from: number; to: number }> = {};
  let n = 0;
  for (const p of list) {
    r[p.id] = { from: n + 1, to: n + p.ue };
    n += p.ue;
  }
  return r;
}
export const formatUE = (x: { from: number; to: number }) => (x.from === x.to ? `UE ${x.from}` : `UE ${x.from}–${x.to}`);

/** planId → Stunde, in der die Klasse sie gehalten hat */
export function heldBy(lessons: Lesson[], classId: string) {
  const m: Record<string, Lesson> = {};
  for (const l of lessons) if (l.classId === classId && l.planId && !l.cancelled) m[l.planId] = l;
  return m;
}

export function topicProgress(topic: Topic, list: LessonPlan[], lessons: Lesson[], classId?: string) {
  const planned = list.reduce((a, p) => a + p.ue, 0);
  const held = classId ? heldBy(lessons, classId) : {};
  const done = classId ? list.filter((p) => held[p.id]).reduce((a, p) => a + p.ue, 0) : 0;
  return { planned, done, total: topic.totalUE, free: topic.totalUE - planned };
}

/** Erste vorbereitete Stunde, die die Klasse noch nicht gehalten hat. */
export function nextPlan(list: LessonPlan[], lessons: Lesson[], classId: string, exceptLessonId?: string) {
  const held = heldBy(lessons.filter((l) => l.id !== exceptLessonId), classId);
  return list.find((p) => !held[p.id]);
}

export const activeTopicsFor = (topics: Record<string, Topic>, classId: string) =>
  Object.values(topics).filter((t) => !t.archived && t.classIds.includes(classId)).sort((a, b) => a.createdAt - b.createdAt);
