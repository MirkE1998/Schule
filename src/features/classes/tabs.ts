import type { ComponentType } from 'react';

/** Weitere Reiter der Klassenansicht (werden pro Feature ergänzt). */
export const tabRegistry: { id: string; label: string; Component: ComponentType<{ classId: string }> }[] = [];
