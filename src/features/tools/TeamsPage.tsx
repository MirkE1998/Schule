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
  { name: 'Pink', cls: 'bg-pink-500 text-white' },
  { name: 'Türkis', cls: 'bg-teal-500 text-white' },
  { name: 'Schwarz', cls: 'bg-slate-900 text-white dark:bg-black' },
  { name: 'Weiß', cls: 'bg-white text-slate-900 ring-1 ring-inset ring-slate-200' },
  { name: 'Hellblau', cls: 'bg-sky-400 text-slate-900' },
  { name: 'Braun', cls: 'bg-amber-800 text-white' },
];
const styleOf = (i: number) => TEAM_STYLES[i] ?? { name: `Team ${i + 1}`, cls: 'bg-slate-500 text-white' };
const MAX_TEAMS = 12;

type GenderMode = 'any' | 'mixed' | 'separate';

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

/** Mädchen / Jungen getrennt; Schüler ohne Angabe (oder divers) kommen zur kleineren Gruppe. */
function splitByGender(players: Student[]) {
  const girls = players.filter((s) => s.gender === 'w');
  const boys = players.filter((s) => s.gender === 'm');
  const other = shuffle(players.filter((s) => s.gender !== 'w' && s.gender !== 'm'));
  for (const s of other) (girls.length <= boys.length ? girls : boys).push(s);
  return { girls, boys, otherCount: other.length };
}

interface Group { title?: string; teams: Student[][] }

export default function TeamsPage() {
  const { classes, cls, students, present, hasAttendance, data, setClass } = useToolClass();
  const [n, setN] = useState(2);
  const [nGirls, setNGirls] = useState(2);
  const [nBoys, setNBoys] = useState(2);
  const [balanced, setBalanced] = useState(false);
  const [genderMode, setGenderMode] = useState<GenderMode>('any');
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [showList, setShowList] = useState(false);

  const players = present.filter((s) => !excluded.has(s.id));
  const split = useMemo(() => splitByGender(players), [players.map((p) => p.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const scores = useMemo(() => {
    const cats = Object.values(data.categories).filter((c) => c.classId === cls?.id);
    const grades = Object.values(data.grades).filter((g) => g.classId === cls?.id);
    const m: Record<string, number> = {};
    for (const s of students) m[s.id] = computeStudent(s.id, cats, grades).average ?? 3.5;
    return m;
  }, [data, cls, students]);

  if (!cls) return <Page title="Teams" back="/tools"><Empty title="Noch keine Klasse" /></Page>;

  const reset = () => setGroups(null);
  const separate = genderMode === 'separate';
  const canBuild = separate
    ? (split.girls.length >= nGirls || nGirls === 0) && (split.boys.length >= nBoys || nBoys === 0) && nGirls + nBoys > 0
      && (nGirls > 0 || split.girls.length === 0) && (nBoys > 0 || split.boys.length === 0)
    : players.length >= n;

  function build() {
    const score = (s: Student) => scores[s.id];
    if (separate) {
      const g: Group[] = [];
      if (nGirls > 0) g.push({ title: `Mädchen (${split.girls.length})`, teams: makeTeams(split.girls, nGirls, balanced, false, score) });
      if (nBoys > 0) g.push({ title: `Jungen (${split.boys.length})`, teams: makeTeams(split.boys, nBoys, balanced, false, score) });
      setGroups(g);
    } else {
      setGroups([{ teams: makeTeams(players, n, balanced, genderMode === 'mixed', score) }]);
    }
  }

  let colorIndex = 0;
  return (
    <Page title="Teams" subtitle={`${cls.name} · ${players.length} Spieler`} back="/tools">
      <ClassChips classes={classes} value={cls.id} onChange={(id) => { setClass(id); reset(); setExcluded(new Set()); }} />

      <div className="mb-1 text-sm font-medium text-slate-500">Mädchen & Jungen</div>
      <Segmented<GenderMode> className="mb-3" value={genderMode} onChange={(v) => { setGenderMode(v); reset(); }} options={[
        { value: 'any', label: 'Egal' },
        { value: 'mixed', label: 'Gemischt' },
        { value: 'separate', label: 'Getrennt' },
      ]} />

      {separate ? (
        <div className="mb-3 grid grid-cols-2 gap-2">
          <Stepper label="Mädchen-Teams" hint={`${split.girls.length} Spielerinnen`} value={nGirls} min={0} max={Math.min(MAX_TEAMS, split.girls.length)} onChange={(v) => { setNGirls(v); reset(); }} />
          <Stepper label="Jungen-Teams" hint={`${split.boys.length} Spieler`} value={nBoys} min={0} max={Math.min(MAX_TEAMS, split.boys.length)} onChange={(v) => { setNBoys(v); reset(); }} />
          {split.otherCount > 0 && (
            <p className="col-span-2 text-xs text-slate-500">{split.otherCount} ohne Geschlechtsangabe → zur kleineren Gruppe (Angabe im Schülerprofil ergänzen).</p>
          )}
        </div>
      ) : (
        <Stepper className="mb-3" label="Anzahl Teams" value={n} min={2} max={Math.max(2, Math.min(MAX_TEAMS, players.length))}
          onChange={(v) => { setN(v); reset(); }}
          hint={players.length >= n ? `ca. ${Math.floor(players.length / n)}${players.length % n ? `–${Math.ceil(players.length / n)}` : ''} pro Team` : undefined} />
      )}

      <div className="mb-3">
        <Toggle on={balanced} onClick={() => { setBalanced(!balanced); reset(); }} label="Nach Leistung ausgleichen" />
      </div>
      <button className="mb-3 w-full text-left text-sm text-slate-500" onClick={() => setShowList(!showList)}>
        {hasAttendance ? 'Nur heute aktive Schüler (laut Anwesenheit)' : 'Heute noch keine Anwesenheit erfasst – alle Schüler'}
        {excluded.size > 0 && `, ${excluded.size} ausgeschlossen`} · <span className="text-brand">{showList ? 'ausblenden' : 'anpassen'}</span>
      </button>
      {showList && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {present.map((s) => (
            <button key={s.id} onClick={() => { const e = new Set(excluded); e.has(s.id) ? e.delete(s.id) : e.add(s.id); setExcluded(e); reset(); }}
              className={cx('min-h-10 rounded-full px-3 text-sm', excluded.has(s.id) ? 'bg-slate-200 text-slate-400 line-through dark:bg-slate-800' : 'bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700')}>
              {s.firstName}
            </button>
          ))}
        </div>
      )}
      <Button big className="mb-5 w-full" disabled={!canBuild} onClick={build}>
        <Shuffle /> {groups ? 'Neu mischen' : 'Teams bilden'}
      </Button>
      {groups && groups.map((g, gi) => (
        <Section key={gi} title={g.title}>
          <div className={cx('grid gap-3', g.teams.length === 2 ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-3')}>
            {g.teams.map((t, i) => {
              const st = styleOf(colorIndex++);
              return (
                <Card key={i} className="overflow-hidden">
                  <div className={cx('px-4 py-2 text-lg font-bold', st.cls)}>{st.name} <span className="font-normal opacity-80">({t.length})</span></div>
                  <ul className="px-4 py-2">
                    {t.map((s) => <li key={s.id} className="py-1 text-lg">{s.firstName} <span className="text-slate-400">{s.lastName[0] ?? ''}.</span></li>)}
                  </ul>
                </Card>
              );
            })}
          </div>
        </Section>
      ))}
    </Page>
  );
}

function Stepper({ label, value, min, max, onChange, hint, className }: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void; hint?: string; className?: string;
}) {
  const btn = 'flex h-12 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-2xl font-bold active:bg-slate-200 disabled:opacity-30 dark:bg-slate-800';
  return (
    <div className={cx('rounded-xl bg-white p-2 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800', className)}>
      <div className="flex items-center gap-2">
        <button className={btn} aria-label={`${label} weniger`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
        <div className="min-w-0 flex-1 text-center">
          <div className="text-2xl font-bold tabular-nums leading-tight">{value}</div>
          <div className="text-xs leading-tight text-slate-500">{label}</div>
        </div>
        <button className={btn} aria-label={`${label} mehr`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
      </div>
      {hint && <div className="mt-1 text-center text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className={cx('min-h-12 w-full rounded-xl px-3 text-sm font-medium', on ? 'bg-brand text-white' : 'bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800')}>
      {on ? '✓ ' : ''}{label}
    </button>
  );
}
