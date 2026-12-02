import { Flag, Pause, Play, RotateCcw } from 'lucide-react';
import { Button, Card, cx } from '../../components/ui';
import { formatMs, type useStopwatch } from './useStopwatch';

type SW = ReturnType<typeof useStopwatch>;

export function StopwatchPanel({ sw, selectedLap, onSelectLap, nameOf }: {
  sw: SW; selectedLap?: number; onSelectLap?: (id: number | undefined) => void; nameOf?: (id: string) => string;
}) {
  return (
    <Card className="p-4">
      <div className="text-center font-mono text-6xl font-semibold tabular-nums tracking-tight">{formatMs(sw.elapsed)}</div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {sw.running
          ? <Button big variant="danger" onClick={sw.stop}><Pause /> Stopp</Button>
          : <Button big onClick={sw.start}><Play /> {sw.elapsed ? 'Weiter' : 'Start'}</Button>}
        <Button big variant="secondary" disabled={!sw.running} onClick={() => sw.lap()}><Flag /> Runde</Button>
        <Button big variant="secondary" disabled={sw.running || !sw.elapsed} onClick={() => { if (!sw.laps.length || confirm('Stoppuhr und Runden zurücksetzen?')) sw.reset(); }}><RotateCcw /></Button>
      </div>
      {sw.laps.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {sw.laps.map((l, i) => (
            <button
              key={l.id}
              onClick={() => onSelectLap?.(selectedLap === l.id ? undefined : l.id)}
              className={cx(
                'min-h-10 rounded-lg px-2.5 text-sm tabular-nums',
                selectedLap === l.id ? 'bg-brand text-white' : l.assignedTo ? 'bg-slate-100 text-slate-500 dark:bg-slate-800' : 'bg-amber-100 font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
              )}
            >
              #{i + 1} {formatMs(l.t)}{l.assignedTo && nameOf ? ` · ${nameOf(l.assignedTo)}` : ''}
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}
