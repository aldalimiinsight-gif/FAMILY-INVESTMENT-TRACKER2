"""Stock Market Tracker — multi-market positions with P/L and alerts."""
from __future__ import annotations

import pandas as pd
import streamlit as st

from core import alerts, charts, family, storage
from core.config import MARKETS

st.set_page_config(page_title="Stocks", page_icon="📈", layout="wide")
storage.init_db()

st.title("📈 Stock Market Tracker")
st.caption("Qatar (QSE), Saudi (Tadawul), and US markets — purchase history, current prices, P/L.")

cols = st.columns([1, 1, 2])
refresh = cols[0].button("🔄 Refresh prices", type="primary", use_container_width=True)
market_filter = cols[1].selectbox(
    "Market",
    options=["All", *MARKETS.keys()],
    format_func=lambda k: MARKETS[k]["label"] if k in MARKETS else k,
)
threshold_input = cols[2].slider(
    "Profit alert threshold (%)",
    min_value=5, max_value=100,
    value=int(float(storage.get_setting("alert_profit_pct"))),
    step=1,
)
if threshold_input != int(float(storage.get_setting("alert_profit_pct"))):
    storage.set_setting("alert_profit_pct", threshold_input)

with st.spinner("Fetching market data…"):
    positions = family.stocks_with_prices(force=refresh)

if positions.empty:
    st.info("No stock transactions yet. Upload a file with a `stocks` sheet.")
    st.stop()

if market_filter != "All":
    positions = positions[positions["market"] == market_filter].reset_index(drop=True)

base = family.base_currency()
hits = {a["ticker"] for a in alerts.stock_alerts(positions)}

display = positions.copy()
display["alert"] = display["ticker"].map(lambda t: "🚨" if t in hits else "")
display["market"] = display["market"].map(lambda m: MARKETS.get(m, {}).get("label", m))
for col in ("avg_cost", "current_price", "market_value_native"):
    display[col] = display[col].map(lambda v: f"{v:,.2f}" if pd.notna(v) else "—")
for col in ("cost_basis_base", "market_value", "unrealized_pl"):
    display[col] = display[col].map(lambda v: f"{base} {v:,.0f}")
display["unrealized_pl_pct"] = display["unrealized_pl_pct"].map(lambda v: f"{v:+.1f}%")
display["price_stale"] = display["price_stale"].map(lambda b: "stale" if b else "live")

display = display[
    ["alert", "market", "ticker", "name", "quantity",
     "avg_cost", "current_price", "currency",
     "cost_basis_base", "market_value", "unrealized_pl",
     "unrealized_pl_pct", "price_stale"]
].rename(columns={
    "alert": "🔔",
    "market": "Market",
    "ticker": "Ticker",
    "name": "Company",
    "quantity": "Qty",
    "avg_cost": "Avg Cost",
    "current_price": "Last Price",
    "currency": "FX",
    "cost_basis_base": f"Cost ({base})",
    "market_value": f"Value ({base})",
    "unrealized_pl": f"P/L ({base})",
    "unrealized_pl_pct": "P/L %",
    "price_stale": "Quote",
})

st.dataframe(display, use_container_width=True, hide_index=True)

st.plotly_chart(charts.stock_pl_bar(positions), use_container_width=True)

st.subheader("Transactions")
tx = storage.fetch_df(
    "SELECT date, period, market, ticker, name, side, quantity, price, fees, currency "
    "FROM stock_transactions ORDER BY date DESC, id DESC"
)
if tx.empty:
    st.caption("No raw transactions found.")
else:
    if market_filter != "All":
        tx = tx[tx["market"] == market_filter]
    st.dataframe(tx, use_container_width=True, hide_index=True)
