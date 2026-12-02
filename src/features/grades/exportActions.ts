import type { ComponentType } from 'react';
import ExportButtons from '../export/ExportButtons';

/** Export-Schaltflächen unter der Notenübersicht (CSV/PDF). */
export const exportActions: { id: string; Component: ComponentType<{ classId: string }> }[] = [
  { id: 'export', Component: ExportButtons },
];
