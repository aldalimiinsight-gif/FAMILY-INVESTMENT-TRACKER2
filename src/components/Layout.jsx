import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Upload,
  TrendingUp,
  LineChart,
  Building2,
  Briefcase,
  Users,
  FileText,
  Settings,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { classNames } from '../lib/format.js';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/upload', label: 'Upload Data', icon: Upload },
  { to: '/stocks', label: 'Stocks', icon: TrendingUp },
  { to: '/analysis', label: 'Stock Analysis', icon: LineChart },
  { to: '/real-estate', label: 'Real Estate', icon: Building2 },
  { to: '/private-business', label: 'Private Business', icon: Briefcase },
  { to: '/family', label: 'Family Equity', icon: Users },
  { to: '/summary', label: 'Summary Report', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const theme = useStore((s) => s.settings.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const location = useLocation();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('foid:theme', theme);
    } catch {}
  }, [theme]);

  return (
    <div
      className={classNames(
        'min-h-screen w-full',
        theme === 'dark'
          ? 'bg-slate-950 bg-mesh-dark'
          : 'bg-slate-50 bg-mesh-light'
      )}
    >
      <div className="flex min-h-screen">
        <aside className="hidden lg:flex w-72 flex-col border-r border-slate-200/70 dark:border-slate-800/70 bg-white/70 dark:bg-slate-900/60 backdrop-blur sticky top-0 h-screen">
          <div className="px-6 pt-6 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center text-white shadow-soft">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-base font-bold leading-tight">
                  Family Office
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Investment Dashboard
                </div>
              </div>
            </div>
          </div>
          <nav className="flex-1 px-3 pb-4 space-y-1">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  classNames(
                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                    isActive
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  )
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="px-4 py-4 border-t border-slate-200/70 dark:border-slate-800/70">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Local-first · data stays in your browser
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <header className="sticky top-0 z-20 border-b border-slate-200/70 dark:border-slate-800/70 bg-white/70 dark:bg-slate-950/70 backdrop-blur">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-8 py-3">
              <div className="lg:hidden flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center text-white">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div className="font-display font-semibold">Family Office</div>
              </div>
              <div className="hidden lg:block">
                <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {NAV.find((n) =>
                    n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)
                  )?.label || 'Dashboard'}
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleTheme}
                  className="btn-ghost h-9 w-9 p-0"
                  aria-label="Toggle theme"
                  title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <div className="lg:hidden flex gap-1 overflow-x-auto px-2 pb-2 scrollbar-thin">
              {NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    classNames(
                      'shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition',
                      isActive
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </NavLink>
              ))}
            </div>
          </header>
          <div className="px-4 sm:px-8 py-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
