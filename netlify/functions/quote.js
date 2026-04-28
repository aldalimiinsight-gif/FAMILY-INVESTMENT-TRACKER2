// Netlify Function: /api/quote?symbols=AAPL,MSFT,QNBK.QA
// Proxies a public Yahoo Finance quote endpoint to avoid browser CORS limits.
// Response shape: { quotes: { SYMBOL: { price, currency, name } } }

export default async (req) => {
  try {
    const url = new URL(req.url);
    const raw = url.searchParams.get('symbols') || '';
    const symbols = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 50);

    if (symbols.length === 0) {
      return json({ quotes: {} });
    }

    const apiUrl =
      'https://query1.finance.yahoo.com/v7/finance/quote?symbols=' +
      encodeURIComponent(symbols.join(','));

    const upstream = await fetch(apiUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; FamilyOfficeDashboard/1.0; +https://github.com/)',
        Accept: 'application/json',
      },
    });

    if (!upstream.ok) {
      return json(
        { error: `Upstream returned ${upstream.status}`, quotes: {} },
        upstream.status
      );
    }

    const data = await upstream.json();
    const results = data?.quoteResponse?.result || [];
    const quotes = {};
    for (const r of results) {
      const sym = r.symbol;
      const price =
        r.regularMarketPrice ?? r.postMarketPrice ?? r.preMarketPrice ?? null;
      if (price == null) continue;
      quotes[sym] = {
        price,
        currency: r.currency || null,
        name: r.shortName || r.longName || sym,
      };
    }

    return json({ quotes }, 200, {
      'Cache-Control': 'public, max-age=60',
    });
  } catch (e) {
    return json({ error: e.message, quotes: {} }, 500);
  }
};

function json(payload, status = 200, extra = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      ...extra,
    },
  });
}
