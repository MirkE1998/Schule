import type { ComponentType } from 'react';
import LessonsTab from '../attendance/LessonsTab';
import GradesTab from '../grades/GradesTab';
import PerformanceTab from '../performance/PerformanceTab';

/** Weitere Reiter der Klassenansicht. */
export const tabRegistry: { id: string; label: string; Component: ComponentType<{ classId: string }> }[] = [
  { id: 'stunden', label: 'Stunden', Component: LessonsTab },
  { id: 'noten', label: 'Noten', Component: GradesTab },
  { id: 'leistung', label: 'Leistung', Component: PerformanceTab },
];
