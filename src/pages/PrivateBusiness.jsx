import { useMemo, useState } from 'react';
import { Plus, Trash2, Briefcase } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { privateBusinessValues, portfolioTotals } from '../lib/family.js';
import {
  fmtMoney,
  fmtPct,
  fmtSignedMoney,
  fmtSignedPct,
  fmtDate,
  classNames,
} from '../lib/format.js';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function PrivateBusiness() {
  const state = useStore();
  const settings = state.settings;
  const removeRow = useStore((s) => s.removeRow);
  const addRow = useStore((s) => s.addPrivateBusiness);

  const rows = useMemo(
    () => privateBusinessValues(state.privateBusiness, settings),
    [state.privateBusiness, settings]
  );
  const totals = useMemo(
    () => portfolioTotals(state, state.priceCache, settings),
    [state, state.priceCache, settings]
  );
  const [show, setShow] = useState(false);

  if (state.privateBusiness.length === 0) {
    return (
      <>
        <PageHeader
          title="Private Business"
          subtitle="Ledger for private equity / family business ventures."
          actions={
            <button onClick={() => setShow(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> Add business
            </button>
          }
        />
        {show && <AddForm onSave={addRow} onClose={() => setShow(false)} />}
        <EmptyState icon={Briefcase} />
      </>
    );
  }

  const invested = rows.reduce((a, b) => a + b.investedBase, 0);
  const value = rows.reduce((a, b) => a + b.valueBase, 0);
  const sharePct = totals.totalValue > 0 ? (value / totals.totalValue) * 100 : 0;

  return (
    <>
      <PageHeader
        title="Private Business"
        subtitle="Ledger for private equity / family business ventures."
        actions={
          <button onClick={() => setShow((v) => !v)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add business
          </button>
        }
      />

      {show && <AddForm onSave={addRow} onClose={() => setShow(false)} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Stat label="Capital invested" value={fmtMoney(invested, settings.baseCurrency)} />
        <Stat label="Estimated stake value" value={fmtMoney(value, settings.baseCurrency)} />
        <Stat
          label="Implied gain"
          value={
            <span
              className={classNames(
                value - invested >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {fmtSignedMoney(value - invested, settings.baseCurrency)} ({fmtSignedPct(invested > 0 ? ((value - invested) / invested) * 100 : 0)})
            </span>
          }
        />
      </div>

      <div className="card overflow-hidden">
        <div className="p-5 sm:p-6 flex items-center justify-between">
          <div>
            <h3 className="section-title">Ventures</h3>
            <p className="text-sm muted">{fmtPct(sharePct)} of total family wealth.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Business</th>
                <th>Acquired</th>
                <th className="text-right">Capital invested</th>
                <th className="text-right">Ownership</th>
                <th className="text-right">Current valuation</th>
                <th className="text-right">Stake value</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="font-medium">{r.businessName}</td>
                  <td className="num">{fmtDate(r.date)}</td>
                  <td className="text-right num">{fmtMoney(r.investedBase, settings.baseCurrency)}</td>
                  <td className="text-right num">{fmtPct(r.ownershipPct)}</td>
                  <td className="text-right num">
                    {r.currentValuation != null
                      ? fmtMoney(r.currentValuation, r.currency || 'USD')
                      : '—'}
                  </td>
                  <td className="text-right num font-semibold">{fmtMoney(r.valueBase, settings.baseCurrency)}</td>
                  <td className="text-right">
                    <button
                      onClick={() => {
                        if (confirm('Delete this venture?')) removeRow('privateBusiness', r.id);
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
    businessName: '',
    capitalInvested: '',
    ownershipPct: '',
    currentValuation: '',
    currency: 'USD',
  });
  function update(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }
  function submit(e) {
    e.preventDefault();
    if (!form.businessName || !form.capitalInvested || !form.ownershipPct) return;
    onSave({
      date: form.date,
      period: form.date.slice(0, 7),
      businessName: form.businessName,
      capitalInvested: Number(form.capitalInvested),
      ownershipPct: Number(form.ownershipPct),
      currentValuation: form.currentValuation ? Number(form.currentValuation) : null,
      currency: form.currency,
      sourceFile: 'manual-entry',
    });
    onClose();
  }
  return (
    <form onSubmit={submit} className="card card-pad mb-6">
      <h3 className="section-title mb-3">Add private business</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2">
          <label className="label">Business name</label>
          <input className="input" value={form.businessName} onChange={(e) => update('businessName', e.target.value)} />
        </div>
        <div>
          <label className="label">Date</label>
          <input type="date" className="input" value={form.date} onChange={(e) => update('date', e.target.value)} />
        </div>
        <div>
          <label className="label">Capital invested</label>
          <input type="number" step="any" className="input" value={form.capitalInvested} onChange={(e) => update('capitalInvested', e.target.value)} />
        </div>
        <div>
          <label className="label">Ownership %</label>
          <input type="number" step="any" className="input" value={form.ownershipPct} onChange={(e) => update('ownershipPct', e.target.value)} />
        </div>
        <div>
          <label className="label">Current valuation (optional)</label>
          <input type="number" step="any" className="input" value={form.currentValuation} onChange={(e) => update('currentValuation', e.target.value)} />
        </div>
        <div>
          <label className="label">Currency</label>
          <select className="input" value={form.currency} onChange={(e) => update('currency', e.target.value)}>
            <option>USD</option>
            <option>AED</option>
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
