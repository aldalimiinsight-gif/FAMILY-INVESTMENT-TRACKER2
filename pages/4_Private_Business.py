"""Private Business / Family Ventures ledger."""
from __future__ import annotations

import pandas as pd
import streamlit as st

from core import family, storage

st.set_page_config(page_title="Private Business", page_icon="💼", layout="wide")
storage.init_db()

st.title("💼 Private Business Investments")
st.caption("Capital deployed into family ventures and private equity stakes.")

pb_df = family.private_business_value()
base = family.base_currency()

if pb_df.empty:
    st.info("No private business entries yet. Upload a file with a `private_business` sheet.")
    st.stop()

invested = pb_df["invested_base"].sum()
value = pb_df["value_base"].sum()
gain = value - invested

c1, c2, c3 = st.columns(3)
c1.metric("Capital Deployed", f"{base} {invested:,.0f}")
c2.metric("Implied Value", f"{base} {value:,.0f}")
c3.metric(
    "Unrealized Gain",
    f"{base} {gain:,.0f}",
    delta=f"{(gain / invested * 100) if invested else 0:+.1f}%",
)

view = pb_df.copy()
for col in ("capital_invested", "current_valuation", "invested_base", "value_base"):
    view[col] = view[col].map(lambda v: f"{v:,.0f}" if pd.notna(v) else "—")
view["ownership_pct"] = view["ownership_pct"].map(lambda v: f"{v:.2f}%")
view = view.rename(
    columns={
        "date": "Date",
        "business_name": "Business",
        "capital_invested": "Capital (native)",
        "ownership_pct": "Ownership",
        "current_valuation": "Implied Co. Valuation",
        "currency": "FX",
        "invested_base": f"Capital ({base})",
        "value_base": f"Family Stake Value ({base})",
    }
)
st.dataframe(view, use_container_width=True, hide_index=True)
