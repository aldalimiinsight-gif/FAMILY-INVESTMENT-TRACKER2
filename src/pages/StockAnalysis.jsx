import { useMemo, useState } from 'react';
import { Search, Copy, ChevronRight } from 'lucide-react';
import { useStore, MARKETS } from '../store/useStore.js';
import {
  RATIO_LABELS,
  getRatioBundle,
  ratiosToMarkdown,
  verdict,
} from '../lib/ratios.js';
import { stockPositions } from '../lib/family.js';
import PageHeader from '../components/PageHeader.jsx';
import { RatioLine } from '../components/Charts.jsx';
import { classNames } from '../lib/format.js';

export default function StockAnalysis() {
  const stocks = useStore((s) => s.stocks);
  const positions = useMemo(() => stockPositions(stocks), [stocks]);
  const [market, setMarket] = useState('US');
  const [ticker, setTicker] = useState('AAPL');
  const [fromYear, setFromYear] = useState(new Date().getFullYear() - 4);
  const [toYear, setToYear] = useState(new Date().getFullYear());
  const [active, setActive] = useState({ market: 'US', ticker: 'AAPL' });

  const bundle = useMemo(
    () => getRatioBundle(active.market, active.ticker, fromYear, toYear),
    [active, fromYear, toYear]
  );
  const latest = bundle.rows[bundle.rows.length - 1];
  const v = useMemo(() => verdict(latest, bundle.benchmark), [latest, bundle.benchmark]);
  const isHolding = positions.find(
    (p) => p.market === active.market && p.ticker === active.ticker
  );

  function runSearch() {
    setActive({ market, ticker: ticker.trim().toUpperCase() });
  }

  function copyMarkdown() {
    navigator.clipboard.writeText(ratiosToMarkdown(bundle));
  }

  return (
    <>
      <PageHeader
        title="Stock Analysis"
        subtitle="Annual fundamentals + 10-ratio framework with sector benchmarks. Buy / Hold / Sell summary at the bottom."
      />

      <div className="card card-pad">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-3">
            <label className="label">Market</label>
            <select className="input" value={market} onChange={(e) => setMarket(e.target.value)}>
              {Object.entries(MARKETS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-4">
            <label className="label">Ticker</label>
            <input
              className="input"
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runSearch()}
              placeholder="e.g. AAPL, QNBK, 2222"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="label">From year</label>
            <input
              type="number"
              className="input"
              value={fromYear}
              onChange={(e) => setFromYear(Number(e.target.value))}
            />
          </div>
          <div className="lg:col-span-2">
            <label className="label">To year</label>
            <input
              type="number"
              className="input"
              value={toYear}
              onChange={(e) => setToYear(Number(e.target.value))}
            />
          </div>
          <div className="lg:col-span-1 flex items-end">
            <button onClick={runSearch} className="btn-primary w-full">
              <Search className="h-4 w-4" /> Run
            </button>
          </div>
        </div>

        {positions.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs muted">Your holdings:</span>
            {positions.map((p) => (
              <button
                key={`${p.market}:${p.ticker}`}
                onClick={() => {
                  setMarket(p.market);
                  setTicker(p.ticker);
                  setActive({ market: p.market, ticker: p.ticker });
                }}
                className="chip-slate hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                {p.market}:{p.ticker}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card card-pad mt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-xl font-semibold">{bundle.meta.name}</h3>
              <span className="chip-slate">{bundle.meta.market}:{bundle.meta.ticker}</span>
              <span className="chip-slate">{bundle.meta.sector}</span>
              <span className="chip-slate">{bundle.meta.region}</span>
              {isHolding && <span className="chip-green">In your portfolio</span>}
            </div>
            {!bundle.isKnown && (
              <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                Showing sector-modeled ratios for an unknown ticker. Replace this with your data provider for production use.
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={copyMarkdown} className="btn-secondary">
              <Copy className="h-4 w-4" /> Copy markdown
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Ratio</th>
                {bundle.rows.map((r) => (
                  <th key={r.year} className="text-right">{r.year}</th>
                ))}
                <th className="text-right">Sector avg</th>
                <th className="text-right">Latest vs sector</th>
              </tr>
            </thead>
            <tbody>
              {RATIO_LABELS.map((r) => {
                const latestV = bundle.rows[bundle.rows.length - 1][r.key];
                const bench = bundle.benchmark[r.key];
                const better = r.kind === 'high_good' ? latestV > bench : latestV < bench;
                return (
                  <tr key={r.key}>
                    <td className="font-medium">{r.label}</td>
                    {bundle.rows.map((row) => (
                      <td key={row.year} className="text-right num">
                        {row[r.key]}{r.suffix || ''}
                      </td>
                    ))}
                    <td className="text-right num muted">{bench}{r.suffix || ''}</td>
                    <td className="text-right">
                      <span className={better ? 'chip-green' : 'chip-red'}>
                        {better ? 'Better' : 'Worse'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {['pe', 'roe', 'netMargin', 'debtEquity'].map((k) => {
            const r = RATIO_LABELS.find((x) => x.key === k);
            return (
              <div key={k} className="card card-pad">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {r.label} trend
                </div>
                <RatioLine
                  data={bundle.rows}
                  ratioKey={k}
                  label={r.label}
                  sectorAvg={bundle.benchmark[k]}
                />
              </div>
            );
          })}
        </div>

        <div
          className={classNames(
            'mt-6 rounded-2xl p-5 sm:p-6',
            v.label === 'BUY' && 'bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30',
            v.label === 'HOLD' && 'bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700',
            v.label === 'SELL' && 'bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30'
          )}
        >
          <div className="flex items-center gap-2">
            <span
              className={classNames(
                'inline-flex items-center px-3 py-1 rounded-full text-xs font-bold tracking-wide',
                v.label === 'BUY' && 'bg-emerald-600 text-white',
                v.label === 'HOLD' && 'bg-slate-600 text-white',
                v.label === 'SELL' && 'bg-rose-600 text-white'
              )}
            >
              {v.label}
            </span>
            <span className="font-display font-semibold">Final verdict</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed">
            {finalVerdictNarrative(bundle, v, isHolding)}
          </p>
          {v.reasons.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm">
              {v.reasons.map((r, i) => (
                <li key={i} className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 mt-0.5 shrink-0 muted" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

function finalVerdictNarrative(bundle, v, isHolding) {
  const { meta, rows, benchmark } = bundle;
  const latest = rows[rows.length - 1];
  const peer = isHolding ? 'current holding' : 'watchlist candidate';
  const valuationView =
    latest.pe < benchmark.pe ? 'trades at a discount to its sector' : 'trades at a premium to its sector';
  const qualityView =
    latest.roe > benchmark.roe ? 'with above-average returns on equity' : 'with below-average returns on equity';
  const leverageView =
    latest.debtEquity > benchmark.debtEquity * 1.3 ? 'and elevated leverage' : 'and a manageable balance sheet';
  const regional = {
    Qatar: 'For Qatari names, government spending and energy prices remain the primary macro tailwinds.',
    Saudi: 'For Saudi names, Vision-2030 driven capex and oil price levels remain key macro factors.',
    US: 'For US names, the S&P 500 sector benchmark provides the relevant comparison set.',
  }[meta.region];

  if (v.label === 'BUY') {
    return `${meta.name} ${valuationView} ${qualityView} ${leverageView}. As a ${peer}, the fundamental thesis is intact and the entry point looks favorable. ${regional}`;
  }
  if (v.label === 'SELL') {
    return `${meta.name} ${valuationView} ${qualityView} ${leverageView}. As a ${peer}, the thesis appears to have weakened — consider trimming or rotating into stronger names. ${regional}`;
  }
  return `${meta.name} ${valuationView} ${qualityView} ${leverageView}. As a ${peer}, the case is balanced: hold and re-evaluate at the next earnings cycle. ${regional}`;
}
