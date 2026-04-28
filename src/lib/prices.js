import { MARKETS } from '../store/useStore.js';

export function yahooSymbol(market, ticker) {
  const suffix = (MARKETS[market] && MARKETS[market].suffix) || '';
  return `${ticker}${suffix}`;
}

// Use the Netlify function /api/quote?symbols=AAPL,MSFT,QNBK.QA
// In dev (without functions), the request may fail and we fall back to cached prices.
export async function fetchQuotes(symbols) {
  if (!symbols || symbols.length === 0) return {};
  const url = `/api/quote?symbols=${encodeURIComponent(symbols.join(','))}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Quote API returned ${res.status}`);
  }
  const data = await res.json();
  // Expected: { quotes: { SYMBOL: { price, currency, name } } }
  return data.quotes || {};
}

export async function refreshPrices(positions, setPrices) {
  if (!positions.length) return { ok: 0, failed: 0 };
  const symbols = positions.map((p) => yahooSymbol(p.market, p.ticker));
  const map = {};
  let ok = 0;
  let failed = 0;
  try {
    const quotes = await fetchQuotes(symbols);
    for (const p of positions) {
      const sym = yahooSymbol(p.market, p.ticker);
      const q = quotes[sym];
      const cacheKey = `${p.market}:${p.ticker}`;
      if (q && q.price != null) {
        map[cacheKey] = {
          price: Number(q.price),
          currency: q.currency || p.currency,
          name: q.name || p.name,
        };
        ok += 1;
      } else {
        failed += 1;
      }
    }
    setPrices(map);
    return { ok, failed };
  } catch (e) {
    console.error('refreshPrices error', e);
    return { ok: 0, failed: positions.length, error: e.message };
  }
}
