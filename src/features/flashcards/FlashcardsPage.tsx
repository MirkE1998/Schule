import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, RotateCcw, Undo2 } from 'lucide-react';
import { Button, Empty, Page } from '../../components/ui';
import { ClassChips } from '../tools/ClassChips';
import { useToolClass } from '../tools/useToolClass';
import { shuffle } from '../../lib/random';

export default function FlashcardsPage() {
  const { classes, cls, students, setClass } = useToolClass();
  const withPhoto = useMemo(() => students.filter((s) => s.photo), [students]);
  const [queue, setQueue] = useState<string[]>([]);
  const [known, setKnown] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mistakes, setMistakes] = useState<Record<string, number>>({});

  const restart = () => { setQueue(shuffle(withPhoto.map((s) => s.id))); setKnown(0); setRevealed(false); setMistakes({}); };
  useEffect(restart, [cls?.id, withPhoto.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cls) return <Page title="Namen lernen" back="/tools"><Empty title="Noch keine Klasse" /></Page>;
  const current = students.find((s) => s.id === queue[0]);

  return (
    <Page title="Namen lernen" subtitle={`${cls.name} · ${known} von ${withPhoto.length} gewusst`} back="/tools">
      <ClassChips classes={classes} value={cls.id} onChange={setClass} />
      {withPhoto.length === 0 ? (
        <Empty title="Keine Fotos in dieser Klasse" text="Füge Schülerfotos hinzu (Schüler antippen → Foto). Fotos bleiben verschlüsselt auf dem Gerät."
          action={<Link to={`/klassen/${cls.id}`}><Button>Zur Klasse</Button></Link>} />
      ) : !current ? (
        <div className="flex flex-col items-center py-10 text-center">
          <div className="text-6xl">🎉</div>
          <div className="mt-3 text-2xl font-semibold">Alle {withPhoto.length} Namen geschafft!</div>
          {Object.keys(mistakes).length > 0 && (
            <p className="mt-2 text-slate-500">Schwierig waren: {Object.keys(mistakes).map((id) => students.find((s) => s.id === id)?.firstName).join(', ')}</p>
          )}
          <Button big className="mt-6" onClick={restart}><RotateCcw /> Nochmal</Button>
        </div>
      ) : (
        <>
          <button onClick={() => setRevealed(true)} className="mx-auto flex w-full max-w-md flex-col items-center rounded-3xl bg-white p-6 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <img src={current.photo} alt="" className="aspect-square w-full max-w-xs rounded-2xl object-cover" />
            <div className="mt-5 flex min-h-20 flex-col items-center justify-center">
              {revealed ? (
                <>
                  <div className="text-4xl font-bold">{current.firstName}</div>
                  <div className="text-xl text-slate-500">{current.lastName}</div>
                </>
              ) : <div className="text-lg text-slate-400">Wer ist das? Tippen zum Aufdecken</div>}
            </div>
          </button>
          {revealed && (
            <div className="mx-auto mt-4 grid max-w-md grid-cols-2 gap-3">
              <Button big variant="secondary" onClick={() => {
                setMistakes({ ...mistakes, [current.id]: (mistakes[current.id] ?? 0) + 1 });
                const rest = queue.slice(1);
                const pos = Math.min(rest.length, 2 + Math.floor(Math.random() * 3)); // bald wiederholen
                setQueue([...rest.slice(0, pos), current.id, ...rest.slice(pos)]);
                setRevealed(false);
              }}><Undo2 /> Nochmal</Button>
              <Button big onClick={() => { setQueue(queue.slice(1)); setKnown(known + 1); setRevealed(false); }}><Check /> Gewusst</Button>
            </div>
          )}
          <p className="mt-4 text-center text-sm text-slate-500">{queue.length} Karten übrig · nur Schüler mit Foto ({withPhoto.length}/{students.length})</p>
        </>
      )}
    </Page>
  );
}
