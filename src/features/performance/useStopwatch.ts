import { useEffect, useRef, useState } from 'react';
import { useWakeLock } from '../../hooks/useWakeLock';

export interface Lap { id: number; t: number; assignedTo?: string }

export function useStopwatch() {
  const [running, setRunning] = useState(false);
  const [acc, setAcc] = useState(0); // ms vor dem letzten Start
  const [startedAt, setStartedAt] = useState(0);
  const [, tick] = useState(0);
  const [laps, setLaps] = useState<Lap[]>([]);
  const seq = useRef(0);
  useWakeLock(running);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => { tick((n) => n + 1); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const elapsed = () => acc + (running ? performance.now() - startedAt : 0);
  return {
    running,
    elapsed: elapsed(),
    laps,
    start: () => { setStartedAt(performance.now()); setRunning(true); },
    stop: () => { setAcc(elapsed()); setRunning(false); },
    reset: () => { setAcc(0); setRunning(false); setLaps([]); },
    lap: (assignedTo?: string) => {
      const l = { id: ++seq.current, t: elapsed(), assignedTo };
      setLaps((x) => [...x, l]);
      return l;
    },
    assign: (lapId: number, studentId: string) => setLaps((x) => x.map((l) => (l.id === lapId ? { ...l, assignedTo: studentId } : l))),
  };
}

export function formatMs(ms: number) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const h = Math.floor((ms % 1000) / 10);
  return `${m > 0 ? m + ':' : ''}${m > 0 && s < 10 ? '0' : ''}${s},${h < 10 ? '0' : ''}${h}`;
}
