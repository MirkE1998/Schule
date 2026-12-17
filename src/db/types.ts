/**
 * Pfiff – Datenmodell (fachliche Typen, entschlüsselt im Speicher).
 *
 * Alle IDs sind zufällige UUIDs (crypto.randomUUID), damit Backups
 * zusammengeführt werden können und keine fortlaufenden Nummern
 * Rückschlüsse erlauben. Datumswerte: ISO "YYYY-MM-DD", Zeiten "HH:MM".
 */

export type ID = string;
export type ISODate = string; // "2026-12-02"
export type Gender = 'm' | 'w' | 'd';

// ---------------------------------------------------------------- Klassen & Schüler

export interface SchoolClass {
  id: ID;
  name: string; // "7b"
  schoolYear: string; // "2026/27"
  subject: string; // "Sport"
  /** Klassenstufe für Leistungstabellen (aus dem Namen vorbelegt, z. B. 7). */
  gradeLevel: number;
  archived?: boolean;
  /** Kategorie, in die Noten aus Leistungsmessungen automatisch eingetragen werden. */
  measurementCategoryId?: ID;
  createdAt: number;
}

export interface Student {
  id: ID;
  classId: ID;
  firstName: string;
  lastName: string;
  gender?: Gender;
  /** Verkleinertes JPEG (max. ~256 px) als Data-URL – nur für Namen-Lernen. */
  photo?: string;
  notes?: string;
  /** Manuell gesetzte Gesamtnote (überschreibt den Vorschlag). */
  finalGradeOverride?: number;
  createdAt: number;
}

// ---------------------------------------------------------------- Stundenplan & Stunden

export type WeekType = 'all' | 'A' | 'B';

/** Ein wiederkehrender Eintrag im Wochenstundenplan. */
export interface TimetableSlot {
  id: ID;
  classId: ID;
  weekday: 1 | 2 | 3 | 4 | 5 | 6; // 1 = Montag
  start: string; // "08:00"
  end: string; // "09:30"
  weekType: WeekType;
  room?: string; // "Halle 2"
}

export type AttendanceStatus =
  | 'present' // anwesend (Standard, wird nicht gespeichert)
  | 'absent' // fehlt
  | 'excused' // entschuldigt
  | 'late' // verspätet
  | 'noKit' // ohne Sportzeug
  | 'injured' // verletzt / Attest – nur zuschauen
  | 'inactiveExcused' // da, macht aber nicht mit – entschuldigt
  | 'inactiveUnexcused'; // da, macht aber nicht mit – unentschuldigt

/** Eine konkret gehaltene Stunde (Stundenprotokoll + Anwesenheit). */
export interface Lesson {
  id: ID;
  classId: ID;
  date: ISODate;
  slotId?: ID; // aus welchem Stundenplan-Eintrag (optional, auch Vertretung möglich)
  start?: string;
  topic?: string;
  notes?: string;
  homework?: string; // Hausaufgabe / Material
  /** Nur Abweichungen von „anwesend“: studentId → Status. */
  attendance: Record<ID, Exclude<AttendanceStatus, 'present'>>;
  /** Notiz pro Schüler für diese Stunde: studentId → Text. */
  studentNotes?: Record<ID, string>;
  /** Bewertung pro Schüler für diese Stunde: 2 (++), 1 (+), 0, -1 (-), -2 (--). */
  ratings?: Record<ID, number>;
  /** Vorbereitete Stunde aus der Unterrichtsplanung, die in dieser Stunde gehalten wird. */
  planId?: ID;
  /** Stunde fällt aus (zählt nicht in Anwesenheit/Statistik). */
  cancelled?: boolean;
  /** Bewusst ohne Planung (z. B. Spielestunde); Thema steht dann in `topic`. */
  noPlan?: boolean;
}

// ---------------------------------------------------------------- Noten

export interface GradeCategory {
  id: ID;
  classId: ID;
  name: string; // "Praxis"
  weight: number; // Prozent, z. B. 70
  order: number;
}

/**
 * Einzelnote. `value` ist numerisch: 2+ = 1.7, 2 = 2.0, 2- = 2.3.
 * Die Anzeige („2-“) wird daraus abgeleitet.
 */
export interface Grade {
  id: ID;
  classId: ID;
  studentId: ID;
  categoryId: ID;
  value: number;
  date: ISODate;
  comment?: string;
  /** Wenn die Note aus einer Leistungsmessung stammt. */
  measurementId?: ID;
}

// ---------------------------------------------------------------- Leistungsmessung

export type Unit = 's' | 'min' | 'm' | 'cm' | 'reps' | 'pts';

export interface Discipline {
  id: ID;
  name: string; // "50-m-Sprint"
  unit: Unit;
  /** 'lower' = kleinerer Wert ist besser (Zeit), 'higher' = größer ist besser (Weite). */
  better: 'lower' | 'higher';
  /** 'measured' (Standard) = ein Messwert; 'criteria' = eigene Kriterien mit 1–10 Punkten (z. B. Ringen & Kämpfen). */
  kind?: 'measured' | 'criteria';
  /** Nur bei 'criteria': frei angelegte Kriterien. */
  criteria?: { id: ID; name: string }[];
  /** Nur bei 'criteria': Mindest-Punkteschnitt für Note 1 … 5 (darunter 6). */
  pointScale?: number[];
}

/**
 * Notentabelle je Disziplin × Klassenstufe × Geschlecht.
 * thresholds[i] = Grenzwert, der für Note i+1 mindestens erreicht werden muss
 * (bei 'lower': höchstens). Länge 5 → Noten 1–5, alles darunter = 6.
 */
export interface GradeTable {
  id: ID;
  disciplineId: ID;
  gradeLevel: number;
  gender: Gender | 'all';
  thresholds: number[];
}

export interface Measurement {
  id: ID;
  disciplineId: ID;
  classId: ID;
  studentId: ID;
  date: ISODate;
  value: number; // in der Einheit der Disziplin (Sekunden bei Zeiten); bei Kriterien = Punkteschnitt
  /** Nur bei Kriterien-Disziplinen: criterionId → Punkte 1–10. */
  scores?: Record<ID, number>;
  attempt?: number;
}

// ---------------------------------------------------------------- Unterrichtsplanung

/** Unterrichtsthema / -vorhaben mit begrenzter Anzahl Unterrichtseinheiten (UE). */
export interface Topic {
  id: ID;
  name: string; // "Basketball"
  totalUE: number; // z. B. 12
  classIds: ID[]; // Klassen, die das Thema behandeln
  description?: string;
  archived?: boolean;
  createdAt: number;
}

/** Vorbereitete Stunde innerhalb eines Themas. */
export interface LessonPlan {
  id: ID;
  topicId: ID;
  order: number;
  title: string; // "Korbleger"
  ue: 1 | 2; // Einzel- oder Doppelstunde
  goal?: string; // Ziel / Schwerpunkt
  content?: string; // Ablauf
  material?: string; // Material / Aufbau
}

// ---------------------------------------------------------------- Einstellungen

export interface Settings {
  /** Kalenderwoche-Parität für A-Woche ('even' | 'odd') oder aus, wenn keine A/B-Wochen. */
  abWeeks: 'off' | 'even-is-A' | 'odd-is-A';
  autoLockMinutes: number; // Standard 5
  lastBackupAt?: number;
  circuitTimer: { work: number; rest: number; rounds: number };
  /** Bereits ausgeführte einmalige Daten-Umstellungen. */
  migrations?: string[];
}
