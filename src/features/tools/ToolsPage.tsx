import { Link } from 'react-router-dom';
import { BookUser, Dices, Repeat, Ruler, Timer, UsersRound } from 'lucide-react';
import { Page } from '../../components/ui';

const tools = [
  { to: '/tools/teams', label: 'Teams', text: '2–6 Teams aus Anwesenden', icon: UsersRound },
  { to: '/tools/zufall', label: 'Zufall', text: 'Schüler zufällig ziehen', icon: Dices },
  { to: '/tools/zirkel', label: 'Zirkeltimer', text: 'Belastung / Pause', icon: Repeat },
  { to: '/tools/stoppuhr', label: 'Stoppuhr', text: 'mit Runden', icon: Timer },
  { to: '/tools/namen', label: 'Namen lernen', text: 'Karteikarten mit Fotos', icon: BookUser },
  { to: '/disziplinen', label: 'Disziplinen', text: 'Notentabellen', icon: Ruler },
];

export default function ToolsPage() {
  return (
    <Page title="Tools">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tools.map(({ to, label, text, icon: Icon }) => (
          <Link key={to} to={to} className="flex min-h-32 flex-col justify-between rounded-2xl bg-white p-4 ring-1 ring-slate-200 active:bg-slate-100 dark:bg-slate-900 dark:ring-slate-800 dark:active:bg-slate-800">
            <Icon size={32} className="text-brand" />
            <div>
              <div className="text-lg font-semibold">{label}</div>
              <div className="text-sm text-slate-500">{text}</div>
            </div>
          </Link>
        ))}
      </div>
    </Page>
  );
}
