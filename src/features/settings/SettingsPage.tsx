import { useRef, useState } from 'react';
import { AlertTriangle, CalendarDays, Download, Lock, Ruler, Upload } from 'lucide-react';
import { changePin, exportBackup, importBackup, lock, updateSettings, useSettings, wipeAll } from '../../db/store';
import { loadSampleData } from '../../db/sample';
import { Button, Card, Field, Input, ListRow, Page, Section, Segmented, Sheet } from '../../components/ui';
import { getTheme, setTheme, type Theme } from '../../lib/theme';
import { saveFile } from '../../lib/download';
import { todayISO } from '../../lib/dates';

const DAY = 86_400_000;

export default function SettingsPage() {
  const settings = useSettings();
  const [theme, setThemeState] = useState<Theme>(getTheme());
  const [pinOpen, setPinOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const last = settings.lastBackupAt;
  const overdue = !last || Date.now() - last > 7 * DAY;

  async function backup() {
    const blob = await exportBackup();
    await saveFile(blob, `pfiff-backup-${todayISO()}.pfiff`);
  }

  return (
    <Page title="Einstellungen">
      <Section title="Datensicherung">
        <Card className={overdue ? 'ring-2 ring-amber-500 dark:ring-amber-500' : ''}>
          <div className="flex gap-3 p-4">
            <AlertTriangle className={overdue ? 'shrink-0 text-amber-500' : 'shrink-0 text-slate-400'} />
            <div>
              <div className="font-semibold">Regelmäßig Backup machen!</div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Deine Daten liegen nur auf diesem Gerät. Wird die App gelöscht, der Browser-Speicher geleert oder das
                Gerät geht verloren, sind sie ohne Backup weg. Das Backup ist verschlüsselt und lässt sich nur mit
                der PIN öffnen, die beim Erstellen galt.
              </p>
              <p className="mt-2 text-sm font-medium">
                Letztes Backup: {last ? new Date(last).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }) : 'noch nie'}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 p-4 pt-0">
            <Button onClick={backup}><Download size={18} /> Sichern</Button>
            <Button variant="secondary" onClick={() => setRestoreOpen(true)}><Upload size={18} /> Wiederherstellen</Button>
          </div>
        </Card>
      </Section>

      <Section title="Planung">
        <Card>
          <ListRow to="/stundenplan" left={<CalendarDays className="text-brand" />} title="Stundenplan" subtitle="Wochenplan bearbeiten" />
          <ListRow to="/disziplinen" left={<Ruler className="text-brand" />} title="Disziplinen & Notentabellen" subtitle="Für Leistungsmessungen" />
        </Card>
        <div className="mt-3">
          <Field label="A/B-Wochen (nach Kalenderwoche)">
            <Segmented
              value={settings.abWeeks}
              onChange={(v) => updateSettings({ abWeeks: v })}
              options={[
                { value: 'off', label: 'Aus' },
                { value: 'even-is-A', label: 'Gerade = A' },
                { value: 'odd-is-A', label: 'Ungerade = A' },
              ]}
            />
          </Field>
        </div>
      </Section>

      <Section title="Darstellung">
        <Segmented
          value={theme}
          onChange={(t) => { setTheme(t); setThemeState(t); }}
          options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Hell' }, { value: 'dark', label: 'Dunkel' }]}
        />
      </Section>

      <Section title="Sicherheit">
        <Field label="Automatisch sperren nach">
          <Segmented
            value={settings.autoLockMinutes}
            onChange={(v) => updateSettings({ autoLockMinutes: v })}
            options={[1, 2, 5, 10].map((m) => ({ value: m, label: `${m} min` }))}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setPinOpen(true)}>PIN ändern</Button>
          <Button variant="secondary" onClick={lock}><Lock size={18} /> Jetzt sperren</Button>
        </div>
      </Section>

      <Section title="Daten">
        <div className="grid gap-2">
          <Button variant="secondary" onClick={async () => {
            if (confirm('Beispielklasse „7b“ mit 10 Fantasienamen hinzufügen?')) await loadSampleData();
          }}>Beispieldaten hinzufügen</Button>
          <Button variant="danger" onClick={async () => {
            if (confirm('Wirklich ALLE Daten auf diesem Gerät unwiderruflich löschen?') &&
                prompt('Zur Bestätigung LÖSCHEN eingeben') === 'LÖSCHEN') await wipeAll();
          }}>Alle Daten löschen</Button>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">
          Pfiff · alle Daten verschlüsselt (AES-256) nur auf diesem Gerät · kein Server, kein Tracking
        </p>
      </Section>

      <ChangePinSheet open={pinOpen} onClose={() => setPinOpen(false)} />
      <RestoreSheet open={restoreOpen} onClose={() => setRestoreOpen(false)} />
    </Page>
  );
}

function ChangePinSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [oldPin, setOld] = useState('');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = /^\d{4,8}$/.test(a) && a === b && oldPin.length >= 4;
  async function save() {
    setBusy(true);
    const ok = await changePin(oldPin, a);
    setBusy(false);
    if (!ok) { setMsg('Alte PIN ist falsch.'); return; }
    setOld(''); setA(''); setB(''); setMsg('');
    alert('PIN geändert. Tipp: Gleich ein neues Backup machen – alte Backups brauchen weiterhin die alte PIN.');
    onClose();
  }
  return (
    <Sheet open={open} onClose={onClose} title="PIN ändern">
      <Field label="Aktuelle PIN"><Input type="password" inputMode="numeric" value={oldPin} onChange={(e) => setOld(e.target.value)} /></Field>
      <Field label="Neue PIN (4–8 Ziffern)"><Input type="password" inputMode="numeric" value={a} onChange={(e) => setA(e.target.value)} /></Field>
      <Field label="Neue PIN wiederholen"><Input type="password" inputMode="numeric" value={b} onChange={(e) => setB(e.target.value)} /></Field>
      {msg && <p className="mb-3 text-red-600">{msg}</p>}
      <Button big className="w-full" disabled={!valid || busy} onClick={save}>{busy ? 'Speichere …' : 'Speichern'}</Button>
    </Sheet>
  );
}

function RestoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function run() {
    if (!text || !confirm('Alle aktuellen Daten auf diesem Gerät werden durch das Backup ERSETZT. Fortfahren?')) return;
    setBusy(true);
    const r = await importBackup(text, pin);
    setBusy(false);
    if (r === 'ok') { onClose(); alert('Backup wiederhergestellt. Ab jetzt gilt die PIN des Backups.'); }
    else setMsg(r === 'wrongPin' ? 'PIN passt nicht zu diesem Backup.' : 'Keine gültige Pfiff-Backup-Datei.');
  }
  return (
    <Sheet open={open} onClose={onClose} title="Backup wiederherstellen">
      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
        Ersetzt alle Daten auf diesem Gerät. Du brauchst die PIN, die beim Erstellen des Backups galt.
      </p>
      <input ref={ref} type="file" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0];
        if (f) { setText(await f.text()); setMsg(''); }
      }} />
      <Button variant="secondary" className="mb-4 w-full" onClick={() => ref.current?.click()}>
        {text ? 'Datei gewählt ✓' : 'Backup-Datei wählen'}
      </Button>
      <Field label="PIN des Backups"><Input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} /></Field>
      {msg && <p className="mb-3 text-red-600">{msg}</p>}
      <Button big variant="danger" className="w-full" disabled={!text || pin.length < 4 || busy} onClick={run}>
        {busy ? 'Stelle wieder her …' : 'Daten ersetzen'}
      </Button>
    </Sheet>
  );
}
