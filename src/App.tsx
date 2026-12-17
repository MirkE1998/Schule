import { useEffect, useRef } from 'react';
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { BookOpen, Settings, Sun, Timer, Users } from 'lucide-react';
import { useStore } from './db/store';
import { useAutoLock } from './hooks/useAutoLock';
import LockScreen from './features/lock/LockScreen';
import SetupScreen from './features/lock/SetupScreen';
import SettingsPage from './features/settings/SettingsPage';
import { Page } from './components/ui';
import ClassesPage from './features/classes/ClassesPage';
import ClassPage from './features/classes/ClassPage';
import StudentPage from './features/classes/StudentPage';
import LessonPage from './features/attendance/LessonPage';
import QuickGradePage from './features/grades/QuickGradePage';
import DisciplinesPage from './features/performance/DisciplinesPage';
import DisciplinePage from './features/performance/DisciplinePage';
import MeasurePage from './features/performance/MeasurePage';
import TimetablePage from './features/timetable/TimetablePage';
import TodayPage from './features/today/TodayPage';
import ToolsPage from './features/tools/ToolsPage';
import TeamsPage from './features/tools/TeamsPage';
import RandomPage from './features/tools/RandomPage';
import CircuitTimerPage from './features/tools/CircuitTimerPage';
import StopwatchPage from './features/tools/StopwatchPage';
import FlashcardsPage from './features/flashcards/FlashcardsPage';
import { runMigrations } from './db/migrations';
import AttendanceListPage from './features/attendance/AttendanceListPage';
import PrintPage from './features/export/PrintPage';
import PlanningPage from './features/planning/PlanningPage';
import TopicPage from './features/planning/TopicPage';
import PlanPage from './features/planning/PlanPage';

const tabs = [
  { to: '/', label: 'Heute', icon: Sun },
  { to: '/klassen', label: 'Klassen', icon: Users },
  { to: '/planung', label: 'Planung', icon: BookOpen },
  { to: '/tools', label: 'Tools', icon: Timer },
  { to: '/einstellungen', label: 'Einstellungen', icon: Settings },
];

function Soon({ title }: { title: string }) {
  return <Page title={title}><p className="text-slate-500">Kommt im nächsten Schritt.</p></Page>;
}

function Shell() {
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useEffect(() => { main.current?.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="flex h-full flex-col print:block print:h-auto">
      <main ref={main} className="flex-1 overflow-y-auto pt-safe print:overflow-visible">
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/stundenplan" element={<TimetablePage />} />
          <Route path="/klassen" element={<ClassesPage />} />
          <Route path="/klassen/:classId" element={<ClassPage />} />
          <Route path="/klassen/:classId/schueler/:studentId" element={<StudentPage />} />
          <Route path="/klassen/:classId/stunde/:lessonId" element={<LessonPage />} />
          <Route path="/klassen/:classId/schnellbewertung" element={<QuickGradePage />} />
          <Route path="/klassen/:classId/druck" element={<PrintPage />} />
          <Route path="/klassen/:classId/messen/:disciplineId" element={<MeasurePage />} />
          <Route path="/anwesenheit" element={<AttendanceListPage />} />
          <Route path="/disziplinen" element={<DisciplinesPage />} />
          <Route path="/disziplinen/:disciplineId" element={<DisciplinePage />} />
          <Route path="/planung" element={<PlanningPage />} />
          <Route path="/planung/:topicId" element={<TopicPage />} />
          <Route path="/planung/:topicId/stunde/:planId" element={<PlanPage />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/tools/teams" element={<TeamsPage />} />
          <Route path="/tools/zufall" element={<RandomPage />} />
          <Route path="/tools/zirkel" element={<CircuitTimerPage />} />
          <Route path="/tools/stoppuhr" element={<StopwatchPage />} />
          <Route path="/tools/namen" element={<FlashcardsPage />} />
          <Route path="/einstellungen" element={<SettingsPage />} />
          <Route path="*" element={<Soon title="Nicht gefunden" />} />
        </Routes>
      </main>
      <nav className="grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur print:hidden dark:border-slate-800 dark:bg-slate-900/95">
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
  useEffect(() => { if (status === 'unlocked') void runMigrations(); }, [status]);
  if (status === 'loading') return null;
  if (status === 'setup') return <SetupScreen />;
  if (status === 'locked') return <LockScreen />;
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
