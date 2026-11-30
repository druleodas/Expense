import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ChartColumn, House, List, Plus, UserRound } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { UiProvider, useUi } from '../context/UiContext';
import { useReminders } from '../hooks/useReminders';
import AddSpendSheet from './AddSpendSheet';
import IncentiveSheet from './IncentiveSheet';
import FullScreenLoader from './FullScreenLoader';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

const NAV = [
  { to: '/app', label: 'Home', icon: House, end: true },
  { to: '/app/expenses', label: 'Expenses', icon: List },
  { to: '/app/reports', label: 'Reports', icon: ChartColumn },
  { to: '/app/profile', label: 'Profile', icon: UserRound },
];

function Shell({ onAdd }) {
  const { ready, error, settings, savePrefs } = useData();
  const { theme, setTheme } = useTheme();
  const { toast } = useUi();
  const applied = useRef(false);
  useReminders(settings, toast);

  // Saved theme wins on first load; later changes are saved back.
  useEffect(() => {
    if (!ready) return;
    if (!applied.current) { applied.current = true; if (settings.theme !== theme) setTheme(settings.theme); return; }
    if (settings.theme !== theme) savePrefs({ theme }).catch(() => {});
  }, [ready, theme, settings.theme, setTheme, savePrefs]);

  if (error) return <main className="grid min-h-dvh place-content-center px-6 text-center"><p role="alert">{error}</p></main>;
  if (!ready) return <FullScreenLoader />;

  const link = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium';
  return (
    <div className="mx-auto min-h-dvh max-w-xl px-5 pb-32 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between py-2"><Logo /><ThemeToggle /></header>
      <main className="mt-4"><Outlet /></main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-paper/10 dark:bg-ink/95">
        <div className="mx-auto flex max-w-xl items-center px-2">
          {NAV.slice(0, 2).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `${link} ${isActive ? 'text-ink dark:text-paper' : 'text-ink/55 dark:text-paper/55'}`}><Icon size={22} />{label}</NavLink>
          ))}
          <button type="button" onClick={onAdd} aria-label="Add spend" className="-mt-6 grid h-16 w-16 shrink-0 place-items-center rounded-full bg-spend text-white shadow-lg"><Plus size={30} /></button>
          {NAV.slice(2).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `${link} ${isActive ? 'text-ink dark:text-paper' : 'text-ink/55 dark:text-paper/55'}`}><Icon size={22} />{label}</NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

export default function AppLayout() {
  const [addOpen, setAddOpen] = useState(false);
  const [incMonth, setIncMonth] = useState(null);
  const openAdd = useCallback(() => setAddOpen(true), []);
  const openIncentive = useCallback((m) => setIncMonth(m), []);
  return (
    <UiProvider openAdd={openAdd} openIncentive={openIncentive}>
      <Shell onAdd={openAdd} />
      <AddSpendSheet open={addOpen} onClose={() => setAddOpen(false)} />
      <IncentiveSheet open={!!incMonth} month={incMonth || ''} onClose={() => setIncMonth(null)} />
    </UiProvider>
  );
}
