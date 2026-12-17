import { getState, updateSettings } from './store';
import { recomputeDiscipline } from './actions';

/** Einmalige Umstellungen nach dem Entsperren (laufen pro Gerät genau einmal). */
const MIGRATIONS: { id: string; run: () => Promise<void> }[] = [
  {
    // Kriterien-Disziplinen: Noten jetzt mit Tendenz (2+, 2, 2−) → vorhandene Noten neu berechnen
    id: 'criteria-tendency',
    run: async () => {
      for (const d of Object.values(getState().data.disciplines)) if (d.kind === 'criteria') await recomputeDiscipline(d.id);
    },
  },
];

let running = false;
export async function runMigrations() {
  if (running) return;
  running = true;
  try {
    for (const m of MIGRATIONS) {
      const done = getState().settings.migrations ?? [];
      if (done.includes(m.id)) continue;
      await m.run();
      await updateSettings({ migrations: [...(getState().settings.migrations ?? []), m.id] });
    }
  } finally { running = false; }
}
