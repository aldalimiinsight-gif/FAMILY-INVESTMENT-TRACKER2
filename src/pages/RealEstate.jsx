import { useMemo, useState } from 'react';
import { Plus, Trash2, Building2 } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { realEstateValues, portfolioTotals } from '../lib/family.js';
import {
  fmtMoney,
  fmtPct,
  fmtSignedPct,
  fmtDate,
  classNames,
} from '../lib/format.js';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { AllocationPie } from '../components/Charts.jsx';

export default function RealEstate() {
  const state = useStore();
  const settings = state.settings;
  const removeRow = useStore((s) => s.removeRow);
  const addRealEstate = useStore((s) => s.addRealEstate);

  const rows = useMemo(
    () => realEstateValues(state.realEstate, settings),
    [state.realEstate, settings]
  );
  const totals = useMemo(
    () => portfolioTotals(state, state.priceCache, settings),
    [state, state.priceCache, settings]
  );

  const [show, setShow] = useState(false);

  if (state.realEstate.length === 0) {
    return (
      <>
        <PageHeader
          title="Real Estate"
          subtitle="Stake App and other property investments — track invested capital + accrued income."
          actions={
            <button onClick={() => setShow((v) => !v)} className="btn-primary">
              <Plus className="h-4 w-4" /> Add property
            </button>
          }
        />
        {show && <AddForm onSave={addRealEstate} onClose={() => setShow(false)} />}
        <EmptyState icon={Building2} />
      </>
    );
  }

  const invested = rows.reduce((a, b) => a + b.investedBase, 0);
  const value = rows.reduce((a, b) => a + b.valueBase, 0);
  const accrued = rows.reduce((a, b) => a + b.accruedIncome, 0);
  const sharePct = totals.totalValue > 0 ? (value / totals.totalValue) * 100 : 0;

  const pieData = [
    { name: 'Real Estate', value: totals.realEstateValue },
    { name: 'Stocks', value: totals.stocksValue },
    { name: 'Private Business', value: totals.privateBusinessValue },
    { name: 'Cash / Uninvested', value: totals.cash },
  ];

  return (
    <>
      <PageHeader
        title="Real Estate"
        subtitle="Stake App and other property investments — track invested capital + accrued income."
        actions={
          <button onClick={() => setShow((v) => !v)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add property
          </button>
        }
      />

      {show && <AddForm onSave={addRealEstate} onClose={() => setShow(false)} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Stat label="Invested capital" value={fmtMoney(invested, settings.baseCurrency)} />
        <Stat label="Estimated value" value={fmtMoney(value, settings.baseCurrency)} />
        <Stat label="Accrued income" value={fmtMoney(accrued, settings.baseCurrency)} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <div className="card card-pad xl:col-span-2">
          <h3 className="section-title">Properties</h3>
          <p className="text-sm muted">Estimated value uses simple linear ROI accrual over time held.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th className="text-right">Invested</th>
                  <th className="text-right">Annual ROI</th>
                  <th className="text-right">Years held</th>
                  <th className="text-right">Accrued income</th>
                  <th className="text-right">Estimated value</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="font-medium">{r.propertyName}</div>
                      <div className="text-xs muted">Acquired {fmtDate(r.date)} · {r.currency}</div>
                    </td>
                    <td className="text-right num">{fmtMoney(r.investedBase, settings.baseCurrency)}</td>
                    <td className="text-right num">{fmtPct(r.annualRoiPct)}</td>
                    <td className="text-right num">{r.yearsHeld.toFixed(2)}</td>
                    <td className="text-right num text-emerald-600 dark:text-emerald-400">
                      {fmtSignedPct((r.accruedIncome / r.investedBase) * 100)}
                    </td>
                    <td className="text-right num font-semibold">{fmtMoney(r.valueBase, settings.baseCurrency)}</td>
                    <td className="text-right">
                      <button
                        onClick={() => {
                          if (confirm('Delete this property?')) removeRow('realEstate', r.id);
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
        <div className="card card-pad">
          <h3 className="section-title">Share of portfolio</h3>
          <p className="text-sm muted">{fmtPct(sharePct)} of total wealth.</p>
          <AllocationPie data={pieData} currency={settings.baseCurrency} />
        </div>
      </div>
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

function AddForm({ onSave, onClose }) {
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    propertyName: '',
    investmentAmount: '',
    annualRoiPct: '',
    currency: 'AED',
  });
  function update(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }
  function submit(e) {
    e.preventDefault();
    if (!form.propertyName || !form.investmentAmount || !form.annualRoiPct) return;
    onSave({
      date: form.date,
      period: form.date.slice(0, 7),
      propertyName: form.propertyName,
      investmentAmount: Number(form.investmentAmount),
      annualRoiPct: Number(form.annualRoiPct),
      currency: form.currency,
      sourceFile: 'manual-entry',
    });
    onClose();
  }
  return (
    <form onSubmit={submit} className="card card-pad mb-6">
      <h3 className="section-title mb-3">Add property</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2">
          <label className="label">Property name</label>
          <input className="input" value={form.propertyName} onChange={(e) => update('propertyName', e.target.value)} placeholder="Stake — Marina Tower" />
        </div>
        <div>
          <label className="label">Date</label>
          <input type="date" className="input" value={form.date} onChange={(e) => update('date', e.target.value)} />
        </div>
        <div>
          <label className="label">Investment amount</label>
          <input type="number" step="any" className="input" value={form.investmentAmount} onChange={(e) => update('investmentAmount', e.target.value)} />
        </div>
        <div>
          <label className="label">Annual ROI %</label>
          <input type="number" step="any" className="input" value={form.annualRoiPct} onChange={(e) => update('annualRoiPct', e.target.value)} />
        </div>
        <div>
          <label className="label">Currency</label>
          <select className="input" value={form.currency} onChange={(e) => update('currency', e.target.value)}>
            <option>AED</option>
            <option>USD</option>
            <option>QAR</option>
            <option>SAR</option>
            <option>EUR</option>
            <option>GBP</option>
          </select>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-end gap-2">
        <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
        <button type="submit" className="btn-primary">Save</button>
      </div>
    </form>
  );
}
