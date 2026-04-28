import { MARKETS } from '../store/useStore.js';

export function fxToBase(amount, fromCurrency, settings) {
  if (amount == null) return 0;
  const base = settings.baseCurrency || 'USD';
  if (!fromCurrency || fromCurrency === base) {
    if (fromCurrency === base) return amount;
    return amount; // assume base
  }
  const fxFrom = settings.fxToBase[fromCurrency];
  const fxBase = settings.fxToBase[base];
  if (!fxFrom || !fxBase) return amount; // best effort
  // fxToBase[X] is the value of 1 X in USD. Convert to base by dividing.
  const inUsd = amount * fxFrom;
  return inUsd / fxBase;
}

export function ownershipTable(contributions, settings) {
  if (!contributions || contributions.length === 0) return [];
  const totals = new Map();
  for (const c of contributions) {
    const v = fxToBase(c.amount, c.currency || 'USD', settings);
    totals.set(c.member, (totals.get(c.member) || 0) + v);
  }
  const grand = Array.from(totals.values()).reduce((a, b) => a + b, 0);
  return Array.from(totals.entries())
    .map(([member, total]) => ({
      member,
      totalContributed: total,
      ownershipPct: grand > 0 ? (total / grand) * 100 : 0,
    }))
    .sort((a, b) => b.totalContributed - a.totalContributed);
}

// Aggregate stock_transactions into open positions (BUY-SELL, weighted avg cost on BUYs).
export function stockPositions(stockTxns) {
  if (!stockTxns || stockTxns.length === 0) return [];
  const map = new Map();
  for (const t of stockTxns) {
    const key = `${t.market}:${t.ticker}`;
    const sign = t.side === 'SELL' ? -1 : 1;
    const buyQty = t.side === 'BUY' ? Number(t.quantity) : 0;
    const buyValue =
      t.side === 'BUY' ? Number(t.quantity) * Number(t.price) + (Number(t.fees) || 0) : 0;
    const cur =
      map.get(key) ||
      {
        market: t.market,
        ticker: t.ticker,
        name: t.name || t.ticker,
        currency:
          t.currency || (MARKETS[t.market] && MARKETS[t.market].currency) || 'USD',
        quantity: 0,
        buyQty: 0,
        buyValue: 0,
      };
    cur.quantity += sign * Number(t.quantity);
    cur.buyQty += buyQty;
    cur.buyValue += buyValue;
    if (t.name) cur.name = t.name;
    if (t.currency) cur.currency = t.currency;
    map.set(key, cur);
  }
  return Array.from(map.values())
    .filter((p) => p.quantity > 1e-9)
    .map((p) => {
      const avgCost = p.buyQty > 0 ? p.buyValue / p.buyQty : 0;
      const costBasis = avgCost * Math.max(p.quantity, 0);
      return {
        market: p.market,
        ticker: p.ticker,
        name: p.name,
        currency: p.currency,
        quantity: p.quantity,
        avgCost,
        costBasis,
      };
    })
    .sort((a, b) => b.costBasis - a.costBasis);
}

export function stocksWithPrices(stockTxns, priceCache, settings) {
  const positions = stockPositions(stockTxns);
  return positions.map((p) => {
    const cacheKey = `${p.market}:${p.ticker}`;
    const cached = priceCache[cacheKey];
    const currentPrice = cached?.price ?? p.avgCost;
    const stale = !cached || (Date.now() - new Date(cached.asOf).getTime()) > 1000 * 60 * 60 * 6;
    const marketValueNative = currentPrice * p.quantity;
    const costBasisBase = fxToBase(p.costBasis, p.currency, settings);
    const marketValue = fxToBase(marketValueNative, p.currency, settings);
    const unrealizedPL = marketValue - costBasisBase;
    const unrealizedPLPct = costBasisBase > 0 ? (unrealizedPL / costBasisBase) * 100 : 0;
    return {
      ...p,
      currentPrice,
      priceAsOf: cached?.asOf || null,
      priceStale: stale,
      marketValueNative,
      costBasisBase,
      marketValue,
      unrealizedPL,
      unrealizedPLPct,
    };
  });
}

export function realEstateValues(rows, settings) {
  if (!rows || rows.length === 0) return [];
  const today = new Date();
  return rows.map((r) => {
    const investedBase = fxToBase(r.investmentAmount, r.currency || 'USD', settings);
    const yearsHeld = Math.max(
      (today.getTime() - new Date(r.date).getTime()) / (365.25 * 86400 * 1000),
      0
    );
    const accruedIncome = (investedBase * Number(r.annualRoiPct)) / 100 * yearsHeld;
    const valueBase = investedBase + accruedIncome;
    return { ...r, investedBase, yearsHeld, accruedIncome, valueBase };
  });
}

export function privateBusinessValues(rows, settings) {
  if (!rows || rows.length === 0) return [];
  return rows.map((r) => {
    const investedBase = fxToBase(r.capitalInvested, r.currency || 'USD', settings);
    let valueBase = investedBase;
    if (r.currentValuation != null) {
      const valuationBase = fxToBase(r.currentValuation, r.currency || 'USD', settings);
      valueBase = valuationBase * (Number(r.ownershipPct) / 100);
    }
    return { ...r, investedBase, valueBase };
  });
}

export function portfolioTotals(state, priceCache, settings) {
  const stocks = stocksWithPrices(state.stocks, priceCache, settings);
  const re = realEstateValues(state.realEstate, settings);
  const pb = privateBusinessValues(state.privateBusiness, settings);
  const stocksValue = stocks.reduce((a, b) => a + (b.marketValue || 0), 0);
  const stocksCost = stocks.reduce((a, b) => a + (b.costBasisBase || 0), 0);
  const reValue = re.reduce((a, b) => a + (b.valueBase || 0), 0);
  const reCost = re.reduce((a, b) => a + (b.investedBase || 0), 0);
  const pbValue = pb.reduce((a, b) => a + (b.valueBase || 0), 0);
  const pbCost = pb.reduce((a, b) => a + (b.investedBase || 0), 0);
  const totalContributions = state.contributions.reduce(
    (a, c) => a + fxToBase(c.amount, c.currency || 'USD', settings),
    0
  );
  const invested = stocksCost + reCost + pbCost;
  const cash = Math.max(totalContributions - invested, 0);
  const totalValue = stocksValue + reValue + pbValue + cash;
  return {
    stocksValue,
    stocksCost,
    realEstateValue: reValue,
    realEstateCost: reCost,
    privateBusinessValue: pbValue,
    privateBusinessCost: pbCost,
    cash,
    totalContributions,
    totalValue,
    totalPL: totalValue - totalContributions,
    totalPLPct:
      totalContributions > 0
        ? ((totalValue - totalContributions) / totalContributions) * 100
        : 0,
  };
}

export function memberBreakdown(state, priceCache, settings) {
  const own = ownershipTable(state.contributions, settings);
  const totals = portfolioTotals(state, priceCache, settings);
  return own.map((o) => ({
    ...o,
    netWorth: (o.ownershipPct / 100) * totals.totalValue,
    stocksShare: (o.ownershipPct / 100) * totals.stocksValue,
    realEstateShare: (o.ownershipPct / 100) * totals.realEstateValue,
    privateBusinessShare: (o.ownershipPct / 100) * totals.privateBusinessValue,
    cashShare: (o.ownershipPct / 100) * totals.cash,
    pl: (o.ownershipPct / 100) * totals.totalValue - o.totalContributed,
  }));
}

// Build monthly time series of contributions (cumulative) and approximated portfolio value.
export function monthlyTimeline(state, settings) {
  if (!state.contributions || state.contributions.length === 0) return [];
  const sorted = [...state.contributions].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const minP = sorted[0].period;
  const maxP = sorted[sorted.length - 1].period;
  const months = enumerateMonths(minP, maxP);
  const cumByMonth = {};
  let cum = 0;
  const byMonth = sorted.reduce((acc, c) => {
    const v = fxToBase(c.amount, c.currency || 'USD', settings);
    acc[c.period] = (acc[c.period] || 0) + v;
    return acc;
  }, {});
  for (const m of months) {
    cum += byMonth[m] || 0;
    cumByMonth[m] = cum;
  }
  return months.map((m) => ({
    period: m,
    deposits: byMonth[m] || 0,
    cumulative: cumByMonth[m],
  }));
}

function enumerateMonths(from, to) {
  const [y1, m1] = from.split('-').map(Number);
  const [y2, m2] = to.split('-').map(Number);
  const out = [];
  let y = y1;
  let m = m1;
  while (y < y2 || (y === y2 && m <= m2)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}
