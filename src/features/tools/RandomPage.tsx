import { useRef, useState } from 'react';
import { Dices, RotateCcw } from 'lucide-react';
import { Avatar, Button, Empty, Page } from '../../components/ui';
import { ClassChips } from './ClassChips';
import { useToolClass } from './useToolClass';
import type { Student } from '../../db/types';

export default function RandomPage() {
  const { classes, cls, present, hasAttendance, setClass } = useToolClass();
  const [drawn, setDrawn] = useState<string[]>([]);
  const [shown, setShown] = useState<Student | null>(null);
  const [rolling, setRolling] = useState(false);
  const timer = useRef<number>();
  if (!cls) return <Page title="Zufall" back="/tools"><Empty title="Noch keine Klasse" /></Page>;
  const pool = present.filter((s) => !drawn.includes(s.id));

  function draw() {
    if (!pool.length || rolling) return;
    const pick = pool[crypto.getRandomValues(new Uint32Array(1))[0] % pool.length];
    setRolling(true);
    let n = 0;
    timer.current = window.setInterval(() => {
      setShown(present[Math.floor(Math.random() * present.length)]);
      if (++n > 10) {
        clearInterval(timer.current);
        setShown(pick);
        setDrawn((d) => [...d, pick.id]);
        setRolling(false);
      }
    }, 60);
  }

  return (
    <Page title="Zufallsschüler" subtitle={`${cls.name} · ${pool.length} von ${present.length} übrig${hasAttendance ? ' (nur Anwesende)' : ''}`} back="/tools">
      <ClassChips classes={classes} value={cls.id} onChange={(id) => { setClass(id); setDrawn([]); setShown(null); }} />
      <button onClick={draw} className="flex min-h-[45vh] w-full flex-col items-center justify-center gap-4 rounded-3xl bg-white p-6 ring-1 ring-slate-200 active:bg-slate-50 dark:bg-slate-900 dark:ring-slate-800">
        {shown ? (
          <>
            <Avatar student={shown} size={112} />
            <div className="text-center text-5xl font-bold">{shown.firstName}</div>
            <div className="text-2xl text-slate-500">{shown.lastName}</div>
          </>
        ) : (
          <><Dices size={72} className="text-brand" /><div className="text-xl text-slate-500">Tippen zum Ziehen</div></>
        )}
      </button>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Button big className="col-span-2" onClick={draw} disabled={!pool.length || rolling}><Dices /> {pool.length ? 'Ziehen' : 'Alle gezogen'}</Button>
        <Button big variant="secondary" onClick={() => { setDrawn([]); setShown(null); }}><RotateCcw /></Button>
      </div>
      <p className="mt-3 text-center text-sm text-slate-500">Ohne Wiederholung, bis alle einmal dran waren.</p>
    </Page>
  );
}
