"""Family Equity — per-member ownership and net worth breakdown."""
from __future__ import annotations

import plotly.express as px
import streamlit as st

from core import charts, family, storage

st.set_page_config(page_title="Family Equity", page_icon="👪", layout="wide")
storage.init_db()

st.title("👪 Family Equity")
st.caption(
    "Each member's ownership % is their cumulative contributions ÷ total family "
    "contributions. That % is applied to the live portfolio value."
)

base = family.base_currency()
members = family.member_breakdown(force_prices=False)
contrib = family.contributions_df()

if members.empty:
    st.info("No contributions logged yet. Upload a file with a `contributions` sheet.")
    st.stop()

st.plotly_chart(charts.family_pie(members), use_container_width=True)

view = members.copy()
view["ownership_pct"] = view["ownership_pct"].map(lambda v: f"{v:.2f}%")
for col in ("total_contributed", "net_worth", "stocks_share",
            "real_estate_share", "private_business_share", "cash_share"):
    view[col] = view[col].map(lambda v: f"{base} {v:,.0f}")
view = view.rename(
    columns={
        "member": "Member",
        "total_contributed": "Total Contributed",
        "ownership_pct": "Ownership %",
        "net_worth": "Net Worth",
        "stocks_share": "Stocks",
        "real_estate_share": "Real Estate",
        "private_business_share": "Business",
        "cash_share": "Cash",
    }
)
st.dataframe(view, use_container_width=True, hide_index=True)

st.subheader("Contribution timeline")
if not contrib.empty:
    fig = px.bar(
        contrib,
        x="period",
        y="amount_base",
        color="member",
        title="Monthly contributions by member",
        labels={"amount_base": f"Amount ({base})", "period": "Month"},
    )
    fig.update_layout(barmode="stack")
    st.plotly_chart(fig, use_container_width=True)
