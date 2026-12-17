# Pfiff – digitaler Lehrerkalender für Sport

Minimalistische Web-App (PWA) für Sportlehrer: Klassen, Anwesenheit mit Sport-Status, Noten,
Leistungsmessung mit Stoppuhr, Stundenplan und Hallen-Tools. Optimiert für iPad und iPhone,
große Touch-Flächen, Bedienung mit einer Hand.

**Datenschutz:** Alle Daten bleiben verschlüsselt im Browser des Geräts (IndexedDB).
Es gibt kein Backend, keine Cloud, kein Tracking und keine externen Schriftarten oder Skripte.
Vercel liefert nur die statischen App-Dateien aus.

## Funktionen

| Bereich | Was geht |
|---|---|
| Sicherheit | PIN-Sperre beim Start und nach 5 min Inaktivität (einstellbar), AES-256-Verschlüsselung, verschlüsseltes Backup + Wiederherstellung |
| Klassen & Schüler | Klassen mit Schuljahr/Fach/Stufe, Schüler mit Foto, Geschlecht, Notizen, Namensliste per Copy-Paste |
| Anwesenheit | Status wählen → Schüler antippen: fehlt · entschuldigt · verspätet · ohne Sportzeug · verletzt/Attest · inaktiv entschuldigt · inaktiv unentschuldigt. Statistik pro Schüler. Modus „Bewertung“: pro Stunde und Kind ++ / + / 0 / − / −− (Ø auf der Schülerseite und im Export). Modus „Notiz“: pro Stunde und Kind eine Notiz (mit Schnellbausteinen), gesammelt auf der Schülerseite. **Anwesenheitsliste** pro Klasse im Papierformat (Nr. · Name · Datumsspalten · Anwesend; x = anwesend, leer = gefehlt), druckbar als PDF – auch als leere Vorlage mit eingetragenen Namen |
| Noten | Kategorien mit Gewichtung, Einzelnoten 1+ bis 6, gewichteter Schnitt mit Vorschlag, manuell überschreibbar, Schnellbewertung der ganzen Klasse |
| Leistung | Disziplinen mit Einheit, Notentabellen je Klassenstufe × Geschlecht, automatische Note (wird als Einzelnote übernommen), Stoppuhr mit Zuordnung „Zeit im Ziel“. Oder Disziplinen mit **eigenen Kriterien** (z. B. Ringen & Kämpfen): pro Kriterium 1–10 Punkte, Schnitt → Note **mit Tendenz** (z. B. 2+, 2, 2−) über eine einstellbare Punkteskala |
| Planung | Reiter „Planung“: Themen mit UE-Kontingent (z. B. Basketball, 8 UE) anlegen und Klassen zuordnen, darin Stunden vorbereiten (Einzelstunde = 1 UE, Doppelstunde = 2 UE) mit Ziel, Ablauf und Material. Fortschritt geplant/gehalten pro Klasse. In der Stunde schlägt Pfiff die nächste vorbereitete Stunde vor („Übernehmen“) und zeigt, was dran ist; auch auf „Heute“ |
| Stundenplan | Wochenplan mit optionalen A/B-Wochen (gerade/ungerade KW), Startseite „Heute“ als Wochenkalender (blättern, heute markiert, geplante Stunde sichtbar): Stunde antippen → direkt zur Stunde; zukünftige Stunden werden nicht vorab angelegt, keine doppelten Stunden; Stunden können ausfallen (auch im Voraus) und vorab vorbereitet werden. In der Stunde: Thema aus der Planung, oder ohne Planung (Spielestunde, Wunschstunde, eigenes Thema), Protokoll (Thema, Notizen, Material) |
| Tools | Teams (Anzahl frei wählbar 2–12, nur Anwesende, optional ausgeglichen nach Leistung; Mädchen/Jungen egal, gemischt oder getrennt mit eigener Teamzahl je Gruppe), Zufallsschüler ohne Wiederholung, Zirkeltimer im Vollbild mit Signaltönen, Stoppuhr |
| Namen lernen | Karteikarten: Foto → Name aufdecken → gewusst/nochmal |
| Export | Notenübersicht als CSV (Excel/Numbers) und als Druck-/PDF-Ansicht |

Beim ersten Start kann eine Beispielklasse **7b** mit 10 Fantasienamen, Stundenplan,
Disziplinen, einem Beispielthema (Basketball) und einigen Noten angelegt werden (auch später unter Einstellungen → Daten).
Die Notentabellen der Beispiel-Disziplinen sind **erfundene Beispielwerte** – bitte durch die
Tabellen eurer Fachschaft ersetzen.

## Lokal starten

Voraussetzung: Node.js 18 oder neuer.

```bash
npm install
npm run dev        # Entwicklungsserver auf http://localhost:5173
npm run build      # Produktions-Build nach dist/
npm run preview    # Build lokal testen (inkl. Service Worker)
```

## Deployment auf Vercel

1. Repository auf GitHub pushen (ist bereits eingerichtet).
2. Auf <https://vercel.com> mit GitHub anmelden → **Add New… → Project** → Repository auswählen → **Import**.
3. Vercel erkennt **Vite** automatisch. Die Einstellungen bleiben so:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Deploy** klicken. Nach ca. 1 Minute ist die App unter `https://<projekt>.vercel.app` erreichbar.
5. Jeder weitere Push auf den Produktions-Branch löst automatisch ein neues Deployment aus.
   Die installierte App holt sich das Update beim nächsten Öffnen (ggf. App einmal schließen und neu öffnen).

`vercel.json` sorgt dafür, dass alle Unterseiten auf die App zeigen und der Service Worker nicht
gecacht wird. Es werden keine Umgebungsvariablen oder Server-Funktionen benötigt.

## Installation auf dem iPad / iPhone

1. Die Vercel-Adresse in **Safari** öffnen (nicht Chrome – auf iOS kann nur Safari zum Home-Bildschirm hinzufügen).
2. **Teilen-Symbol** (Quadrat mit Pfeil) → **Zum Home-Bildschirm** → **Hinzufügen**.
3. Pfiff über das neue Symbol auf dem Home-Bildschirm öffnen und **erst dort** die PIN einrichten.

> **Wichtig:** Auf iOS hat die installierte App einen **eigenen Speicher**, getrennt von Safari.
> Daten, die du im Safari-Tab anlegst, sind in der Home-Bildschirm-App nicht vorhanden – und umgekehrt.
> Nutze deshalb nur die installierte App. Zum Umziehen: Backup sichern → in der anderen Umgebung wiederherstellen.

Nach dem ersten Öffnen funktioniert die App komplett offline (auch im Flugmodus in der Halle).

## Backup – bitte regelmäßig!

Die Daten existieren nur auf diesem einen Gerät. Wird die App vom Home-Bildschirm gelöscht,
der Website-Speicher in den iOS-Einstellungen geleert oder geht das Gerät verloren, sind sie
ohne Backup weg.

- **Einstellungen → Datensicherung → Sichern** erzeugt eine `.pfiff`-Datei. Auf dem iPad öffnet sich
  das Teilen-Menü: „In Dateien sichern“ (z. B. auf einen USB-Stick oder einen dienstlich erlaubten Speicher).
- Die Datei ist verschlüsselt und nur mit der **PIN** zu öffnen, **die beim Erstellen galt**.
  Nach einer PIN-Änderung also gleich ein neues Backup machen.
- **Wiederherstellen** ersetzt alle Daten auf dem Gerät (auch auf einem neuen Gerät beim ersten Start möglich).
- Die App erinnert auf „Heute“, wenn das letzte Backup älter als 2 Wochen ist.

## Sicherheit im Detail

- Beim Einrichten wird ein zufälliger 256-Bit-Datenschlüssel erzeugt. Er wird mit einem Schlüssel
  verpackt, der per **PBKDF2-SHA-256 (600 000 Runden)** aus der PIN abgeleitet ist.
- Jeder Datensatz wird mit **AES-GCM** (eigener Zufalls-IV) verschlüsselt. Unverschlüsselt in
  IndexedDB liegen nur zufällige IDs, Verknüpfungen zwischen Datensätzen und das Datum von Stunden.
  Namen, Fotos, Noten, Notizen, Messwerte und Anwesenheit sind verschlüsselt.
- Nach dem Entsperren werden die Daten nur im Arbeitsspeicher entschlüsselt. Beim Sperren
  (manuell, nach Inaktivität oder beim Neuladen) werden Schlüssel und Daten verworfen.
  Während der Zirkeltimer läuft, wird die Auto-Sperre ausgesetzt.
- Nach 3 falschen PINs wächst die Wartezeit (bis 5 Minuten).
- **Grenzen:** Eine 4-stellige PIN schützt gut gegen jemanden, der das entsperrte oder gesperrte
  Gerät in die Hand bekommt. Wer jedoch die Datenbank-Datei bzw. ein Backup kopiert, könnte eine
  kurze PIN mit viel Rechenzeit durchprobieren. Empfehlung: **6–8 Ziffern** verwenden und das
  Gerät selbst mit Code/Face ID sperren.
- Prüfe für den dienstlichen Einsatz die Vorgaben deines Landes/Schulträgers zur Verarbeitung
  von Schülerdaten auf privaten Geräten.

## Projektstruktur

```
src/
  App.tsx                  Routing, Bottom-Navigation, Sperr-Logik
  db/types.ts              Fachliches Datenmodell
  db/schema.ts             Dexie-Schema (verschlüsselte Zeilen + Klartext-Indizes)
  db/store.ts              Entsperren, verschlüsselt speichern, Backup
  db/actions.ts            Anlegen/Löschen mit Abhängigkeiten, Messwert → Note
  db/sample.ts             Beispieldaten (7b)
  crypto/vault.ts          Web-Crypto: PBKDF2, AES-GCM
  lib/                     Noten-, Anwesenheits-, Leistungs-, Datums- und Stundenplan-Logik
  components/ui.tsx        Bedienelemente (Seiten, Buttons, Sheets …)
  features/                lock · classes · attendance · grades · performance ·
                           planning · timetable · today · tools · flashcards ·
                           export · settings
```
