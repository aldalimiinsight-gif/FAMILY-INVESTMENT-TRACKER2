import * as XLSX from 'xlsx';
import Papa from 'papaparse';

const KIND_ALIASES = {
  contributions: 'contributions',
  contribution: 'contributions',
  deposits: 'contributions',
  members: 'contributions',
  stocks: 'stocks',
  stock: 'stocks',
  equities: 'stocks',
  shares: 'stocks',
  real_estate: 'realEstate',
  realestate: 'realEstate',
  property: 'realEstate',
  stake: 'realEstate',
  private_business: 'privateBusiness',
  privatebusiness: 'privateBusiness',
  business: 'privateBusiness',
  ventures: 'privateBusiness',
};

const REQUIRED = {
  contributions: ['date', 'member', 'amount'],
  stocks: ['date', 'market', 'ticker', 'quantity', 'price'],
  realEstate: ['date', 'property_name', 'investment_amount', 'annual_roi_pct'],
  privateBusiness: [
    'date',
    'business_name',
    'capital_invested',
    'ownership_pct',
  ],
};

function normalizeKey(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

function normalizeRow(row) {
  const out = {};
  for (const k of Object.keys(row)) {
    out[normalizeKey(k)] = row[k];
  }
  return out;
}

function guessKind(columns) {
  const cols = new Set(columns);
  for (const [kind, req] of Object.entries(REQUIRED)) {
    if (req.every((c) => cols.has(c))) return kind;
  }
  return null;
}

function toIsoDate(v) {
  if (v == null || v === '') return null;
  // Excel serial number
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const epoch = new Date(Date.UTC(1899, 11, 30));
    return new Date(epoch.getTime() + v * 86400000).toISOString().slice(0, 10);
  }
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  // YYYY-MM-DD or YYYY/MM/DD or MM/DD/YYYY
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return null;
}

function toPeriod(isoDate) {
  return isoDate ? isoDate.slice(0, 7) : null;
}

function toNum(v, fallback = null) {
  if (v == null || v === '') return fallback;
  if (typeof v === 'number') return v;
  const cleaned = String(v).replace(/[, $]/g, '');
  const n = Number(cleaned);
  return isNaN(n) ? fallback : n;
}

function mapRow(kind, row) {
  const date = toIsoDate(row.date);
  if (!date) return null;
  const period = toPeriod(date);
  const base = { date, period, notes: row.notes || null };
  if (kind === 'contributions') {
    const amount = toNum(row.amount);
    if (amount == null) return null;
    return {
      ...base,
      member: String(row.member || '').trim(),
      amount,
      currency: String(row.currency || 'USD').toUpperCase(),
    };
  }
  if (kind === 'stocks') {
    const qty = toNum(row.quantity);
    const price = toNum(row.price);
    if (qty == null || price == null) return null;
    let side = String(row.side || 'BUY').toUpperCase();
    if (side !== 'BUY' && side !== 'SELL') side = 'BUY';
    return {
      ...base,
      market: String(row.market || 'US').toUpperCase(),
      ticker: String(row.ticker || '').trim().toUpperCase(),
      name: row.name ? String(row.name).trim() : null,
      side,
      quantity: qty,
      price,
      fees: toNum(row.fees, 0) || 0,
      currency: row.currency ? String(row.currency).toUpperCase() : null,
    };
  }
  if (kind === 'realEstate') {
    const amt = toNum(row.investment_amount);
    const roi = toNum(row.annual_roi_pct);
    if (amt == null || roi == null) return null;
    return {
      ...base,
      propertyName: String(row.property_name || '').trim(),
      investmentAmount: amt,
      annualRoiPct: roi,
      currency: String(row.currency || 'USD').toUpperCase(),
    };
  }
  if (kind === 'privateBusiness') {
    const cap = toNum(row.capital_invested);
    const own = toNum(row.ownership_pct);
    if (cap == null || own == null) return null;
    return {
      ...base,
      businessName: String(row.business_name || '').trim(),
      capitalInvested: cap,
      ownershipPct: own,
      currentValuation: toNum(row.current_valuation, null),
      currency: String(row.currency || 'USD').toUpperCase(),
    };
  }
  return null;
}

export async function parseFile(file) {
  const name = (file.name || 'uploaded').toLowerCase();
  let sheets = {};
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array', cellDates: true });
    for (const sheetName of wb.SheetNames) {
      const ws = wb.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(ws, { defval: '' });
      sheets[sheetName] = json;
    }
  } else if (name.endsWith('.csv')) {
    const text = await file.text();
    const parsed = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
    });
    sheets['_'] = parsed.data;
  } else if (name.endsWith('.json')) {
    const text = await file.text();
    const data = JSON.parse(text);
    if (Array.isArray(data)) sheets['_'] = data;
    else if (data && typeof data === 'object') {
      for (const k of Object.keys(data))
        if (Array.isArray(data[k])) sheets[k] = data[k];
    }
  } else {
    throw new Error('Unsupported file type. Use .xlsx, .csv, or .json.');
  }

  const out = {};
  const errors = [];

  for (const [sheetName, rows] of Object.entries(sheets)) {
    if (!rows || rows.length === 0) continue;
    const normalized = rows.map(normalizeRow);
    const sheetKey = normalizeKey(sheetName);
    const kindFromName = KIND_ALIASES[sheetKey];
    const kind = kindFromName || guessKind(Object.keys(normalized[0]));
    if (!kind) continue;
    const required = REQUIRED[kind];
    const missing = required.filter(
      (c) => !Object.prototype.hasOwnProperty.call(normalized[0], c)
    );
    if (missing.length) {
      errors.push(
        `Sheet "${sheetName}" (kind=${kind}) is missing columns: ${missing.join(
          ', '
        )}`
      );
      continue;
    }
    const mapped = normalized
      .map((r) => mapRow(kind, r))
      .filter(Boolean);
    if (!mapped.length) continue;
    out[kind] = (out[kind] || []).concat(mapped);
  }

  if (Object.keys(out).length === 0) {
    const hint = errors.length
      ? `\nDetails:\n - ${errors.join('\n - ')}`
      : '\nExpected sheets named: contributions, stocks, real_estate, private_business';
    throw new Error('No recognizable rows found in the file.' + hint);
  }

  return { parsed: out, errors };
}

// Detect conflicts: returns array of { kind, period, incoming, existing, hasConflict }
export function detectConflicts(parsed, state) {
  const KIND_TO_KEY = {
    contributions: 'contributions',
    stocks: 'stocks',
    realEstate: 'realEstate',
    privateBusiness: 'privateBusiness',
  };
  const out = [];
  for (const kind of Object.keys(parsed)) {
    const byPeriod = {};
    for (const r of parsed[kind]) {
      byPeriod[r.period] = (byPeriod[r.period] || 0) + 1;
    }
    const arr = state[KIND_TO_KEY[kind]] || [];
    for (const period of Object.keys(byPeriod)) {
      const existing = arr.filter((r) => r.period === period).length;
      out.push({
        kind,
        period,
        incoming: byPeriod[period],
        existing,
        hasConflict: existing > 0,
      });
    }
  }
  return out.sort(
    (a, b) =>
      a.kind.localeCompare(b.kind) || a.period.localeCompare(b.period)
  );
}

export const KIND_LABELS = {
  contributions: 'Contributions',
  stocks: 'Stock transactions',
  realEstate: 'Real estate',
  privateBusiness: 'Private business',
};
