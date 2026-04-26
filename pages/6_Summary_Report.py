"""One-Page Executive Summary with PDF / Excel / Markdown downloads."""
from __future__ import annotations

import streamlit as st

from core import reports, storage

st.set_page_config(page_title="Summary Report", page_icon="📋", layout="wide")
storage.init_db()

st.title("📋 Executive Summary")
st.caption("Plain-language one-pager. Easy to read for the whole family.")

summary = reports.build_summary()

if summary["totals"]["total_contributions"] == 0:
    st.info("No data yet — upload a file to generate a meaningful report.")
    st.stop()

md = reports.to_markdown(summary)
st.markdown(md)

st.divider()
c1, c2, c3 = st.columns(3)
c1.download_button(
    "⬇️ Download as PDF",
    data=reports.to_pdf(summary),
    file_name="family_office_summary.pdf",
    mime="application/pdf",
    use_container_width=True,
)
c2.download_button(
    "⬇️ Download as Excel",
    data=reports.to_excel(summary),
    file_name="family_office_summary.xlsx",
    mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    use_container_width=True,
)
c3.download_button(
    "⬇️ Download as Markdown",
    data=md.encode("utf-8"),
    file_name="family_office_summary.md",
    mime="text/markdown",
    use_container_width=True,
)
