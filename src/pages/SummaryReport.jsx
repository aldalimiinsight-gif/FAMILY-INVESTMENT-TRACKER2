import { useMemo } from 'react';
import { Printer, FileText } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import {
  portfolioTotals,
  stocksWithPrices,
  memberBreakdown,
} from '../lib/family.js';
import {
  fmtMoney,
  fmtPct,
  fmtSignedMoney,
  fmtSignedPct,
} from '../lib/format.js';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { AllocationPie } from '../components/Charts.jsx';

export default function SummaryReport() {
  const state = useStore();
  const settings = state.settings;
  const totals = useMemo(
    () => portfolioTotals(state, state.priceCache, settings),
    [state, state.priceCache, settings]
  );
  const stocks = useMemo(
    () => stocksWithPrices(state.stocks, state.priceCache, settings),
    [state.stocks, state.priceCache, settings]
  );
  const members = useMemo(
    () => memberBreakdown(state, state.priceCache, settings),
    [state, state.priceCache, settings]
  );

  const isEmpty =
    state.contributions.length === 0 &&
    state.stocks.length === 0 &&
    state.realEstate.length === 0 &&
    state.privateBusiness.length === 0;

  if (isEmpty) {
    return (
      <>
        <PageHeader title="Executive Summary" subtitle="One-page report you can print or share." />
        <EmptyState icon={FileText} />
      </>
    );
  }

  const top = [...stocks].sort(
    (a, b) => b.unrealizedPL - a.unrealizedPL
  )[0];

  const allocation = [
    { name: 'Stocks', value: totals.stocksValue },
    { name: 'Real Estate', value: totals.realEstateValue },
    { name: 'Private Business', value: totals.privateBusinessValue },
    { name: 'Cash / Uninvested', value: totals.cash },
  ];

  return (
    <>
      <PageHeader
        title="Executive Summary"
        subtitle="A plain-language, one-page snapshot of family wealth — easy to share."
        actions={
          <button onClick={() => window.print()} className="btn-primary no-print">
            <Printer className="h-4 w-4" /> Print / Save as PDF
          </button>
        }
      />

      <article className="card card-pad print:shadow-none print:border-0">
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <div className="font-display text-2xl font-bold">Family Office — Monthly Update</div>
            <div className="text-sm muted">Generated {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wide muted">Total Portfolio</div>
            <div className="font-display text-2xl font-bold">{fmtMoney(totals.totalValue, settings.baseCurrency)}</div>
            <div className={totals.totalPL >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
              {fmtSignedMoney(totals.totalPL, settings.baseCurrency)} ({fmtSignedPct(totals.totalPLPct)})
            </div>
          </div>
        </header>

        <section className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold">The Big Picture</h3>
              <p className="text-sm leading-relaxed mt-1">
                The family fund currently holds approximately{' '}
                <strong>{fmtMoney(totals.totalValue, settings.baseCurrency)}</strong>, made up of{' '}
                <strong>{fmtMoney(totals.stocksValue, settings.baseCurrency)}</strong> in stocks (
                {fmtPct(pct(totals.stocksValue, totals.totalValue))}),{' '}
                <strong>{fmtMoney(totals.realEstateValue, settings.baseCurrency)}</strong> in real estate (
                {fmtPct(pct(totals.realEstateValue, totals.totalValue))}),{' '}
                <strong>{fmtMoney(totals.privateBusinessValue, settings.baseCurrency)}</strong> in private business (
                {fmtPct(pct(totals.privateBusinessValue, totals.totalValue))}), and{' '}
                <strong>{fmtMoney(totals.cash, settings.baseCurrency)}</strong> in cash (
                {fmtPct(pct(totals.cash, totals.totalValue))}). Across all members, total contributions to date are{' '}
                <strong>{fmtMoney(totals.totalContributions, settings.baseCurrency)}</strong>, and the fund is{' '}
                <strong className={totals.totalPL >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                  {totals.totalPL >= 0 ? 'up' : 'down'} {fmtMoney(Math.abs(totals.totalPL), settings.baseCurrency)}
                </strong>{' '}
                ({fmtSignedPct(totals.totalPLPct)}).
              </p>
            </div>

            {top && (
              <div>
                <h3 className="font-display text-lg font-semibold">Top performing asset</h3>
                <p className="text-sm leading-relaxed mt-1">
                  Our best stock so far is <strong>{top.name} ({top.market}:{top.ticker})</strong>, currently
                  valued at <strong>{fmtMoney(top.marketValue, settings.baseCurrency)}</strong>{' '}
                  with an unrealized gain of{' '}
                  <strong className={top.unrealizedPL >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                    {fmtSignedMoney(top.unrealizedPL, settings.baseCurrency)} ({fmtSignedPct(top.unrealizedPLPct)})
                  </strong>.
                </p>
              </div>
            )}

            <div>
              <h3 className="font-display text-lg font-semibold">What you own</h3>
              <p className="text-sm muted">Each family member's slice of the fund based on their contributions.</p>
              <div className="mt-3 overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th className="text-right">Ownership</th>
                      <th className="text-right">Net worth in fund</th>
                      <th className="text-right">Total contributed</th>
                      <th className="text-right">Gain / Loss</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.member}>
                        <td className="font-medium">{m.member}</td>
                        <td className="text-right num">{fmtPct(m.ownershipPct)}</td>
                        <td className="text-right num font-semibold">{fmtMoney(m.netWorth, settings.baseCurrency)}</td>
                        <td className="text-right num">{fmtMoney(m.totalContributed, settings.baseCurrency)}</td>
                        <td className={`text-right num ${m.pl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {fmtSignedMoney(m.pl, settings.baseCurrency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold">Where the money is</h3>
            <AllocationPie data={allocation} currency={settings.baseCurrency} />
          </div>
        </section>

        <footer className="mt-8 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs muted">
          Plain-language summary generated by Family Office Investment Dashboard. Values include estimated
          ROI accruals on real estate and current market prices on stocks. For internal family use only.
        </footer>
      </article>
    </>
  );
}

function pct(part, total) {
  return total > 0 ? (part / total) * 100 : 0;
}
