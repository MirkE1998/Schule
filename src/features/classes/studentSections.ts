import type { ComponentType } from 'react';

/** Zusätzliche Abschnitte auf der Schülerseite (Noten, Messwerte …), pro Feature ergänzt. */
export const studentSections: { id: string; Component: ComponentType<{ classId: string; studentId: string }> }[] = [];
