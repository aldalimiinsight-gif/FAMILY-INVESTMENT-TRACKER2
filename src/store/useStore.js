import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const MARKETS = {
  US: { label: 'US Markets', suffix: '', currency: 'USD' },
  QSE: { label: 'Qatar (QSE)', suffix: '.QA', currency: 'QAR' },
  TADAWUL: { label: 'Saudi (Tadawul)', suffix: '.SR', currency: 'SAR' },
};

export const ASSET_PALETTE = {
  Stocks: '#10b981',
  'Real Estate': '#f59e0b',
  'Private Business': '#6366f1',
  'Cash / Uninvested': '#94a3b8',
};

const DEFAULT_SETTINGS = {
  baseCurrency: 'USD',
  fxToBase: { USD: 1.0, QAR: 0.2747, SAR: 0.2667, AED: 0.2723, EUR: 1.07, GBP: 1.27 },
  alertProfitPct: 30,
  theme: 'dark',
  members: [], // [{ name }]
};

function uid() {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  ).toUpperCase();
}

export const useStore = create(
  persist(
    (set, get) => ({
      version: 1,
      settings: { ...DEFAULT_SETTINGS },

      // Raw data
      contributions: [], // { id, date, period, member, amount, currency, notes, sourceFile, uploadedAt }
      stocks: [], // { id, date, period, market, ticker, name, side, quantity, price, fees, currency, notes, sourceFile, uploadedAt }
      realEstate: [], // { id, date, period, propertyName, investmentAmount, annualRoiPct, currency, notes }
      privateBusiness: [], // { id, date, period, businessName, capitalInvested, ownershipPct, currentValuation, currency, notes }
      uploadLog: [], // { id, sourceFile, kind, period, action, rows, at }
      priceCache: {}, // { "MARKET:TICKER": { price, currency, asOf, name } }

      // ---- Settings ----
      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      setFxRate: (currency, rate) =>
        set((s) => ({
          settings: {
            ...s.settings,
            fxToBase: { ...s.settings.fxToBase, [currency]: Number(rate) || 0 },
          },
        })),

      addMember: (name) => {
        const trimmed = (name || '').trim();
        if (!trimmed) return;
        set((s) => {
          if (s.settings.members.find((m) => m.name.toLowerCase() === trimmed.toLowerCase()))
            return {};
          return {
            settings: {
              ...s.settings,
              members: [...s.settings.members, { name: trimmed }],
            },
          };
        });
      },
      removeMember: (name) =>
        set((s) => ({
          settings: {
            ...s.settings,
            members: s.settings.members.filter((m) => m.name !== name),
          },
        })),

      toggleTheme: () =>
        set((s) => ({
          settings: {
            ...s.settings,
            theme: s.settings.theme === 'dark' ? 'light' : 'dark',
          },
        })),

      // ---- Ingest ----
      // parsed: { contributions: [...], stocks: [...], realEstate: [...], privateBusiness: [...] }
      // decisions: { "kind:period": "append"|"overwrite"|"skip" }
      commitParsed: (parsed, decisions, sourceFile) => {
        const at = new Date().toISOString();
        const KIND_TO_KEY = {
          contributions: 'contributions',
          stocks: 'stocks',
          realEstate: 'realEstate',
          privateBusiness: 'privateBusiness',
        };
        const log = [];
        set((s) => {
          const next = {
            contributions: [...s.contributions],
            stocks: [...s.stocks],
            realEstate: [...s.realEstate],
            privateBusiness: [...s.privateBusiness],
          };
          for (const kind of Object.keys(parsed)) {
            const key = KIND_TO_KEY[kind];
            if (!key) continue;
            const byPeriod = groupBy(parsed[kind], 'period');
            for (const period of Object.keys(byPeriod)) {
              const decision = decisions[`${kind}:${period}`] || 'append';
              const incoming = byPeriod[period].map((r) => ({
                ...r,
                id: uid(),
                sourceFile,
                uploadedAt: at,
              }));
              if (decision === 'skip') {
                log.push({
                  id: uid(),
                  sourceFile,
                  kind,
                  period,
                  action: 'SKIP',
                  rows: 0,
                  at,
                });
                continue;
              }
              if (decision === 'overwrite') {
                next[key] = next[key].filter((r) => r.period !== period);
              }
              next[key] = next[key].concat(incoming);
              log.push({
                id: uid(),
                sourceFile,
                kind,
                period,
                action: decision.toUpperCase(),
                rows: incoming.length,
                at,
              });
            }
          }
          // collect any new members from contributions
          const newMembers = new Set(
            next.contributions.map((c) => c.member).filter(Boolean)
          );
          const existing = new Set(s.settings.members.map((m) => m.name));
          const merged = [...s.settings.members];
          for (const m of newMembers)
            if (!existing.has(m)) merged.push({ name: m });
          return {
            ...next,
            settings: { ...s.settings, members: merged },
            uploadLog: [...s.uploadLog, ...log],
          };
        });
        return log;
      },

      // ---- Manual entries ----
      addContribution: (row) =>
        set((s) => ({
          contributions: [
            ...s.contributions,
            { id: uid(), uploadedAt: new Date().toISOString(), ...row },
          ],
        })),
      addStockTxn: (row) =>
        set((s) => ({
          stocks: [
            ...s.stocks,
            { id: uid(), uploadedAt: new Date().toISOString(), ...row },
          ],
        })),
      addRealEstate: (row) =>
        set((s) => ({
          realEstate: [
            ...s.realEstate,
            { id: uid(), uploadedAt: new Date().toISOString(), ...row },
          ],
        })),
      addPrivateBusiness: (row) =>
        set((s) => ({
          privateBusiness: [
            ...s.privateBusiness,
            { id: uid(), uploadedAt: new Date().toISOString(), ...row },
          ],
        })),
      removeRow: (kind, id) =>
        set((s) => ({
          [kind]: s[kind].filter((r) => r.id !== id),
        })),

      // ---- Prices ----
      setPrice: (key, payload) =>
        set((s) => ({
          priceCache: {
            ...s.priceCache,
            [key]: { ...payload, asOf: new Date().toISOString() },
          },
        })),
      setPrices: (entries) =>
        set((s) => {
          const next = { ...s.priceCache };
          const at = new Date().toISOString();
          for (const [k, v] of Object.entries(entries))
            next[k] = { ...v, asOf: at };
          return { priceCache: next };
        }),

      // ---- Reset ----
      resetAll: () =>
        set(() => ({
          contributions: [],
          stocks: [],
          realEstate: [],
          privateBusiness: [],
          uploadLog: [],
          priceCache: {},
        })),
      loadSnapshot: (snap) =>
        set(() => ({
          contributions: snap.contributions || [],
          stocks: snap.stocks || [],
          realEstate: snap.realEstate || [],
          privateBusiness: snap.privateBusiness || [],
          uploadLog: snap.uploadLog || [],
          priceCache: snap.priceCache || {},
          settings: { ...DEFAULT_SETTINGS, ...(snap.settings || {}) },
        })),
    }),
    {
      name: 'foid:state',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    }
  )
);

function groupBy(arr, key) {
  const out = {};
  for (const r of arr) {
    const k = r[key];
    if (!out[k]) out[k] = [];
    out[k].push(r);
  }
  return out;
}
