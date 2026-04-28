// Demo dataset so first-run users see something meaningful.
export function loadSampleData(store) {
  const today = new Date();
  const ym = (offset) => {
    const d = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const dt = (period, day = 5) => `${period}-${String(day).padStart(2, '0')}`;

  const contributions = [
    { period: ym(-5), member: 'Father', amount: 50000 },
    { period: ym(-5), member: 'Mother', amount: 30000 },
    { period: ym(-5), member: 'Son A', amount: 10000 },
    { period: ym(-4), member: 'Father', amount: 20000 },
    { period: ym(-4), member: 'Mother', amount: 10000 },
    { period: ym(-3), member: 'Father', amount: 25000 },
    { period: ym(-3), member: 'Daughter', amount: 8000 },
    { period: ym(-2), member: 'Father', amount: 15000 },
    { period: ym(-2), member: 'Son A', amount: 6000 },
    { period: ym(-1), member: 'Father', amount: 18000 },
    { period: ym(-1), member: 'Mother', amount: 12000 },
    { period: ym(-1), member: 'Daughter', amount: 5000 },
  ].map((r) => ({
    ...r,
    date: dt(r.period, 5),
    currency: 'USD',
    sourceFile: 'sample-data',
    uploadedAt: new Date().toISOString(),
    id: rid(),
  }));

  const stocks = [
    { period: ym(-5), market: 'US', ticker: 'AAPL', name: 'Apple Inc.', side: 'BUY', quantity: 50, price: 175, fees: 5, currency: 'USD' },
    { period: ym(-4), market: 'US', ticker: 'MSFT', name: 'Microsoft', side: 'BUY', quantity: 30, price: 320, fees: 5, currency: 'USD' },
    { period: ym(-3), market: 'QSE', ticker: 'QNBK', name: 'Qatar National Bank', side: 'BUY', quantity: 800, price: 16.5, fees: 0, currency: 'QAR' },
    { period: ym(-3), market: 'TADAWUL', ticker: '2222', name: 'Saudi Aramco', side: 'BUY', quantity: 200, price: 32, fees: 0, currency: 'SAR' },
    { period: ym(-2), market: 'US', ticker: 'NVDA', name: 'NVIDIA', side: 'BUY', quantity: 15, price: 480, fees: 5, currency: 'USD' },
    { period: ym(-1), market: 'QSE', ticker: 'IQCD', name: 'Industries Qatar', side: 'BUY', quantity: 500, price: 13.2, fees: 0, currency: 'QAR' },
  ].map((r) => ({
    ...r,
    date: dt(r.period, 12),
    sourceFile: 'sample-data',
    uploadedAt: new Date().toISOString(),
    id: rid(),
  }));

  const realEstate = [
    { period: ym(-4), propertyName: 'Stake — Marina Tower', investmentAmount: 15000, annualRoiPct: 8.2, currency: 'AED' },
    { period: ym(-2), propertyName: 'Stake — Downtown Loft', investmentAmount: 25000, annualRoiPct: 7.5, currency: 'AED' },
    { period: ym(-1), propertyName: 'Stake — Palm Residence', investmentAmount: 18000, annualRoiPct: 9.1, currency: 'AED' },
  ].map((r) => ({
    ...r,
    date: dt(r.period, 20),
    sourceFile: 'sample-data',
    uploadedAt: new Date().toISOString(),
    id: rid(),
  }));

  const privateBusiness = [
    {
      period: ym(-5),
      businessName: 'Family Trading Co.',
      capitalInvested: 60000,
      ownershipPct: 25,
      currentValuation: 320000,
      currency: 'USD',
    },
    {
      period: ym(-2),
      businessName: 'Cafe Venture',
      capitalInvested: 20000,
      ownershipPct: 40,
      currentValuation: 70000,
      currency: 'USD',
    },
  ].map((r) => ({
    ...r,
    date: dt(r.period, 15),
    sourceFile: 'sample-data',
    uploadedAt: new Date().toISOString(),
    id: rid(),
  }));

  store.loadSnapshot({
    contributions,
    stocks,
    realEstate,
    privateBusiness,
    uploadLog: [
      {
        id: rid(),
        sourceFile: 'sample-data',
        kind: 'demo',
        period: ym(-1),
        action: 'LOADED',
        rows:
          contributions.length +
          stocks.length +
          realEstate.length +
          privateBusiness.length,
        at: new Date().toISOString(),
      },
    ],
    priceCache: {},
    settings: {
      ...store.settings,
      members: Array.from(new Set(contributions.map((c) => c.member))).map((n) => ({ name: n })),
    },
  });
}

function rid() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).toUpperCase();
}
