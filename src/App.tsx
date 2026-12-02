import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';

const tabs = [
  { to: '/', label: 'Heute', icon: '☀︎' },
  { to: '/klassen', label: 'Klassen', icon: '◎' },
  { to: '/tools', label: 'Tools', icon: '⏱' },
  { to: '/einstellungen', label: 'Einstellungen', icon: '⚙︎' },
];

function Placeholder({ title }: { title: string }) {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-slate-500">Wird im nächsten Schritt gebaut.</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex h-full flex-col pt-safe">
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Placeholder title="Heute" />} />
            <Route path="/klassen" element={<Placeholder title="Klassen" />} />
            <Route path="/tools" element={<Placeholder title="Tools" />} />
            <Route path="/einstellungen" element={<Placeholder title="Einstellungen" />} />
          </Routes>
        </main>
        <nav className="grid grid-cols-4 border-t border-slate-200 bg-white pb-safe dark:border-slate-800 dark:bg-slate-900">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.to === '/'}
              className={({ isActive }) =>
                `flex min-h-touch flex-col items-center justify-center py-2 text-xs ${
                  isActive ? 'text-brand' : 'text-slate-500'
                }`
              }
            >
              <span className="text-xl leading-none">{t.icon}</span>
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </BrowserRouter>
  );
}
