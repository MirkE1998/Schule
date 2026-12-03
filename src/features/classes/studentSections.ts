import type { ComponentType } from 'react';
import StudentGrades from '../grades/StudentGrades';
import StudentLessonNotes from '../attendance/StudentLessonNotes';
import StudentMeasurements from '../performance/StudentMeasurements';

/** Zusätzliche Abschnitte auf der Schülerseite. */
export const studentSections: { id: string; Component: ComponentType<{ classId: string; studentId: string }> }[] = [
  { id: 'lessonNotes', Component: StudentLessonNotes },
  { id: 'grades', Component: StudentGrades },
  { id: 'measurements', Component: StudentMeasurements },
];
