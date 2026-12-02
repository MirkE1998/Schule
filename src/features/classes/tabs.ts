import type { ComponentType } from 'react';
import LessonsTab from '../attendance/LessonsTab';

/** Weitere Reiter der Klassenansicht. */
export const tabRegistry: { id: string; label: string; Component: ComponentType<{ classId: string }> }[] = [
  { id: 'stunden', label: 'Stunden', Component: LessonsTab },
];
