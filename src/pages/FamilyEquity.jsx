import { useMemo } from 'react';
import { Users } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { useStore } from '../store/useStore.js';
import { memberBreakdown, portfolioTotals } from '../lib/family.js';
import {
  fmtMoney,
  fmtPct,
  fmtSignedMoney,
  fmtSignedPct,
  classNames,
} from '../lib/format.js';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';

const PALETTE = ['#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#ec4899', '#14b8a6', '#84cc16', '#a855f7'];

export default function FamilyEquity() {
  const state = useStore();
  const settings = state.settings;
  const members = useMemo(
    () => memberBreakdown(state, state.priceCache, settings),
    [state, state.priceCache, settings]
  );
  const totals = useMemo(
    () => portfolioTotals(state, state.priceCache, settings),
    [state, state.priceCache, settings]
  );

  if (state.contributions.length === 0) {
    return (
      <>
        <PageHeader
          title="Family Equity"
          subtitle="Each member's ownership share is calculated from cumulative monthly contributions."
        />
        <EmptyState
          icon={Users}
          title="No contributions yet"
          description="Upload contributions data or add deposits manually to begin tracking ownership."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Family Equity"
        subtitle="Each member's ownership = their contributions ÷ total contributions, applied to current portfolio value."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <div className="card card-pad xl:col-span-2">
          <h3 className="section-title">Net worth per member</h3>
          <p className="text-sm muted">All values in {settings.baseCurrency}.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th className="text-right">Contributed</th>
                  <th className="text-right">Ownership</th>
                  <th className="text-right">Net worth</th>
                  <th className="text-right">Stocks share</th>
                  <th className="text-right">Real estate</th>
                  <th className="text-right">Private biz</th>
                  <th className="text-right">Cash</th>
                  <th className="text-right">P/L</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m, i) => (
                  <tr key={m.member}>
                    <td>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-7 w-7 rounded-full flex items-center justify-center text-white text-xs font-semibold"
                          style={{ background: PALETTE[i % PALETTE.length] }}
                        >
                          {initials(m.member)}
                        </span>
                        <span className="font-medium">{m.member}</span>
                      </div>
                    </td>
                    <td className="text-right num">{fmtMoney(m.totalContributed, settings.baseCurrency)}</td>
                    <td className="text-right num font-semibold">{fmtPct(m.ownershipPct)}</td>
                    <td className="text-right num font-semibold">{fmtMoney(m.netWorth, settings.baseCurrency)}</td>
                    <td className="text-right num">{fmtMoney(m.stocksShare, settings.baseCurrency)}</td>
                    <td className="text-right num">{fmtMoney(m.realEstateShare, settings.baseCurrency)}</td>
                    <td className="text-right num">{fmtMoney(m.privateBusinessShare, settings.baseCurrency)}</td>
                    <td className="text-right num">{fmtMoney(m.cashShare, settings.baseCurrency)}</td>
                    <td className="text-right num">
                      <span className={classNames(
                        m.pl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      )}>
                        {fmtSignedMoney(m.pl, settings.baseCurrency)}
                        <div className="text-xs">{fmtSignedPct(m.totalContributed > 0 ? (m.pl / m.totalContributed) * 100 : 0)}</div>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 dark:border-slate-800">
                  <td className="px-4 py-3 font-semibold">Total</td>
                  <td className="px-4 py-3 text-right num font-semibold">{fmtMoney(totals.totalContributions, settings.baseCurrency)}</td>
                  <td className="px-4 py-3 text-right num font-semibold">100.0%</td>
                  <td className="px-4 py-3 text-right num font-semibold">{fmtMoney(totals.totalValue, settings.baseCurrency)}</td>
                  <td className="px-4 py-3 text-right num">{fmtMoney(totals.stocksValue, settings.baseCurrency)}</td>
                  <td className="px-4 py-3 text-right num">{fmtMoney(totals.realEstateValue, settings.baseCurrency)}</td>
                  <td className="px-4 py-3 text-right num">{fmtMoney(totals.privateBusinessValue, settings.baseCurrency)}</td>
                  <td className="px-4 py-3 text-right num">{fmtMoney(totals.cash, settings.baseCurrency)}</td>
                  <td className="px-4 py-3 text-right num font-semibold">{fmtSignedMoney(totals.totalPL, settings.baseCurrency)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="card card-pad">
          <h3 className="section-title">Ownership split</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={members}
                dataKey="ownershipPct"
                nameKey="member"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                stroke="none"
              >
                {members.map((m, i) => (
                  <Cell key={m.member} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v, name) => [`${Number(v).toFixed(1)}%`, name]}
              />
              <Legend verticalAlign="bottom" iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card card-pad">
        <h3 className="section-title">Contribution history</h3>
        <p className="text-sm muted">Every monthly deposit on file.</p>
        <div className="mt-3 overflow-x-auto max-h-[480px] overflow-y-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Member</th>
                <th>Currency</th>
                <th className="text-right">Amount</th>
                <th className="text-right">In {settings.baseCurrency}</th>
              </tr>
            </thead>
            <tbody>
              {[...state.contributions]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((c) => (
                  <tr key={c.id}>
                    <td className="num">{c.date}</td>
                    <td>{c.member}</td>
                    <td>{c.currency || 'USD'}</td>
                    <td className="text-right num">{fmtMoney(c.amount, c.currency || 'USD')}</td>
                    <td className="text-right num font-medium">
                      {fmtMoney(toBase(c, settings), settings.baseCurrency)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function initials(name) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function toBase(c, settings) {
  const cur = c.currency || 'USD';
  if (cur === settings.baseCurrency) return c.amount;
  const fxFrom = settings.fxToBase[cur];
  const fxBase = settings.fxToBase[settings.baseCurrency];
  if (!fxFrom || !fxBase) return c.amount;
  return (c.amount * fxFrom) / fxBase;
}
