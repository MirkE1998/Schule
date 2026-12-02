import type { ComponentType } from 'react';
import StudentGrades from '../grades/StudentGrades';

/** Zusätzliche Abschnitte auf der Schülerseite. */
export const studentSections: { id: string; Component: ComponentType<{ classId: string; studentId: string }> }[] = [
  { id: 'grades', Component: StudentGrades },
];
