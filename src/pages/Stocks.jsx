import { useMemo, useState } from 'react';
import { RefreshCw, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { useStore, MARKETS } from '../store/useStore.js';
import { stocksWithPrices } from '../lib/family.js';
import { refreshPrices } from '../lib/prices.js';
import {
  fmtMoney,
  fmtSignedMoney,
  fmtSignedPct,
  classNames,
  fmtDate,
} from '../lib/format.js';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function Stocks() {
  const state = useStore();
  const settings = state.settings;
  const setPrices = useStore((s) => s.setPrices);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const positions = useMemo(
    () => stocksWithPrices(state.stocks, state.priceCache, settings),
    [state.stocks, state.priceCache, settings]
  );

  const threshold = Number(settings.alertProfitPct) || 30;

  async function handleRefresh() {
    setRefreshing(true);
    const r = await refreshPrices(positions, setPrices);
    setRefreshing(false);
    if (r.error) alert(`Could not fetch prices: ${r.error}\nThe site may not have a live quote API configured.`);
  }

  if (state.stocks.length === 0) {
    return (
      <>
        <PageHeader title="Stocks" subtitle="Multi-market positions across QSE, Tadawul, and US." />
        <EmptyState />
      </>
    );
  }

  const totalValue = positions.reduce((a, b) => a + b.marketValue, 0);
  const totalCost = positions.reduce((a, b) => a + b.costBasisBase, 0);
  const totalPL = totalValue - totalCost;

  return (
    <>
      <PageHeader
        title="Stocks"
        subtitle={`Positions valued in ${settings.baseCurrency}. Alert at +${threshold}% unrealized P/L.`}
        actions={
          <>
            <button onClick={() => setShowAdd((v) => !v)} className="btn-secondary">
              <Plus className="h-4 w-4" /> Add transaction
            </button>
            <button onClick={handleRefresh} disabled={refreshing} className="btn-primary">
              <RefreshCw className={classNames('h-4 w-4', refreshing && 'animate-spin')} />
              {refreshing ? 'Refreshing…' : 'Refresh prices'}
            </button>
          </>
        }
      />

      {showAdd && <AddStockTxn onClose={() => setShowAdd(false)} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Stat label="Total market value" value={fmtMoney(totalValue, settings.baseCurrency)} />
        <Stat label="Total cost basis" value={fmtMoney(totalCost, settings.baseCurrency)} />
        <Stat
          label="Unrealized P/L"
          value={
            <>
              <span
                className={classNames(
                  totalPL >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                )}
              >
                {fmtSignedMoney(totalPL, settings.baseCurrency)}
              </span>{' '}
              <span className="muted text-base">
                ({fmtSignedPct(totalCost > 0 ? (totalPL / totalCost) * 100 : 0)})
              </span>
            </>
          }
        />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Position</th>
                <th>Market</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Avg cost</th>
                <th className="text-right">Current price</th>
                <th className="text-right">Cost basis</th>
                <th className="text-right">Market value</th>
                <th className="text-right">Unrealized P/L</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {positions.map((p) => {
                const alerted = p.unrealizedPLPct >= threshold;
                return (
                  <tr key={`${p.market}:${p.ticker}`}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="font-medium">{p.ticker}</div>
                        {alerted && (
                          <span className="chip-amber">
                            <AlertTriangle className="h-3 w-3" /> +{threshold}%
                          </span>
                        )}
                      </div>
                      <div className="text-xs muted">{p.name}</div>
                    </td>
                    <td>{MARKETS[p.market]?.label || p.market}</td>
                    <td className="text-right num">{p.quantity.toLocaleString()}</td>
                    <td className="text-right num">{fmtMoney(p.avgCost, p.currency)}</td>
                    <td className="text-right num">
                      {fmtMoney(p.currentPrice, p.currency)}
                      {p.priceStale && (
                        <span className="ml-1 chip-slate text-[10px]">stale</span>
                      )}
                    </td>
                    <td className="text-right num">
                      {fmtMoney(p.costBasisBase, settings.baseCurrency)}
                    </td>
                    <td className="text-right num font-semibold">
                      {fmtMoney(p.marketValue, settings.baseCurrency)}
                    </td>
                    <td className="text-right num">
                      <div
                        className={classNames(
                          'font-medium',
                          p.unrealizedPL >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        )}
                      >
                        {fmtSignedMoney(p.unrealizedPL, settings.baseCurrency)}
                      </div>
                      <div
                        className={classNames(
                          'text-xs',
                          p.unrealizedPL >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        )}
                      >
                        {fmtSignedPct(p.unrealizedPLPct)}
                      </div>
                    </td>
                    <td className="text-right">
                      {p.priceAsOf && (
                        <span className="text-[11px] muted whitespace-nowrap">
                          {fmtDate(p.priceAsOf)}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <TransactionLog />
    </>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card card-pad">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className="mt-1.5 font-display text-2xl font-bold num">{value}</div>
    </div>
  );
}

function AddStockTxn({ onClose }) {
  const addStockTxn = useStore((s) => s.addStockTxn);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    market: 'US',
    ticker: '',
    name: '',
    side: 'BUY',
    quantity: '',
    price: '',
    fees: '0',
    currency: '',
  });
  function update(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }
  function submit(e) {
    e.preventDefault();
    if (!form.ticker || !form.quantity || !form.price || !form.date) return;
    const period = form.date.slice(0, 7);
    addStockTxn({
      ...form,
      period,
      ticker: form.ticker.toUpperCase().trim(),
      quantity: Number(form.quantity),
      price: Number(form.price),
      fees: Number(form.fees) || 0,
      currency: form.currency || MARKETS[form.market].currency,
      sourceFile: 'manual-entry',
    });
    onClose();
  }
  return (
    <form onSubmit={submit} className="card card-pad mb-6">
      <h3 className="section-title mb-3">Add stock transaction</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="label">Date</label>
          <input type="date" value={form.date} onChange={(e) => update('date', e.target.value)} className="input" />
        </div>
        <div>
          <label className="label">Market</label>
          <select className="input" value={form.market} onChange={(e) => update('market', e.target.value)}>
            {Object.entries(MARKETS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Ticker</label>
          <input className="input" value={form.ticker} onChange={(e) => update('ticker', e.target.value)} placeholder="AAPL" />
        </div>
        <div>
          <label className="label">Name (optional)</label>
          <input className="input" value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Apple Inc." />
        </div>
        <div>
          <label className="label">Side</label>
          <select className="input" value={form.side} onChange={(e) => update('side', e.target.value)}>
            <option>BUY</option>
            <option>SELL</option>
          </select>
        </div>
        <div>
          <label className="label">Quantity</label>
          <input className="input" type="number" step="any" value={form.quantity} onChange={(e) => update('quantity', e.target.value)} />
        </div>
        <div>
          <label className="label">Price</label>
          <input className="input" type="number" step="any" value={form.price} onChange={(e) => update('price', e.target.value)} />
        </div>
        <div>
          <label className="label">Fees</label>
          <input className="input" type="number" step="any" value={form.fees} onChange={(e) => update('fees', e.target.value)} />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-end gap-2">
        <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
        <button type="submit" className="btn-primary">Save</button>
      </div>
    </form>
  );
}

function TransactionLog() {
  const stocks = useStore((s) => s.stocks);
  const removeRow = useStore((s) => s.removeRow);
  const sorted = useMemo(
    () => [...stocks].sort((a, b) => b.date.localeCompare(a.date)),
    [stocks]
  );
  return (
    <div className="card mt-6 overflow-hidden">
      <div className="p-5 sm:p-6">
        <h3 className="section-title">Transaction history</h3>
        <p className="text-sm muted">All stock transactions from uploads and manual entries.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Market</th>
              <th>Ticker</th>
              <th>Side</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Price</th>
              <th className="text-right">Fees</th>
              <th>Source</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((t) => (
              <tr key={t.id}>
                <td className="num">{fmtDate(t.date)}</td>
                <td>{t.market}</td>
                <td>{t.ticker}</td>
                <td>
                  <span className={t.side === 'BUY' ? 'chip-green' : 'chip-red'}>
                    {t.side}
                  </span>
                </td>
                <td className="text-right num">{Number(t.quantity).toLocaleString()}</td>
                <td className="text-right num">{fmtMoney(t.price, t.currency || 'USD')}</td>
                <td className="text-right num">{fmtMoney(t.fees || 0, t.currency || 'USD')}</td>
                <td className="text-xs muted truncate max-w-[160px]">{t.sourceFile}</td>
                <td className="text-right">
                  <button
                    onClick={() => {
                      if (confirm('Delete this transaction?'))
                        removeRow('stocks', t.id);
                    }}
                    className="btn-ghost h-8 w-8 p-0 text-rose-600 dark:text-rose-400"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
