// Sample / illustrative financial-ratios dataset. In a production deployment
// the /api/fundamentals Netlify function would source this from a fundamentals
// data provider. For local-first use we ship a curated set of well-known names
// so the Stock Analysis page is fully functional out of the box, and a clear
// fallback message appears when the requested ticker is not in the dataset.

const SECTOR_BENCHMARKS = {
  'Technology': {
    pe: 28, evEbitda: 18, pb: 6, roe: 22, roic: 18,
    netMargin: 22, debtEquity: 0.6, current: 1.5, fcfYield: 3.5, divYield: 0.8,
  },
  'Banking': {
    pe: 11, evEbitda: 9, pb: 1.2, roe: 14, roic: 9,
    netMargin: 28, debtEquity: 1.8, current: 1.1, fcfYield: 6.5, divYield: 4.5,
  },
  'Energy': {
    pe: 12, evEbitda: 6, pb: 1.6, roe: 14, roic: 11,
    netMargin: 14, debtEquity: 0.5, current: 1.3, fcfYield: 7.0, divYield: 4.0,
  },
  'Telecom': {
    pe: 14, evEbitda: 7, pb: 2.0, roe: 13, roic: 9,
    netMargin: 13, debtEquity: 1.4, current: 1.0, fcfYield: 6.0, divYield: 4.5,
  },
  'Consumer': {
    pe: 22, evEbitda: 14, pb: 4.5, roe: 18, roic: 14,
    netMargin: 11, debtEquity: 0.7, current: 1.3, fcfYield: 4.0, divYield: 1.8,
  },
  'Diversified': {
    pe: 16, evEbitda: 10, pb: 2.2, roe: 12, roic: 9,
    netMargin: 12, debtEquity: 0.8, current: 1.3, fcfYield: 5.0, divYield: 3.0,
  },
};

function years(from, to) {
  const out = [];
  for (let y = from; y <= to; y += 1) out.push(y);
  return out;
}

// Synthesize a plausible 5-year ratio history around a sector-aware center.
function synthesize(symbol, market, sector, fromYear, toYear) {
  const base = SECTOR_BENCHMARKS[sector] || SECTOR_BENCHMARKS.Diversified;
  // Deterministic per-symbol jitter
  let seed = 0;
  for (const c of symbol) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  function rnd(i) {
    const x = Math.sin(seed + i * 17.13) * 10000;
    return x - Math.floor(x);
  }
  const yrs = years(fromYear, toYear);
  return yrs.map((y, i) => {
    const drift = (rnd(i) - 0.5) * 0.3;
    return {
      year: y,
      pe: round(base.pe * (1 + drift), 1),
      evEbitda: round(base.evEbitda * (1 + drift * 0.8), 1),
      pb: round(base.pb * (1 + drift * 0.6), 2),
      roe: round(base.roe * (1 + drift * 0.4), 1),
      roic: round(base.roic * (1 + drift * 0.4), 1),
      netMargin: round(base.netMargin * (1 + drift * 0.3), 1),
      debtEquity: round(base.debtEquity * (1 + drift * 0.5), 2),
      current: round(base.current * (1 + drift * 0.2), 2),
      fcfYield: round(base.fcfYield * (1 + drift * 0.5), 2),
      divYield: round(base.divYield * (1 + drift * 0.4), 2),
    };
  });
}

function round(v, d) {
  const p = Math.pow(10, d);
  return Math.round(v * p) / p;
}

const KNOWN = {
  // US
  'US:AAPL': { name: 'Apple Inc.', sector: 'Technology', region: 'US' },
  'US:MSFT': { name: 'Microsoft', sector: 'Technology', region: 'US' },
  'US:GOOGL': { name: 'Alphabet', sector: 'Technology', region: 'US' },
  'US:AMZN': { name: 'Amazon', sector: 'Consumer', region: 'US' },
  'US:NVDA': { name: 'NVIDIA', sector: 'Technology', region: 'US' },
  'US:META': { name: 'Meta Platforms', sector: 'Technology', region: 'US' },
  'US:JPM': { name: 'JPMorgan Chase', sector: 'Banking', region: 'US' },
  'US:XOM': { name: 'Exxon Mobil', sector: 'Energy', region: 'US' },
  'US:KO': { name: 'Coca-Cola', sector: 'Consumer', region: 'US' },
  'US:V': { name: 'Visa', sector: 'Banking', region: 'US' },
  // Qatar
  'QSE:QNBK': { name: 'Qatar National Bank', sector: 'Banking', region: 'Qatar' },
  'QSE:IQCD': { name: 'Industries Qatar', sector: 'Diversified', region: 'Qatar' },
  'QSE:QFLS': { name: 'Qatar Fuel (WOQOD)', sector: 'Energy', region: 'Qatar' },
  'QSE:ORDS': { name: 'Ooredoo', sector: 'Telecom', region: 'Qatar' },
  'QSE:CBQK': { name: 'Commercial Bank of Qatar', sector: 'Banking', region: 'Qatar' },
  'QSE:MARK': { name: 'Masraf Al Rayan', sector: 'Banking', region: 'Qatar' },
  // Saudi Tadawul
  'TADAWUL:2222': { name: 'Saudi Aramco', sector: 'Energy', region: 'Saudi' },
  'TADAWUL:1120': { name: 'Al Rajhi Bank', sector: 'Banking', region: 'Saudi' },
  'TADAWUL:7010': { name: 'STC', sector: 'Telecom', region: 'Saudi' },
  'TADAWUL:2010': { name: 'SABIC', sector: 'Diversified', region: 'Saudi' },
  'TADAWUL:1180': { name: 'Saudi National Bank', sector: 'Banking', region: 'Saudi' },
};

export function getRatioBundle(market, ticker, fromYear, toYear) {
  const key = `${market.toUpperCase()}:${ticker.toUpperCase()}`;
  const meta = KNOWN[key] || {
    name: ticker.toUpperCase(),
    sector: 'Diversified',
    region: market === 'US' ? 'US' : market === 'QSE' ? 'Qatar' : 'Saudi',
  };
  const rows = synthesize(ticker.toUpperCase(), market, meta.sector, fromYear, toYear);
  const benchmark = SECTOR_BENCHMARKS[meta.sector] || SECTOR_BENCHMARKS.Diversified;
  const isKnown = !!KNOWN[key];
  return { meta: { ...meta, market, ticker: ticker.toUpperCase() }, rows, benchmark, isKnown };
}

// Score a buy/hold/sell based on the latest year vs sector benchmark.
export function verdict(latest, benchmark) {
  if (!latest || !benchmark) return { label: 'HOLD', score: 0, reasons: [] };
  let score = 0;
  const reasons = [];
  // Cheaper than sector P/E and EV/EBITDA → bullish
  if (latest.pe < benchmark.pe * 0.9) {
    score += 1;
    reasons.push(`P/E ${latest.pe} below sector ${benchmark.pe}`);
  } else if (latest.pe > benchmark.pe * 1.15) {
    score -= 1;
    reasons.push(`P/E ${latest.pe} stretched vs sector ${benchmark.pe}`);
  }
  if (latest.evEbitda < benchmark.evEbitda * 0.9) score += 1;
  else if (latest.evEbitda > benchmark.evEbitda * 1.2) score -= 1;
  // Quality
  if (latest.roe > benchmark.roe * 1.1) {
    score += 1;
    reasons.push(`ROE ${latest.roe}% above sector ${benchmark.roe}%`);
  } else if (latest.roe < benchmark.roe * 0.8) score -= 1;
  if (latest.roic > benchmark.roic * 1.1) score += 1;
  if (latest.netMargin > benchmark.netMargin * 1.1) score += 1;
  // Risk
  if (latest.debtEquity > benchmark.debtEquity * 1.5) {
    score -= 1;
    reasons.push(`Leverage above sector average`);
  }
  if (latest.current < 1) score -= 1;
  // Income / cash
  if (latest.fcfYield > benchmark.fcfYield) score += 1;
  if (latest.divYield > benchmark.divYield) score += 0.5;

  let label = 'HOLD';
  if (score >= 2.5) label = 'BUY';
  else if (score <= -1.5) label = 'SELL';
  return { label, score, reasons };
}

export const RATIO_LABELS = [
  { key: 'pe', label: 'P/E Ratio', kind: 'low_good' },
  { key: 'evEbitda', label: 'EV / EBITDA', kind: 'low_good' },
  { key: 'pb', label: 'P/B Ratio', kind: 'low_good' },
  { key: 'roe', label: 'Return on Equity', kind: 'high_good', suffix: '%' },
  { key: 'roic', label: 'Return on Invested Capital', kind: 'high_good', suffix: '%' },
  { key: 'netMargin', label: 'Net Profit Margin', kind: 'high_good', suffix: '%' },
  { key: 'debtEquity', label: 'Debt / Equity', kind: 'low_good' },
  { key: 'current', label: 'Current Ratio', kind: 'high_good' },
  { key: 'fcfYield', label: 'Free Cash Flow Yield', kind: 'high_good', suffix: '%' },
  { key: 'divYield', label: 'Dividend Yield', kind: 'high_good', suffix: '%' },
];

export function ratiosToMarkdown(bundle) {
  const { meta, rows, benchmark } = bundle;
  const header = ['Ratio', ...rows.map((r) => r.year), 'Sector Avg'];
  const lines = [`### ${meta.name} (${meta.market}:${meta.ticker}) — ${meta.sector}`, ''];
  lines.push('| ' + header.join(' | ') + ' |');
  lines.push('|' + header.map(() => '---').join('|') + '|');
  for (const r of RATIO_LABELS) {
    const cells = rows.map((row) => formatCell(row[r.key], r.suffix));
    const bench = formatCell(benchmark[r.key], r.suffix);
    lines.push('| ' + [r.label, ...cells, bench].join(' | ') + ' |');
  }
  return lines.join('\n');
}

function formatCell(v, suffix = '') {
  if (v == null || isNaN(v)) return '—';
  return `${v}${suffix}`;
}
