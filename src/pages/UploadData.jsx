import { useState, useRef, useMemo } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Download,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useStore } from '../store/useStore.js';
import { parseFile, detectConflicts, KIND_LABELS } from '../lib/ingest.js';
import PageHeader from '../components/PageHeader.jsx';
import { fmtMonth } from '../lib/format.js';
import { classNames } from '../lib/format.js';

export default function UploadData() {
  const state = useStore();
  const commitParsed = useStore((s) => s.commitParsed);
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState(null);
  const [conflicts, setConflicts] = useState([]);
  const [decisions, setDecisions] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  async function onPickFile(f) {
    setError(null);
    setSummary(null);
    setFile(f);
    if (!f) return;
    setBusy(true);
    try {
      const { parsed: p } = await parseFile(f);
      setParsed(p);
      const c = detectConflicts(p, state);
      setConflicts(c);
      const d = {};
      for (const item of c) {
        d[`${item.kind}:${item.period}`] = item.hasConflict ? 'overwrite' : 'append';
      }
      setDecisions(d);
    } catch (e) {
      setError(e.message);
      setParsed(null);
      setConflicts([]);
    }
    setBusy(false);
  }

  function setDecision(key, value) {
    setDecisions((d) => ({ ...d, [key]: value }));
  }

  function commit() {
    if (!parsed) return;
    const log = commitParsed(parsed, decisions, file?.name || 'manual');
    setSummary(log);
    setParsed(null);
    setConflicts([]);
    setFile(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  function clear() {
    setFile(null);
    setParsed(null);
    setConflicts([]);
    setDecisions({});
    setError(null);
    setSummary(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  const recentLogs = useMemo(
    () => [...state.uploadLog].slice(-12).reverse(),
    [state.uploadLog]
  );

  return (
    <>
      <PageHeader
        title="Upload Data"
        subtitle="Drop your monthly Excel or CSV file. Data is parsed in your browser — nothing is uploaded to a server."
        actions={
          <button onClick={downloadTemplate} className="btn-secondary">
            <Download className="h-4 w-4" />
            Download template
          </button>
        }
      />

      <div
        className={classNames(
          'card card-pad border-2 border-dashed transition',
          drag
            ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-500/10'
            : 'border-slate-300 dark:border-slate-700'
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onPickFile(f);
        }}
      >
        <div className="flex flex-col items-center text-center">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center text-white mb-3 shadow-soft">
            <UploadCloud className="h-7 w-7" />
          </div>
          <h3 className="font-display text-lg font-semibold">Drop file or click to browse</h3>
          <p className="mt-1 text-sm muted max-w-md">
            Supported: <code className="text-xs bg-slate-100 dark:bg-slate-800 rounded px-1.5 py-0.5">.xlsx</code>{' '}
            <code className="text-xs bg-slate-100 dark:bg-slate-800 rounded px-1.5 py-0.5">.csv</code>{' '}
            <code className="text-xs bg-slate-100 dark:bg-slate-800 rounded px-1.5 py-0.5">.json</code>.
            Multi-sheet Excel files: name sheets <em>contributions, stocks, real_estate, private_business</em>.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv,.json"
            className="hidden"
            onChange={(e) => onPickFile(e.target.files?.[0])}
          />
          <div className="mt-4 flex items-center gap-2">
            <button onClick={() => inputRef.current?.click()} className="btn-primary">
              <FileSpreadsheet className="h-4 w-4" />
              Choose file
            </button>
            {file && (
              <button onClick={clear} className="btn-ghost">
                <X className="h-4 w-4" />
                Clear
              </button>
            )}
          </div>
          {file && (
            <p className="mt-3 text-xs muted">
              Selected: <span className="font-medium">{file.name}</span> · {(file.size / 1024).toFixed(1)} KB
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="card card-pad mt-6 border-rose-300/60 dark:border-rose-500/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0" />
            <div className="text-sm whitespace-pre-wrap">{error}</div>
          </div>
        </div>
      )}

      {busy && (
        <div className="card card-pad mt-6 text-sm muted">Parsing file…</div>
      )}

      {parsed && (
        <div className="card mt-6 overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800">
            <h3 className="section-title">Review changes</h3>
            <p className="text-sm muted">
              For each section + month, choose how to handle existing records.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Period</th>
                  <th className="text-right">Incoming rows</th>
                  <th className="text-right">Existing rows</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {conflicts.map((c) => {
                  const k = `${c.kind}:${c.period}`;
                  return (
                    <tr key={k}>
                      <td className="font-medium">{KIND_LABELS[c.kind]}</td>
                      <td className="num">{fmtMonth(c.period)}</td>
                      <td className="text-right num">{c.incoming}</td>
                      <td className="text-right num">
                        {c.existing > 0 ? (
                          <span className="chip-amber">{c.existing} on file</span>
                        ) : (
                          <span className="chip-slate">none</span>
                        )}
                      </td>
                      <td>
                        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5">
                          {['append', 'overwrite', 'skip'].map((opt) => (
                            <button
                              key={opt}
                              onClick={() => setDecision(k, opt)}
                              className={classNames(
                                'px-3 py-1 rounded-lg text-xs capitalize transition',
                                decisions[k] === opt
                                  ? 'bg-white dark:bg-slate-900 shadow-sm font-semibold'
                                  : 'text-slate-500'
                              )}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="p-5 sm:p-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2">
            <button onClick={clear} className="btn-ghost">
              Cancel
            </button>
            <button onClick={commit} className="btn-primary">
              <CheckCircle2 className="h-4 w-4" />
              Apply changes
            </button>
          </div>
        </div>
      )}

      {summary && (
        <div className="card card-pad mt-6 border-emerald-300/60 dark:border-emerald-500/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
            <div>
              <h3 className="section-title">Update applied</h3>
              <ul className="mt-1 text-sm space-y-1">
                {summary.map((s) => (
                  <li key={s.id}>
                    <span className="font-medium">{KIND_LABELS[s.kind] || s.kind}</span>{' '}
                    · {fmtMonth(s.period)} · {s.action} · {s.rows} rows
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="card mt-6 overflow-hidden">
        <div className="p-5 sm:p-6 flex items-center justify-between">
          <div>
            <h3 className="section-title">Recent uploads</h3>
            <p className="text-sm muted">History of changes to your local database.</p>
          </div>
          {state.uploadLog.length > 0 && (
            <button
              onClick={() => useStore.setState({ uploadLog: [] })}
              className="btn-ghost text-rose-600 dark:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
              Clear history
            </button>
          )}
        </div>
        {recentLogs.length === 0 ? (
          <div className="px-6 pb-6 text-sm muted">No uploads yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>File</th>
                  <th>Section</th>
                  <th>Period</th>
                  <th>Action</th>
                  <th className="text-right">Rows</th>
                </tr>
              </thead>
              <tbody>
                {recentLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="num">{new Date(l.at).toLocaleString()}</td>
                    <td className="truncate max-w-[200px]">{l.sourceFile}</td>
                    <td>{KIND_LABELS[l.kind] || l.kind}</td>
                    <td className="num">{fmtMonth(l.period)}</td>
                    <td>
                      <span className={classNames(
                        'chip',
                        l.action === 'OVERWRITE' && 'chip-amber',
                        l.action === 'APPEND' && 'chip-green',
                        l.action === 'SKIP' && 'chip-slate',
                        l.action === 'LOADED' && 'chip-green'
                      )}>{l.action}</span>
                    </td>
                    <td className="text-right num">{l.rows}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function downloadTemplate() {
  const wb = XLSX.utils.book_new();
  const today = new Date();
  const period = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const date = `${period}-05`;

  const contributions = [
    { date, member: 'Father', amount: 10000, currency: 'USD', notes: '' },
    { date, member: 'Mother', amount: 5000, currency: 'USD', notes: '' },
  ];
  const stocks = [
    { date, market: 'US', ticker: 'AAPL', name: 'Apple Inc.', side: 'BUY', quantity: 10, price: 175, fees: 5, currency: 'USD', notes: '' },
    { date, market: 'QSE', ticker: 'QNBK', name: 'Qatar National Bank', side: 'BUY', quantity: 100, price: 16.5, fees: 0, currency: 'QAR', notes: '' },
  ];
  const re = [
    { date, property_name: 'Stake — Marina Tower', investment_amount: 5000, annual_roi_pct: 8.2, currency: 'AED', notes: '' },
  ];
  const pb = [
    { date, business_name: 'Family Trading Co.', capital_invested: 10000, ownership_pct: 25, current_valuation: 50000, currency: 'USD', notes: '' },
  ];

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(contributions), 'contributions');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(stocks), 'stocks');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(re), 'real_estate');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pb), 'private_business');
  XLSX.writeFile(wb, 'family-office-template.xlsx');
}
