"""Settings — base currency, FX rates, alert threshold, danger zone."""
from __future__ import annotations

import streamlit as st

from core import storage
from core.config import DEFAULT_SETTINGS

st.set_page_config(page_title="Settings", page_icon="⚙️", layout="wide")
storage.init_db()

st.title("⚙️ Settings")
st.caption("Tune the dashboard to your family's preferences.")

with st.form("settings_form"):
    st.subheader("Currency & FX")
    base = st.selectbox(
        "Base currency",
        options=["USD", "QAR", "SAR"],
        index=["USD", "QAR", "SAR"].index(storage.get_setting("base_currency") or "USD"),
    )
    c1, c2, c3 = st.columns(3)
    qar = c1.text_input("FX QAR → USD", value=storage.get_setting("fx_QAR_USD"))
    sar = c2.text_input("FX SAR → USD", value=storage.get_setting("fx_SAR_USD"))
    usd = c3.text_input("FX USD → USD", value=storage.get_setting("fx_USD_USD"))

    st.subheader("Alerts")
    threshold = st.slider(
        "Stock profit alert threshold (%)",
        min_value=5, max_value=100,
        value=int(float(storage.get_setting("alert_profit_pct"))),
        step=1,
    )

    submitted = st.form_submit_button("💾 Save settings", type="primary")
    if submitted:
        storage.set_setting("base_currency", base)
        storage.set_setting("fx_QAR_USD", qar)
        storage.set_setting("fx_SAR_USD", sar)
        storage.set_setting("fx_USD_USD", usd)
        storage.set_setting("alert_profit_pct", threshold)
        st.success("Saved. The change applies on the next page load.")

st.divider()
st.subheader("Theme")
st.caption(
    "Light / dark mode is controlled from Streamlit's built-in menu "
    "(top-right ☰ → Settings → Theme). Your choice persists in the browser."
)

st.divider()
st.subheader("⚠️ Danger Zone")
st.caption("Irreversible actions. Make sure you have a backup of `data/portfolio.db` first.")
confirm = st.checkbox("Yes, I want to wipe all portfolio data on this machine.")
if st.button("Reset database", disabled=not confirm):
    storage.reset_database()
    st.success("Database reset. Reload the app.")

st.divider()
st.subheader("Defaults reference")
st.json(DEFAULT_SETTINGS)
