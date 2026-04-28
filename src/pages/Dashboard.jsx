import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  PiggyBank,
  TrendingUp,
  Banknote,
  Building2,
  Briefcase,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import {
  portfolioTotals,
  stocksWithPrices,
  monthlyTimeline,
} from '../lib/family.js';
import {
  fmtMoney,
  fmtPct,
  fmtSignedMoney,
  fmtSignedPct,
  classNames,
} from '../lib/format.js';
import StatCard from '../components/StatCard.jsx';
import { AllocationPie, GrowthArea, MonthlyBars } from '../components/Charts.jsx';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { refreshPrices } from '../lib/prices.js';
import { useState } from 'react';

export default function Dashboard() {
  const state = useStore();
  const settings = state.settings;
  const totals = useMemo(
    () => portfolioTotals(state, state.priceCache, settings),
    [state.contributions, state.stocks, state.realEstate, state.privateBusiness, state.priceCache, settings]
  );
  const stocks = useMemo(
    () => stocksWithPrices(state.stocks, state.priceCache, settings),
    [state.stocks, state.priceCache, settings]
  );
  const timeline = useMemo(() => monthlyTimeline(state, settings), [
    state.contributions,
    settings,
  ]);

  const allocation = [
    { name: 'Stocks', value: totals.stocksValue },
    { name: 'Real Estate', value: totals.realEstateValue },
    { name: 'Private Business', value: totals.privateBusinessValue },
    { name: 'Cash / Uninvested', value: totals.cash },
  ];

  const topMovers = [...stocks]
    .sort((a, b) => b.unrealizedPLPct - a.unrealizedPLPct)
    .slice(0, 4);

  const alertThreshold = Number(settings.alertProfitPct) || 30;
  const alertedStocks = stocks.filter((s) => s.unrealizedPLPct >= alertThreshold);

  const isEmpty =
    state.contributions.length === 0 &&
    state.stocks.length === 0 &&
    state.realEstate.length === 0 &&
    state.privateBusiness.length === 0;

  const [refreshing, setRefreshing] = useState(false);
  const setPrices = useStore((s) => s.setPrices);

  async function handleRefresh() {
    setRefreshing(true);
    await refreshPrices(stocks, setPrices);
    setRefreshing(false);
  }

  if (isEmpty) {
    return (
      <>
        <PageHeader
          title="Welcome"
          subtitle="Your private, local-first family wealth dashboard. Upload your monthly file or load the demo data to explore."
        />
        <EmptyState
          title="Let's get started"
          description="Upload an Excel/CSV file with sheets for contributions, stocks, real estate, and private business — or load sample data from Settings."
          actionLabel="Upload Data"
          actionTo="/upload"
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Portfolio Overview"
        subtitle="A snapshot of family wealth across stocks, real estate, and private businesses."
        actions={
          <button onClick={handleRefresh} disabled={refreshing} className="btn-secondary">
            <RefreshCw className={classNames('h-4 w-4', refreshing && 'animate-spin')} />
            {refreshing ? 'Refreshing…' : 'Refresh prices'}
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Portfolio Value"
          value={totals.totalValue}
          currency={settings.baseCurrency}
          deltaPct={totals.totalPLPct}
          hint={fmtSignedMoney(totals.totalPL, settings.baseCurrency)}
          icon={Wallet}
          accent="emerald"
        />
        <StatCard
          title="Total Contributions"
          value={totals.totalContributions}
          currency={settings.baseCurrency}
          icon={PiggyBank}
          accent="sky"
        />
        <StatCard
          title="Stocks Market Value"
          value={totals.stocksValue}
          currency={settings.baseCurrency}
          deltaPct={
            totals.stocksCost > 0
              ? ((totals.stocksValue - totals.stocksCost) / totals.stocksCost) * 100
              : 0
          }
          icon={TrendingUp}
          accent="indigo"
        />
        <StatCard
          title="Cash / Uninvested"
          value={totals.cash}
          currency={settings.baseCurrency}
          icon={Banknote}
          accent="amber"
          hint={`${fmtPct(
            totals.totalValue > 0 ? (totals.cash / totals.totalValue) * 100 : 0
          )} of total`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-6">
        <div className="card card-pad xl:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="section-title">Cumulative deposits</h3>
              <p className="text-sm muted">All family contributions over time, in {settings.baseCurrency}.</p>
            </div>
          </div>
          <GrowthArea data={timeline} currency={settings.baseCurrency} />
        </div>
        <div className="card card-pad">
          <h3 className="section-title">Asset allocation</h3>
          <p className="text-sm muted mb-2">By current market value.</p>
          <AllocationPie data={allocation} currency={settings.baseCurrency} />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-6">
        <div className="card card-pad xl:col-span-2">
          <h3 className="section-title">Monthly deposits</h3>
          <p className="text-sm muted mb-2">Deposits per month from all family members.</p>
          <MonthlyBars data={timeline} currency={settings.baseCurrency} />
        </div>
        <div className="card card-pad">
          <h3 className="section-title">Asset breakdown</h3>
          <ul className="mt-3 space-y-2">
            <BreakdownRow icon={TrendingUp} label="Stocks" value={totals.stocksValue} cost={totals.stocksCost} currency={settings.baseCurrency} />
            <BreakdownRow icon={Building2} label="Real Estate" value={totals.realEstateValue} cost={totals.realEstateCost} currency={settings.baseCurrency} />
            <BreakdownRow icon={Briefcase} label="Private Business" value={totals.privateBusinessValue} cost={totals.privateBusinessCost} currency={settings.baseCurrency} />
            <BreakdownRow icon={Banknote} label="Cash" value={totals.cash} cost={totals.cash} currency={settings.baseCurrency} />
          </ul>
        </div>
      </div>

      {alertedStocks.length > 0 && (
        <div className="card card-pad mt-6 border-amber-300/60 dark:border-amber-500/30">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h3 className="section-title">Profit alerts</h3>
              <p className="text-sm muted">
                {alertedStocks.length} position{alertedStocks.length === 1 ? '' : 's'} hit the
                {' '}+{alertThreshold}% threshold. Consider reviewing.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {alertedStocks.map((s) => (
                  <span key={`${s.market}:${s.ticker}`} className="chip-amber">
                    {s.market}:{s.ticker} · {fmtSignedPct(s.unrealizedPLPct)}
                  </span>
                ))}
              </div>
              <Link to="/stocks" className="mt-3 inline-block text-sm font-medium text-brand-600 dark:text-brand-300">
                Review stocks →
              </Link>
            </div>
          </div>
        </div>
      )}

      {topMovers.length > 0 && (
        <div className="card mt-6 overflow-hidden">
          <div className="flex items-center justify-between p-5 sm:p-6 pb-3">
            <div>
              <h3 className="section-title">Top movers</h3>
              <p className="text-sm muted">Best performing positions by unrealized %.</p>
            </div>
            <Link to="/stocks" className="text-sm font-medium text-brand-600 dark:text-brand-300">
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Avg cost</th>
                  <th className="text-right">Current</th>
                  <th className="text-right">Market value</th>
                  <th className="text-right">Unrealized P/L</th>
                </tr>
              </thead>
              <tbody>
                {topMovers.map((s) => (
                  <tr key={`${s.market}:${s.ticker}`}>
                    <td>
                      <div className="font-medium">{s.ticker}</div>
                      <div className="text-xs muted">{s.market} · {s.name}</div>
                    </td>
                    <td className="text-right num">{s.quantity.toLocaleString()}</td>
                    <td className="text-right num">{fmtMoney(s.avgCost, s.currency)}</td>
                    <td className="text-right num">
                      {fmtMoney(s.currentPrice, s.currency)}
                      {s.priceStale && <span className="ml-1 text-[10px] muted">stale</span>}
                    </td>
                    <td className="text-right num">{fmtMoney(s.marketValue, settings.baseCurrency)}</td>
                    <td className="text-right num">
                      <span className={classNames(
                        'font-medium',
                        s.unrealizedPL >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      )}>
                        {fmtSignedMoney(s.unrealizedPL, settings.baseCurrency)} · {fmtSignedPct(s.unrealizedPLPct)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

function BreakdownRow({ icon: Icon, label, value, cost, currency }) {
  const pl = value - cost;
  const pct = cost > 0 ? (pl / cost) * 100 : 0;
  return (
    <li className="flex items-center justify-between gap-3 py-1.5">
      <span className="inline-flex items-center gap-2.5 text-sm">
        <span className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
          <Icon className="h-4 w-4" />
        </span>
        <span className="font-medium">{label}</span>
      </span>
      <div className="text-right">
        <div className="text-sm font-semibold num">{fmtMoney(value, currency)}</div>
        {label !== 'Cash' && (
          <div className={classNames('text-xs num', pl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>
            {fmtSignedPct(pct)}
          </div>
        )}
      </div>
    </li>
  );
}
