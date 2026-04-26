"""Family Office Investment Dashboard — home page.

Run locally:
    pip install -r requirements.txt
    streamlit run app.py

The app binds to 127.0.0.1 only (see .streamlit/config.toml) so portfolio
data never leaves the machine. All persistent data lives in ./data/portfolio.db
which is git-ignored.
"""
from __future__ import annotations

import streamlit as st

from core import alerts, charts, family, storage
from core.config import APP_NAME, APP_TAGLINE

st.set_page_config(
    page_title=APP_NAME,
    page_icon="💼",
    layout="wide",
    initial_sidebar_state="expanded",
)

storage.init_db()


def _money(v: float, currency: str) -> str:
    sign = "-" if v < 0 else ""
    return f"{sign}{currency} {abs(v):,.0f}"


def _delta_money(v: float, currency: str) -> str:
    return f"{'+' if v >= 0 else '-'}{currency} {abs(v):,.0f}"


def _kpi_row(totals: dict, base: str) -> None:
    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Total Portfolio Value", _money(totals["total_value"], base))
    c2.metric("Total Contributed", _money(totals["total_contributions"], base))
    c3.metric(
        "Overall Gain / Loss",
        _money(totals["total_pl"], base),
        delta=_delta_money(totals["total_pl"], base),
    )
    invested = totals["stocks_value"] + totals["real_estate_value"] + totals["private_business_value"]
    cash_pct = (
        totals["cash"] / totals["total_value"] * 100 if totals["total_value"] > 0 else 0
    )
    c4.metric("Invested", _money(invested, base), delta=f"{100 - cash_pct:.0f}% deployed")


def _alert_panel(stock_positions) -> None:
    hits = alerts.stock_alerts(stock_positions)
    th = alerts.threshold_pct()
    if hits:
        st.warning(
            f"🚨 {len(hits)} position(s) crossed your +{th:.0f}% alert threshold:"
        )
        for a in hits:
            st.markdown(
                f"- **{a['ticker']}** ({a['market']}) — {a['name']}: "
                f"**+{a['pl_pct']:.1f}%** (≈ {_delta_money(a['pl_value'], '')})"
            )
    else:
        st.info(f"No positions above the +{th:.0f}% alert threshold.")


def render() -> None:
    st.title(f"💼 {APP_NAME}")
    st.caption(APP_TAGLINE)

    refresh = st.sidebar.button("🔄 Refresh prices", use_container_width=True)
    st.sidebar.markdown(
        "**Privacy:** all data stays on this machine. The server binds to "
        "`127.0.0.1` only."
    )

    base = family.base_currency()
    with st.spinner("Crunching numbers…"):
        totals = family.portfolio_totals(force_prices=refresh)
        members = family.member_breakdown(force_prices=False)
        contrib = family.contributions_df()
        stocks = family.stocks_with_prices(force=False)

    if totals["total_contributions"] == 0:
        st.warning(
            "No data yet. Head to **📤 Upload Data** in the sidebar and load "
            "your first monthly file (use the template if you'd like a head start)."
        )

    _kpi_row(totals, base)

    st.divider()
    left, right = st.columns([1, 1])
    with left:
        st.plotly_chart(charts.allocation_pie(totals), use_container_width=True)
    with right:
        st.plotly_chart(charts.family_pie(members), use_container_width=True)

    st.plotly_chart(
        charts.growth_line(contrib, totals["total_value"]), use_container_width=True
    )

    st.subheader("Alert Engine")
    _alert_panel(stocks)

    st.subheader("Family Snapshot")
    if not members.empty:
        view = members.copy()
        view["ownership_pct"] = view["ownership_pct"].map(lambda v: f"{v:.1f}%")
        for col in ("total_contributed", "net_worth", "stocks_share",
                    "real_estate_share", "private_business_share", "cash_share"):
            view[col] = view[col].map(lambda v: _money(v, base))
        view = view.rename(
            columns={
                "member": "Member",
                "total_contributed": "Contributed",
                "ownership_pct": "Ownership",
                "net_worth": "Net Worth",
                "stocks_share": "Stocks",
                "real_estate_share": "Real Estate",
                "private_business_share": "Business",
                "cash_share": "Cash",
            }
        )
        st.dataframe(view, use_container_width=True, hide_index=True)
    else:
        st.info("Add contributions on the Upload page to see family ownership.")


render()
