import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { Settings, Sun, Timer, Users } from 'lucide-react';
import { useStore } from './db/store';
import { useAutoLock } from './hooks/useAutoLock';
import LockScreen from './features/lock/LockScreen';
import SetupScreen from './features/lock/SetupScreen';
import SettingsPage from './features/settings/SettingsPage';
import { Page } from './components/ui';

const tabs = [
  { to: '/', label: 'Heute', icon: Sun },
  { to: '/klassen', label: 'Klassen', icon: Users },
  { to: '/tools', label: 'Tools', icon: Timer },
  { to: '/einstellungen', label: 'Einstellungen', icon: Settings },
];

function Soon({ title }: { title: string }) {
  return <Page title={title}><p className="text-slate-500">Kommt im nächsten Schritt.</p></Page>;
}

function Shell() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 overflow-y-auto pt-safe print:overflow-visible">
        <Routes>
          <Route path="/" element={<Soon title="Heute" />} />
          <Route path="/klassen" element={<Soon title="Klassen" />} />
          <Route path="/tools" element={<Soon title="Tools" />} />
          <Route path="/einstellungen" element={<SettingsPage />} />
          <Route path="*" element={<Soon title="Nicht gefunden" />} />
        </Routes>
      </main>
      <nav className="grid grid-cols-4 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur print:hidden dark:border-slate-800 dark:bg-slate-900/95">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${isActive ? 'text-brand' : 'text-slate-500'}`
            }
          >
            <Icon size={24} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  const status = useStore((s) => s.status);
  useAutoLock(status === 'unlocked');
  if (status === 'loading') return null;
  if (status === 'setup') return <SetupScreen />;
  if (status === 'locked') return <LockScreen />;
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
