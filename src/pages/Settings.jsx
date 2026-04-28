import { useState } from 'react';
import {
  Save,
  Database,
  Download,
  Trash2,
  AlertTriangle,
  PlayCircle,
  UserPlus,
  Bell,
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { loadSampleData } from '../lib/sample.js';
import PageHeader from '../components/PageHeader.jsx';
import { fmtPct } from '../lib/format.js';

const CURRENCIES = ['USD', 'QAR', 'SAR', 'AED', 'EUR', 'GBP'];

export default function SettingsPage() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const setFxRate = useStore((s) => s.setFxRate);
  const addMember = useStore((s) => s.addMember);
  const removeMember = useStore((s) => s.removeMember);
  const resetAll = useStore((s) => s.resetAll);
  const store = useStore.getState();

  const [newMember, setNewMember] = useState('');

  function exportData() {
    const data = useStore.getState();
    const blob = new Blob(
      [
        JSON.stringify(
          {
            version: data.version,
            settings: data.settings,
            contributions: data.contributions,
            stocks: data.stocks,
            realEstate: data.realEstate,
            privateBusiness: data.privateBusiness,
            uploadLog: data.uploadLog,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `family-office-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importData(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const snap = JSON.parse(reader.result);
        useStore.getState().loadSnapshot(snap);
        alert('Backup restored.');
      } catch (err) {
        alert('Invalid backup file: ' + err.message);
      }
    };
    reader.readAsText(file);
  }

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Configure base currency, FX rates, alerts, and members. Manage your local database."
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="card card-pad">
          <h3 className="section-title">Base currency & FX</h3>
          <p className="text-sm muted">All consolidated values are converted to your base currency.</p>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Base currency</label>
              <select
                className="input"
                value={settings.baseCurrency}
                onChange={(e) => updateSettings({ baseCurrency: e.target.value })}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4">
            <div className="text-xs muted mb-2">FX rate to USD (used as pivot). Edit if your numbers drift.</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CURRENCIES.map((c) => (
                <div key={c}>
                  <label className="label">1 {c} = USD</label>
                  <input
                    type="number"
                    step="any"
                    className="input"
                    value={settings.fxToBase[c] ?? ''}
                    onChange={(e) => setFxRate(c, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="card card-pad">
          <h3 className="section-title flex items-center gap-2">
            <Bell className="h-4 w-4" /> Alerts
          </h3>
          <p className="text-sm muted">
            Trigger a visual indicator when any stock's unrealized P/L hits this threshold.
          </p>
          <div className="mt-4">
            <label className="label">Profit alert threshold: {fmtPct(settings.alertProfitPct)}</label>
            <input
              type="range"
              min={5}
              max={100}
              step={1}
              value={settings.alertProfitPct}
              onChange={(e) => updateSettings({ alertProfitPct: Number(e.target.value) })}
              className="w-full accent-brand-600"
            />
            <div className="flex justify-between text-xs muted mt-1">
              <span>5%</span><span>50%</span><span>100%</span>
            </div>
          </div>
        </section>

        <section className="card card-pad">
          <h3 className="section-title">Family members</h3>
          <p className="text-sm muted">Names get auto-added when you upload contributions, but you can manage them here too.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {settings.members.length === 0 && (
              <span className="text-xs muted">No members yet.</span>
            )}
            {settings.members.map((m) => (
              <span key={m.name} className="chip-slate gap-2">
                {m.name}
                <button
                  className="text-rose-600 dark:text-rose-400 hover:underline"
                  onClick={() => removeMember(m.name)}
                  aria-label={`Remove ${m.name}`}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <input
              className="input flex-1"
              placeholder="Add member name"
              value={newMember}
              onChange={(e) => setNewMember(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newMember.trim()) {
                  addMember(newMember);
                  setNewMember('');
                }
              }}
            />
            <button
              className="btn-secondary"
              onClick={() => {
                if (newMember.trim()) {
                  addMember(newMember);
                  setNewMember('');
                }
              }}
            >
              <UserPlus className="h-4 w-4" /> Add
            </button>
          </div>
        </section>

        <section className="card card-pad">
          <h3 className="section-title flex items-center gap-2">
            <Database className="h-4 w-4" /> Data
          </h3>
          <p className="text-sm muted">Your data lives in this browser only. Back it up or migrate it as a JSON file.</p>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button onClick={exportData} className="btn-secondary justify-center">
              <Download className="h-4 w-4" /> Export backup
            </button>
            <label className="btn-secondary justify-center cursor-pointer">
              <Save className="h-4 w-4" /> Import backup
              <input type="file" accept=".json" className="hidden" onChange={importData} />
            </label>
            <button
              onClick={() => loadSampleData(useStore.getState())}
              className="btn-secondary justify-center"
            >
              <PlayCircle className="h-4 w-4" /> Load demo data
            </button>
            <button
              onClick={() => {
                if (confirm('This permanently clears all local data. Continue?')) resetAll();
              }}
              className="btn-danger justify-center"
            >
              <Trash2 className="h-4 w-4" /> Erase all data
            </button>
          </div>
          <div className="mt-4 flex items-start gap-2 text-xs muted">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
            <span>
              Clearing site data in your browser (e.g. via incognito mode) will wipe this dashboard. Export a
              backup if your data matters.
            </span>
          </div>
        </section>
      </div>
    </>
  );
}
