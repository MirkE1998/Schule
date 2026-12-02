import { useEffect, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, SkipForward, X } from 'lucide-react';
import { updateSettings, useSettings } from '../../db/store';
import { Button, Card, cx, Page } from '../../components/ui';
import { holdAutoLock } from '../../hooks/useAutoLock';
import { useWakeLock } from '../../hooks/useWakeLock';

type Phase = 'ready' | 'work' | 'rest' | 'done';

let audio: AudioContext | undefined;
function beep(freq = 880, ms = 150) {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.3;
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + ms / 1000);
  } catch { /* kein Audio */ }
}

export default function CircuitTimerPage() {
  const settings = useSettings();
  const cfg = settings.circuitTimer;
  const set = (patch: Partial<typeof cfg>) => updateSettings({ circuitTimer: { ...cfg, ...patch } });
  const [running, setRunning] = useState(false);

  return (
    <Page title="Zirkeltimer" back="/tools">
      <Stepper label="Belastung" value={cfg.work} step={5} unit="s" onChange={(work) => set({ work })} />
      <Stepper label="Pause" value={cfg.rest} step={5} unit="s" onChange={(rest) => set({ rest })} min={0} />
      <Stepper label="Runden / Stationen" value={cfg.rounds} step={1} onChange={(rounds) => set({ rounds })} />
      <p className="mb-4 text-center text-slate-500">
        Gesamt: {Math.floor((cfg.rounds * cfg.work + (cfg.rounds - 1) * cfg.rest) / 60)}:{String((cfg.rounds * cfg.work + (cfg.rounds - 1) * cfg.rest) % 60).padStart(2, '0')} min
      </p>
      <Button big className="w-full !min-h-16 text-xl" onClick={() => { beep(660, 1); setRunning(true); }}><Play /> Start</Button>
      {running && <Runner work={cfg.work} rest={cfg.rest} rounds={cfg.rounds} onClose={() => setRunning(false)} />}
    </Page>
  );
}

function Stepper({ label, value, step, unit, onChange, min = 1 }: { label: string; value: number; step: number; unit?: string; onChange: (v: number) => void; min?: number }) {
  return (
    <Card className="mb-3 flex items-center justify-between p-3">
      <div className="pl-1 font-medium">{label}</div>
      <div className="flex items-center gap-2">
        <button className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 active:bg-slate-200 dark:bg-slate-800" onClick={() => onChange(Math.max(min, value - step))} aria-label={`${label} weniger`}><Minus /></button>
        <div className="w-20 text-center text-3xl font-semibold tabular-nums">{value}<span className="text-base text-slate-500">{unit}</span></div>
        <button className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 active:bg-slate-200 dark:bg-slate-800" onClick={() => onChange(value + step)} aria-label={`${label} mehr`}><Plus /></button>
      </div>
    </Card>
  );
}

function Runner({ work, rest, rounds, onClose }: { work: number; rest: number; rounds: number; onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>('ready');
  const [round, setRound] = useState(1);
  const [left, setLeft] = useState(3);
  const [paused, setPaused] = useState(false);
  const endAt = useRef(performance.now() + 3000);
  const pausedLeft = useRef(0);
  useWakeLock(true);
  useEffect(() => holdAutoLock(), []);

  function next() {
    if (phase === 'ready' || phase === 'rest') {
      if (phase === 'rest') setRound((r) => r + 1);
      setPhase('work'); endAt.current = performance.now() + work * 1000; beep(1200, 500);
    } else if (phase === 'work') {
      if (round >= rounds) { endAt.current = Infinity; setPhase('done'); beep(1200, 900); return; }
      if (rest > 0) { setPhase('rest'); endAt.current = performance.now() + rest * 1000; beep(500, 500); }
      else { setRound((r) => r + 1); endAt.current = performance.now() + work * 1000; beep(1200, 500); }
    }
  }

  useEffect(() => {
    if (paused || phase === 'done') return;
    const t = setInterval(() => {
      const l = Math.max(0, Math.ceil((endAt.current - performance.now()) / 1000));
      setLeft((prev) => {
        if (l !== prev && l > 0 && l <= 3) beep(880, 120);
        return l;
      });
      if (l <= 0) next();
    }, 100);
    return () => clearInterval(t);
  }); // bewusst ohne deps: immer aktuelle Phase

  const togglePause = () => {
    if (phase === 'done') return;
    if (paused) { endAt.current = performance.now() + pausedLeft.current; setPaused(false); }
    else { pausedLeft.current = endAt.current - performance.now(); setPaused(true); }
  };

  const bg = phase === 'work' ? 'bg-green-600' : phase === 'rest' ? 'bg-red-600' : phase === 'ready' ? 'bg-amber-500' : 'bg-slate-800';
  const label = phase === 'work' ? 'BELASTUNG' : phase === 'rest' ? 'PAUSE' : phase === 'ready' ? 'BEREIT' : 'FERTIG!';
  const mm = Math.floor(left / 60);
  const ss = left % 60;

  return (
    <div className={cx('fixed inset-0 z-50 flex select-none flex-col text-white transition-colors pt-safe pb-safe', bg)} onClick={togglePause}>
      <div className="flex items-center justify-between p-4" onClick={(e) => e.stopPropagation()}>
        <div className="text-2xl font-semibold">Runde {Math.min(round, rounds)} / {rounds}</div>
        <button className="flex h-14 w-14 items-center justify-center rounded-full bg-black/20" onClick={onClose} aria-label="Beenden"><X size={32} /></button>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center">
        <div className="text-[8vmin] font-bold tracking-widest">{paused ? 'PAUSIERT' : label}</div>
        {phase !== 'done' && (
          <div className="text-[38vmin] font-bold leading-none tabular-nums">{mm > 0 ? `${mm}:${String(ss).padStart(2, '0')}` : ss}</div>
        )}
        {phase === 'rest' && <div className="text-[5vmin] opacity-80">Stationswechsel</div>}
      </div>
      <div className="grid grid-cols-2 gap-3 p-4" onClick={(e) => e.stopPropagation()}>
        <button className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-black/20 text-xl font-semibold" onClick={togglePause} disabled={phase === 'done'}>
          {paused ? <><Play /> Weiter</> : <><Pause /> Pause</>}
        </button>
        <button className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-black/20 text-xl font-semibold" onClick={() => (phase === 'done' ? onClose() : next())}>
          {phase === 'done' ? 'Schließen' : <><SkipForward /> Weiter</>}
        </button>
      </div>
    </div>
  );
}
