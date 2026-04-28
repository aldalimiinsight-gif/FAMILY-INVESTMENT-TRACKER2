import { TrendingDown, TrendingUp } from 'lucide-react';
import { classNames, fmtMoney, fmtSignedPct } from '../lib/format.js';

export default function StatCard({
  title,
  value,
  currency = 'USD',
  delta,
  deltaPct,
  hint,
  icon: Icon,
  accent = 'emerald',
}) {
  const positive = (delta ?? 0) >= 0;
  return (
    <div className="card card-pad relative overflow-hidden">
      <div
        className={classNames(
          'absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-20 blur-2xl',
          accent === 'emerald' && 'bg-emerald-400',
          accent === 'sky' && 'bg-sky-400',
          accent === 'amber' && 'bg-amber-400',
          accent === 'indigo' && 'bg-indigo-400',
          accent === 'rose' && 'bg-rose-400'
        )}
      />
      <div className="flex items-start justify-between gap-3 relative">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {title}
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white num">
            {typeof value === 'number' ? fmtMoney(value, currency) : value}
          </div>
          {(delta != null || deltaPct != null) && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              <span
                className={classNames(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                  positive
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300'
                )}
              >
                {positive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {deltaPct != null ? fmtSignedPct(deltaPct) : fmtMoney(delta, currency)}
              </span>
              {hint && <span className="text-xs muted">{hint}</span>}
            </div>
          )}
        </div>
        {Icon && (
          <div className="h-10 w-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
