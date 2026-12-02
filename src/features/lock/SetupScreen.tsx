import { useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { importBackup, setupVault } from '../../db/store';
import { loadSampleData } from '../../db/sample';
import { Button, Input } from '../../components/ui';
import { PinDots, PinPad } from './PinPad';

export default function SetupScreen() {
  const [step, setStep] = useState<'intro' | 'pin' | 'confirm' | 'restore'>('intro');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [withSample, setWithSample] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [backupText, setBackupText] = useState<string | null>(null);
  const [backupPin, setBackupPin] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  async function finish() {
    if (pin2 !== pin) { setError('PINs stimmen nicht überein'); setPin2(''); return; }
    setBusy(true);
    await setupVault(pin);
    if (withSample) await loadSampleData();
  }

  async function restore() {
    if (!backupText) return;
    setBusy(true);
    const r = await importBackup(backupText, backupPin);
    if (r !== 'ok') {
      setBusy(false);
      setError(r === 'wrongPin' ? 'PIN passt nicht zu diesem Backup' : 'Datei ist kein gültiges Pfiff-Backup');
    }
  }

  if (step === 'intro' || step === 'restore') {
    return (
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 p-6 pt-safe">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src="/icon.svg" alt="" className="h-20 w-20" />
          <h1 className="text-3xl font-semibold">Willkommen bei Pfiff</h1>
          <p className="text-slate-500">Dein digitaler Lehrerkalender für Sport. Alle Daten bleiben verschlüsselt auf diesem Gerät – keine Cloud, kein Tracking.</p>
        </div>
        {step === 'intro' ? (
          <>
            <label className="flex min-h-touch items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              <input type="checkbox" className="h-6 w-6 accent-green-600" checked={withSample} onChange={(e) => setWithSample(e.target.checked)} />
              <span>Beispieldaten anlegen (Klasse 7b mit 10 Schülern)</span>
            </label>
            <Button big onClick={() => setStep('pin')}>PIN festlegen</Button>
            <Button variant="ghost" onClick={() => { setStep('restore'); setError(''); }}>Aus Backup wiederherstellen</Button>
          </>
        ) : (
          <>
            <input ref={fileRef} type="file" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) { setBackupText(await f.text()); setError(''); }
            }} />
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              {backupText ? 'Backup-Datei gewählt ✓' : 'Backup-Datei wählen'}
            </Button>
            <Input type="password" inputMode="numeric" placeholder="PIN des Backups" value={backupPin} onChange={(e) => setBackupPin(e.target.value)} />
            {error && <p className="text-center text-red-600">{error}</p>}
            <Button big disabled={!backupText || backupPin.length < 4 || busy} onClick={restore}>
              {busy ? 'Stelle wieder her …' : 'Wiederherstellen'}
            </Button>
            <Button variant="ghost" onClick={() => setStep('intro')}>Zurück</Button>
          </>
        )}
      </div>
    );
  }

  const confirm = step === 'confirm';
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-8 p-6 pt-safe">
      <div className="flex max-w-xs flex-col items-center gap-2 text-center">
        <ShieldCheck size={40} className="text-brand" />
        <h1 className="text-xl font-semibold">{confirm ? 'PIN wiederholen' : 'Neue PIN (4–8 Ziffern)'}</h1>
        <p className="h-10 text-sm text-slate-500">
          {busy ? 'Richte Verschlüsselung ein …' : error || (confirm ? '' : 'Ohne PIN kommt niemand – auch du nicht – an die Daten. Gut merken!')}
        </p>
      </div>
      <PinDots length={(confirm ? pin2 : pin).length} />
      <PinPad
        value={confirm ? pin2 : pin}
        onChange={(v) => { setError(''); confirm ? setPin2(v) : setPin(v); }}
        onSubmit={() => (confirm ? finish() : setStep('confirm'))}
        disabled={busy}
      />
      <Button variant="ghost" onClick={() => { setStep('intro'); setPin(''); setPin2(''); }}>Abbrechen</Button>
    </div>
  );
}
