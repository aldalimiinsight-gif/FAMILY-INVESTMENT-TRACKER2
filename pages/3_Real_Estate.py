"""Real Estate (Stake UAE) — investments, ROI, share of portfolio."""
from __future__ import annotations

import pandas as pd
import plotly.express as px
import streamlit as st

from core import family, storage

st.set_page_config(page_title="Real Estate", page_icon="🏢", layout="wide")
storage.init_db()

st.title("🏢 Real Estate (Stake)")
st.caption("Property-level investments and accrued ROI.")

re_df = family.real_estate_value()
totals = family.portfolio_totals(force_prices=False)
base = family.base_currency()

if re_df.empty:
    st.info("No real estate entries yet. Upload a file with a `real_estate` sheet.")
    st.stop()

c1, c2, c3 = st.columns(3)
c1.metric("Total Invested", f"{base} {re_df['invested_base'].sum():,.0f}")
c2.metric("Estimated Value (incl. ROI)", f"{base} {re_df['value_base'].sum():,.0f}")
c3.metric(
    "Share of Portfolio",
    f"{(re_df['value_base'].sum() / totals['total_value'] * 100) if totals['total_value'] else 0:.1f}%",
)

view = re_df.copy()
view["years_held"] = view["years_held"].map(lambda v: f"{v:.2f}")
for col in ("investment_amount", "invested_base", "accrued_income", "value_base"):
    view[col] = view[col].map(lambda v: f"{v:,.0f}")
view["annual_roi_pct"] = view["annual_roi_pct"].map(lambda v: f"{v:.2f}%")
view = view.rename(
    columns={
        "date": "Acquired",
        "property_name": "Property",
        "investment_amount": "Invested (native)",
        "currency": "FX",
        "annual_roi_pct": "Annual ROI",
        "invested_base": f"Invested ({base})",
        "accrued_income": f"Accrued ROI ({base})",
        "value_base": f"Value ({base})",
        "years_held": "Years Held",
    }
)
st.dataframe(view, use_container_width=True, hide_index=True)

st.subheader("Allocation across properties")
fig = px.pie(re_df, names="property_name", values="value_base", hole=0.5)
fig.update_traces(textposition="inside", textinfo="percent+label")
st.plotly_chart(fig, use_container_width=True)
