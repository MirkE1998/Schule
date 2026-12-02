import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { unlock } from '../../db/store';
import { PinDots, PinPad } from './PinPad';

const FAIL_KEY = 'pfiff.failures';
const getFails = () => { try { return Number(localStorage.getItem(FAIL_KEY) || 0); } catch { return 0; } };
const setFails = (n: number) => { try { localStorage.setItem(FAIL_KEY, String(n)); } catch { /* egal */ } };
const UNTIL_KEY = 'pfiff.lockedUntil';
const getUntil = () => { try { return Number(localStorage.getItem(UNTIL_KEY) || 0); } catch { return 0; } };

export default function LockScreen() {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const until = getUntil();
  const wait = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    if (!wait) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [wait]);

  async function submit() {
    if (busy || wait) return;
    setBusy(true);
    setError('');
    const ok = await unlock(pin);
    if (ok) { setFails(0); return; }
    const f = getFails() + 1;
    setFails(f);
    // Ab dem 3. Fehlversuch wächst die Wartezeit (2, 4, 8 … max. 300 s)
    if (f >= 3) {
      try { localStorage.setItem(UNTIL_KEY, String(Date.now() + Math.min(300, 2 ** (f - 2)) * 1000)); } catch { /* egal */ }
      setNow(Date.now());
    }
    setError('Falsche PIN');
    setPin('');
    setBusy(false);
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) setPin((p) => (p.length < 8 ? p + e.key : p));
      else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1));
      else if (e.key === 'Enter') document.getElementById('pin-ok')?.click();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-8 p-6 pt-safe">
      <div className="flex flex-col items-center gap-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white"><Lock /></div>
        <h1 className="text-2xl font-semibold">Pfiff</h1>
        <p className="h-5 text-sm text-slate-500">
          {busy ? 'Entsperre …' : wait ? `Zu viele Versuche – bitte ${wait} s warten` : error || 'PIN eingeben'}
        </p>
      </div>
      <PinDots length={pin.length} />
      <PinPad value={pin} onChange={setPin} onSubmit={submit} disabled={busy || wait > 0} />
      <button id="pin-ok" className="hidden" onClick={submit} />
    </div>
  );
}
