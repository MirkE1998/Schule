import type { ComponentType } from 'react';
import LessonsTab from '../attendance/LessonsTab';
import GradesTab from '../grades/GradesTab';

/** Weitere Reiter der Klassenansicht. */
export const tabRegistry: { id: string; label: string; Component: ComponentType<{ classId: string }> }[] = [
  { id: 'stunden', label: 'Stunden', Component: LessonsTab },
  { id: 'noten', label: 'Noten', Component: GradesTab },
];
