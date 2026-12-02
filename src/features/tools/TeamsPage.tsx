import { useMemo, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { Button, Card, cx, Empty, Page, Section, Segmented } from '../../components/ui';
import { ClassChips } from './ClassChips';
import { useToolClass } from './useToolClass';
import { shuffle } from '../../lib/random';
import { computeStudent } from '../../lib/grades';
import type { Student } from '../../db/types';

const TEAM_STYLES = [
  { name: 'Rot', cls: 'bg-red-600 text-white' },
  { name: 'Blau', cls: 'bg-blue-600 text-white' },
  { name: 'Grün', cls: 'bg-green-600 text-white' },
  { name: 'Gelb', cls: 'bg-yellow-400 text-slate-900' },
  { name: 'Lila', cls: 'bg-violet-600 text-white' },
  { name: 'Orange', cls: 'bg-orange-500 text-white' },
];

function makeTeams(players: Student[], n: number, balanced: boolean, mixGender: boolean, score: (s: Student) => number): Student[][] {
  let order = shuffle(players);
  if (balanced) order = order.sort((a, b) => score(a) - score(b)); // stabil → Zufall bei Gleichstand
  if (mixGender) order = [...order.filter((s) => s.gender === 'w'), ...order.filter((s) => s.gender !== 'w')];
  const teams: Student[][] = Array.from({ length: n }, () => []);
  // Schlangen-Verteilung: 1,2,3,3,2,1,… → gleich starke Teams
  order.forEach((s, i) => {
    const round = Math.floor(i / n);
    const pos = i % n;
    teams[round % 2 === 0 ? pos : n - 1 - pos].push(s);
  });
  // Startreihenfolge der Teams zufällig, damit Team Rot nicht immer den Besten bekommt
  return shuffle(teams);
}

export default function TeamsPage() {
  const { classes, cls, students, present, hasAttendance, data, setClass } = useToolClass();
  const [n, setN] = useState(2);
  const [balanced, setBalanced] = useState(false);
  const [mixGender, setMixGender] = useState(false);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [teams, setTeams] = useState<Student[][] | null>(null);
  const [showList, setShowList] = useState(false);

  const players = present.filter((s) => !excluded.has(s.id));
  const scores = useMemo(() => {
    const cats = Object.values(data.categories).filter((c) => c.classId === cls?.id);
    const grades = Object.values(data.grades).filter((g) => g.classId === cls?.id);
    const m: Record<string, number> = {};
    for (const s of students) m[s.id] = computeStudent(s.id, cats, grades).average ?? 3.5;
    return m;
  }, [data, cls, students]);

  if (!cls) return <Page title="Teams" back="/tools"><Empty title="Noch keine Klasse" /></Page>;

  return (
    <Page title="Teams" subtitle={`${cls.name} · ${players.length} Spieler`} back="/tools">
      <ClassChips classes={classes} value={cls.id} onChange={(id) => { setClass(id); setTeams(null); setExcluded(new Set()); }} />
      <Segmented className="mb-3" value={n} onChange={(v) => { setN(v); setTeams(null); }} options={[2, 3, 4, 5, 6].map((x) => ({ value: x, label: `${x} Teams` }))} />
      <div className="mb-3 grid grid-cols-2 gap-2">
        <Toggle on={balanced} onClick={() => setBalanced(!balanced)} label="Nach Leistung ausgleichen" />
        <Toggle on={mixGender} onClick={() => setMixGender(!mixGender)} label="Mädchen/Jungen mischen" />
      </div>
      <button className="mb-3 w-full text-left text-sm text-slate-500" onClick={() => setShowList(!showList)}>
        {hasAttendance ? 'Nur heute aktive Schüler (laut Anwesenheit)' : 'Heute noch keine Anwesenheit erfasst – alle Schüler'}
        {excluded.size > 0 && `, ${excluded.size} ausgeschlossen`} · <span className="text-brand">{showList ? 'ausblenden' : 'anpassen'}</span>
      </button>
      {showList && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {present.map((s) => (
            <button key={s.id} onClick={() => { const e = new Set(excluded); e.has(s.id) ? e.delete(s.id) : e.add(s.id); setExcluded(e); setTeams(null); }}
              className={cx('min-h-10 rounded-full px-3 text-sm', excluded.has(s.id) ? 'bg-slate-200 text-slate-400 line-through dark:bg-slate-800' : 'bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700')}>
              {s.firstName}
            </button>
          ))}
        </div>
      )}
      <Button big className="mb-5 w-full" disabled={players.length < n} onClick={() => setTeams(makeTeams(players, n, balanced, mixGender, (s) => scores[s.id]))}>
        <Shuffle /> {teams ? 'Neu mischen' : 'Teams bilden'}
      </Button>
      {teams && (
        <Section>
          <div className={cx('grid gap-3', n === 2 ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-3')}>
            {teams.map((t, i) => (
              <Card key={i} className="overflow-hidden">
                <div className={cx('px-4 py-2 text-lg font-bold', TEAM_STYLES[i].cls)}>{TEAM_STYLES[i].name} <span className="font-normal opacity-80">({t.length})</span></div>
                <ul className="px-4 py-2">
                  {t.map((s) => <li key={s.id} className="py-1 text-lg">{s.firstName} <span className="text-slate-400">{s.lastName[0] ?? ''}.</span></li>)}
                </ul>
              </Card>
            ))}
          </div>
        </Section>
      )}
    </Page>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className={cx('min-h-12 rounded-xl px-3 text-sm font-medium', on ? 'bg-brand text-white' : 'bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800')}>
      {on ? '✓ ' : ''}{label}
    </button>
  );
}
