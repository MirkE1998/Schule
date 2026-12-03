import Dexie, { type Table } from 'dexie';

/**
 * Physisches Dexie-Schema.
 *
 * Jede Zeile besteht aus wenigen KLARTEXT-Feldern, die nur für Indizes
 * gebraucht werden (zufällige IDs, Fremdschlüssel, Datum) – und dem
 * verschlüsselten Rest des Datensatzes (`iv` + `ct`, AES-GCM-256).
 * Namen, Notizen, Fotos, Noten, Messwerte, Anwesenheit usw. liegen
 * ausschließlich im Chiffrat.
 */
export interface EncRow {
  id: string;
  iv: Uint8Array; // 12 Byte, pro Schreibvorgang neu
  ct: ArrayBuffer; // AES-GCM(JSON des fachlichen Datensatzes)
}

export interface ClassRow extends EncRow {}
export interface StudentRow extends EncRow { classId: string }
export interface SlotRow extends EncRow { classId: string }
export interface LessonRow extends EncRow { classId: string; date: string }
export interface CategoryRow extends EncRow { classId: string }
export interface GradeRow extends EncRow { classId: string; studentId: string }
export interface DisciplineRow extends EncRow {}
export interface GradeTableRow extends EncRow { disciplineId: string }
export interface MeasurementRow extends EncRow { classId: string; studentId: string; disciplineId: string }
export interface TopicRow extends EncRow {}
export interface PlanRow extends EncRow { topicId: string }

/** Unverschlüsselte Metadaten: nur Krypto-Parameter, keine Personendaten. */
export interface MetaRow {
  key: 'vault';
  version: number;
  salt: Uint8Array; // PBKDF2-Salt (16 Byte)
  iterations: number; // PBKDF2-SHA-256-Runden
  wrapIv: Uint8Array;
  wrappedKey: ArrayBuffer; // zufälliger Datenschlüssel, mit PIN-Schlüssel verpackt
}

export class PfiffDB extends Dexie {
  meta!: Table<MetaRow, string>;
  settings!: Table<EncRow, string>; // genau eine Zeile, id = 'settings'
  classes!: Table<ClassRow, string>;
  students!: Table<StudentRow, string>;
  slots!: Table<SlotRow, string>;
  lessons!: Table<LessonRow, string>;
  categories!: Table<CategoryRow, string>;
  grades!: Table<GradeRow, string>;
  disciplines!: Table<DisciplineRow, string>;
  gradeTables!: Table<GradeTableRow, string>;
  measurements!: Table<MeasurementRow, string>;
  topics!: Table<TopicRow, string>;
  plans!: Table<PlanRow, string>;

  constructor() {
    super('pfiff');
    this.version(1).stores({
      meta: 'key',
      settings: 'id',
      classes: 'id',
      students: 'id, classId',
      slots: 'id, classId',
      lessons: 'id, classId, date, [classId+date]',
      categories: 'id, classId',
      grades: 'id, classId, studentId',
      disciplines: 'id',
      gradeTables: 'id, disciplineId',
      measurements: 'id, classId, studentId, disciplineId',
    });
    // v2: Unterrichtsplanung (Themen + vorbereitete Stunden)
    this.version(2).stores({
      topics: 'id',
      plans: 'id, topicId',
    });
  }
}

export const db = new PfiffDB();

/** Welche Klartext-Indexfelder pro Tabelle neben `id` erhalten bleiben. */
export const INDEX_FIELDS = {
  settings: [],
  classes: [],
  students: ['classId'],
  slots: ['classId'],
  lessons: ['classId', 'date'],
  categories: ['classId'],
  grades: ['classId', 'studentId'],
  disciplines: [],
  gradeTables: ['disciplineId'],
  measurements: ['classId', 'studentId', 'disciplineId'],
  topics: [],
  plans: ['topicId'],
} as const;

export type DataTable = keyof typeof INDEX_FIELDS;
