import { useSyncExternalStore } from 'react';
import { db, INDEX_FIELDS, type EncRow, type MetaRow } from './schema';
import * as V from '../crypto/vault';
import type {
  Discipline, Grade, GradeCategory, GradeTable, Lesson, Measurement,
  SchoolClass, Settings, Student, TimetableSlot, Topic, LessonPlan,
} from './types';

/**
 * Entschlüsselter In-Memory-Zustand + verschlüsselte Persistenz.
 * Nach dem Entsperren liegen alle Daten entschlüsselt im Speicher (schnelle UI),
 * jede Änderung wird sofort verschlüsselt in IndexedDB geschrieben.
 */

export type TableTypes = {
  classes: SchoolClass;
  students: Student;
  slots: TimetableSlot;
  lessons: Lesson;
  categories: GradeCategory;
  grades: Grade;
  disciplines: Discipline;
  gradeTables: GradeTable;
  measurements: Measurement;
  topics: Topic;
  plans: LessonPlan;
};
export type EntityTable = keyof TableTypes;
export type Data = { [K in EntityTable]: Record<string, TableTypes[K]> };

export const ENTITY_TABLES: EntityTable[] = [
  'classes', 'students', 'slots', 'lessons', 'categories', 'grades', 'disciplines', 'gradeTables', 'measurements',
  'topics', 'plans',
];

export type Status = 'loading' | 'setup' | 'locked' | 'unlocked';
export interface State { status: Status; data: Data; settings: Settings }

export const defaultSettings: Settings = {
  abWeeks: 'off',
  autoLockMinutes: 5,
  circuitTimer: { work: 40, rest: 20, rounds: 8 },
};

function emptyData(): Data {
  return Object.fromEntries(ENTITY_TABLES.map((t) => [t, {}])) as Data;
}

let state: State = { status: 'loading', data: emptyData(), settings: defaultSettings };
let key: CryptoKey | null = null;
const listeners = new Set<() => void>();

function emit(next: State) {
  state = next;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export const getState = () => state;

/** Selektor muss eine stabile Referenz liefern (z. B. s.data.students). */
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state));
}
export const useData = () => useStore((s) => s.data);
export const useSettings = () => useStore((s) => s.settings);

export const uid = () => crypto.randomUUID();

// ------------------------------------------------------------------ Vault

export async function init() {
  try { await navigator.storage?.persist?.(); } catch { /* egal */ }
  const meta = await db.meta.get('vault');
  emit({ ...state, status: meta ? 'locked' : 'setup' });
}

export async function setupVault(pin: string) {
  const salt = V.randomBytes(16);
  const pinKey = await V.deriveKeyFromPin(pin, salt);
  const dataKey = await V.generateDataKey();
  const { wrapIv, wrappedKey } = await V.wrapDataKey(dataKey, pinKey);
  await db.meta.put({ key: 'vault', version: 1, salt, iterations: V.PBKDF2_ITERATIONS, wrapIv, wrappedKey });
  key = await V.unwrapDataKey(wrappedKey, wrapIv, pinKey); // nicht exportierbare Kopie
  emit({ status: 'unlocked', data: emptyData(), settings: defaultSettings });
  await saveSettings(defaultSettings);
}

async function keyFromMeta(meta: MetaRow, pin: string, extractable = false) {
  const pinKey = await V.deriveKeyFromPin(pin, meta.salt, meta.iterations);
  return V.unwrapDataKey(meta.wrappedKey, meta.wrapIv, pinKey, extractable);
}

/** true = entsperrt, false = falsche PIN */
export async function unlock(pin: string): Promise<boolean> {
  const meta = await db.meta.get('vault');
  if (!meta) return false;
  let k: CryptoKey;
  try { k = await keyFromMeta(meta, pin); } catch { return false; }
  const data = emptyData();
  for (const t of ENTITY_TABLES) {
    const rows = await db[t].toArray();
    const target = data[t] as Record<string, unknown>;
    await Promise.all(rows.map(async (r) => { target[r.id] = await V.decryptJSON(k, r.iv, r.ct); }));
  }
  const sRow = await db.settings.get('settings');
  const settings = sRow ? { ...defaultSettings, ...(await V.decryptJSON<Settings>(k, sRow.iv, sRow.ct)) } : defaultSettings;
  key = k;
  emit({ status: 'unlocked', data, settings });
  return true;
}

export function lock() {
  if (state.status !== 'unlocked') return;
  key = null;
  emit({ status: 'locked', data: emptyData(), settings: defaultSettings });
}

export async function changePin(oldPin: string, newPin: string): Promise<boolean> {
  const meta = await db.meta.get('vault');
  if (!meta) return false;
  let dataKey: CryptoKey;
  try { dataKey = await keyFromMeta(meta, oldPin, true); } catch { return false; }
  const salt = V.randomBytes(16);
  const pinKey = await V.deriveKeyFromPin(newPin, salt);
  const { wrapIv, wrappedKey } = await V.wrapDataKey(dataKey, pinKey);
  await db.meta.put({ ...meta, salt, iterations: V.PBKDF2_ITERATIONS, wrapIv, wrappedKey });
  return true;
}

// ------------------------------------------------------------------ Schreiben

function requireKey() {
  if (!key) throw new Error('Gesperrt');
  return key;
}

async function toRow<K extends EntityTable>(table: K, rec: TableTypes[K]): Promise<EncRow> {
  const { iv, ct } = await V.encryptJSON(requireKey(), rec);
  const row: Record<string, unknown> = { id: rec.id, iv, ct };
  for (const f of INDEX_FIELDS[table] as readonly string[]) row[f] = (rec as unknown as Record<string, unknown>)[f];
  return row as unknown as EncRow;
}

function reportError(e: unknown) {
  console.error(e);
  alert('Speichern fehlgeschlagen: ' + (e instanceof Error ? e.message : String(e)));
}

export async function putMany<K extends EntityTable>(table: K, recs: TableTypes[K][]) {
  if (!recs.length) return;
  const next = { ...state.data[table] } as Record<string, TableTypes[K]>;
  for (const r of recs) next[r.id] = r;
  emit({ ...state, data: { ...state.data, [table]: next } });
  try {
    const rows = await Promise.all(recs.map((r) => toRow(table, r)));
    await (db[table] as unknown as import('dexie').Table<EncRow, string>).bulkPut(rows);
  } catch (e) { reportError(e); }
}
export const put = <K extends EntityTable>(table: K, rec: TableTypes[K]) => putMany(table, [rec]);

export async function remove(table: EntityTable, ids: string[]) {
  if (!ids.length) return;
  const next = { ...state.data[table] } as Record<string, unknown>;
  for (const id of ids) delete next[id];
  emit({ ...state, data: { ...state.data, [table]: next } as Data });
  try { await db[table].bulkDelete(ids); } catch (e) { reportError(e); }
}

export async function saveSettings(s: Settings) {
  emit({ ...state, settings: s });
  try {
    const { iv, ct } = await V.encryptJSON(requireKey(), s);
    await db.settings.put({ id: 'settings', iv, ct });
  } catch (e) { reportError(e); }
}
export const updateSettings = (patch: Partial<Settings>) => saveSettings({ ...state.settings, ...patch });

// ------------------------------------------------------------------ Backup

const b64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

type JsonRow = Record<string, string | number | undefined>;
interface BackupFile {
  app: 'pfiff';
  format: 1;
  createdAt: number;
  meta: { version: number; salt: string; iterations: number; wrapIv: string; wrappedKey: string };
  tables: Record<string, JsonRow[]>;
}

const ALL_ROW_TABLES = ['settings', ...ENTITY_TABLES] as const;

/** Exportiert die bereits verschlüsselten Zeilen. Entschlüsselbar nur mit der PIN zum Zeitpunkt des Backups. */
export async function exportBackup(): Promise<Blob> {
  const meta = await db.meta.get('vault');
  if (!meta) throw new Error('Kein Tresor');
  const tables: Record<string, JsonRow[]> = {};
  for (const t of ALL_ROW_TABLES) {
    const rows = await db[t].toArray();
    tables[t] = rows.map((r) => {
      const { iv, ct, ...rest } = r as EncRow & Record<string, string>;
      return { ...rest, iv: b64(iv), ct: b64(ct) };
    });
  }
  const file: BackupFile = {
    app: 'pfiff', format: 1, createdAt: Date.now(),
    meta: { version: meta.version, salt: b64(meta.salt), iterations: meta.iterations, wrapIv: b64(meta.wrapIv), wrappedKey: b64(meta.wrappedKey) },
    tables,
  };
  await updateSettings({ lastBackupAt: Date.now() });
  return new Blob([JSON.stringify(file)], { type: 'application/octet-stream' });
}

/** Prüft die PIN gegen das Backup, ersetzt dann ALLE lokalen Daten und entsperrt. */
export async function importBackup(text: string, pin: string): Promise<'ok' | 'invalid' | 'wrongPin'> {
  let file: BackupFile;
  try {
    file = JSON.parse(text);
    if (file.app !== 'pfiff' || file.format !== 1) return 'invalid';
  } catch { return 'invalid'; }
  const meta: MetaRow = {
    key: 'vault', version: file.meta.version, salt: unb64(file.meta.salt), iterations: file.meta.iterations,
    wrapIv: unb64(file.meta.wrapIv), wrappedKey: unb64(file.meta.wrappedKey).buffer as ArrayBuffer,
  };
  try { await keyFromMeta(meta, pin); } catch { return 'wrongPin'; }
  await db.transaction('rw', [db.meta, ...ALL_ROW_TABLES.map((t) => db[t])], async () => {
    await db.meta.clear();
    await db.meta.put(meta);
    for (const t of ALL_ROW_TABLES) {
      await db[t].clear();
      const rows = (file.tables[t] ?? []).map((r) => ({
        ...r, iv: unb64(r.iv as string), ct: unb64(r.ct as string).buffer,
      })) as unknown as EncRow[];
      await (db[t] as unknown as import('dexie').Table<EncRow, string>).bulkPut(rows);
    }
  });
  key = null;
  emit({ status: 'locked', data: emptyData(), settings: defaultSettings });
  return (await unlock(pin)) ? 'ok' : 'wrongPin';
}

/** Löscht alles unwiderruflich (Gerät abgeben, Neuanfang). */
export async function wipeAll() {
  await db.delete();
  location.reload();
}
