# Family Office Investment Dashboard

A private, local-first React web app for tracking a multi-asset family
portfolio across **Stocks, Real Estate, and Private Business**, with
fractional family ownership.

> Privacy by design: your portfolio data is parsed in the browser and stored in
> `localStorage` only. Nothing is uploaded to any server.

---

## Features

- **Dashboard** — total value, P/L, allocation, growth, top movers, profit alerts
- **Upload Data** — drag & drop `.xlsx` / `.csv` / `.json`, with append / overwrite / skip per `(section, month)` to avoid duplicates
- **Stocks** — multi-market positions (US, QSE, Tadawul), avg cost, current price, unrealized P/L, manual entry
- **Stock Analysis** — 10-ratio framework over a selectable year range, sector benchmarks (US S&P / GCC), trend charts, copy-to-Markdown, Buy/Hold/Sell verdict
- **Real Estate** — Stake App style ledger with annual ROI accrual
- **Private Business** — capital invested, ownership %, optional valuation
- **Family Equity** — ownership % per member from cumulative contributions, applied to current value to derive each member's net worth
- **Summary Report** — printable one-page executive summary in plain language
- **Settings** — base currency, FX rates, alert threshold slider, member management, JSON backup / restore, demo data

---

## Stack

- React 18 + Vite
- Tailwind CSS (dark / light mode)
- Zustand (persisted to `localStorage`)
- Recharts (pie / area / line / bar)
- SheetJS (`xlsx`) and PapaParse (csv) for in-browser file parsing
- Netlify Functions for the live-quote proxy (`/api/quote`)

---

## Run locally

```bash
npm install
npm run dev
```

The app opens at `http://localhost:5173`. To exercise the live-quote feature
locally, run with the Netlify CLI: `npx netlify dev`.

## Deploy to Netlify

The repo includes `netlify.toml`. From the Netlify UI choose
**Add new site → Import from Git** and pick this repository — defaults handle
everything (build command `npm run build`, publish dir `dist`,
functions dir `netlify/functions`).

## Data file format

Upload an Excel workbook with sheets named:

- `contributions` — `date, member, amount[, currency, notes]`
- `stocks` — `date, market, ticker, quantity, price[, name, side, fees, currency, notes]`
- `real_estate` — `date, property_name, investment_amount, annual_roi_pct[, currency, notes]`
- `private_business` — `date, business_name, capital_invested, ownership_pct[, current_valuation, currency, notes]`

CSVs (single section) and JSON (`{ "stocks": [...], ... }`) are also accepted.
A working template is one click away on the **Upload Data** page.
