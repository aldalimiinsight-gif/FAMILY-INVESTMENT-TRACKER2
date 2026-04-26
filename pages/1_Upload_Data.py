"""Monthly data upload workflow with overwrite/skip conflict resolution."""
from __future__ import annotations

import streamlit as st

from core import ingest, storage, template

st.set_page_config(page_title="Upload Data", page_icon="📤", layout="wide")
storage.init_db()

st.title("📤 Upload Monthly Data")
st.caption(
    "Drop in this month's Excel/CSV. The system appends to history, recalculates "
    "ownership %, and refreshes P/L."
)

st.sidebar.download_button(
    "⬇️ Download monthly template (.xlsx)",
    data=template.build_template_xlsx(),
    file_name="family_office_monthly_template.xlsx",
    mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    use_container_width=True,
)

uploaded = st.file_uploader(
    "Choose a file", type=["xlsx", "xls", "csv"], accept_multiple_files=False
)

if uploaded is None:
    st.info("Upload a file to begin. Need a head start? Download the template ➡️")
else:
    try:
        parsed = ingest.parse_file(uploaded)
    except ingest.IngestError as e:
        st.error(f"❌ Could not parse file: {e}")
        st.stop()

    st.success(
        f"Parsed **{uploaded.name}** — found "
        + ", ".join(f"{k} ({len(v)} rows)" for k, v in parsed.items())
        + "."
    )

    conflicts = ingest.detect_conflicts(parsed)
    decisions: dict = {}

    st.subheader("Review")
    for c in conflicts:
        key = (c["kind"], c["period"])
        col1, col2, col3 = st.columns([2, 2, 3])
        col1.markdown(f"**{c['kind']}** — period **{c['period']}**")
        col2.markdown(
            f"Incoming: **{c['incoming_rows']}** rows • Existing in DB: "
            f"**{c['existing_rows']}** rows"
        )
        if c["has_conflict"]:
            choice = col3.radio(
                f"Conflict for {c['kind']} / {c['period']}",
                options=["overwrite", "skip"],
                index=0,
                horizontal=True,
                key=f"decision_{c['kind']}_{c['period']}",
                label_visibility="collapsed",
            )
            decisions[key] = choice
            if choice == "overwrite":
                col3.caption("Existing rows for this period will be replaced.")
            else:
                col3.caption("Incoming rows for this period will be ignored.")
        else:
            decisions[key] = "append"
            col3.success("New period — will append.")

    with st.expander("Preview parsed rows"):
        for kind, df in parsed.items():
            st.markdown(f"**{kind}**")
            st.dataframe(df.head(50), use_container_width=True, hide_index=True)

    if st.button("✅ Confirm & Save", type="primary"):
        summary = ingest.commit_data(parsed, decisions, source_file=uploaded.name)
        st.success("Saved.")
        st.dataframe(summary, use_container_width=True, hide_index=True)
        st.balloons()

st.divider()
st.subheader("Recent uploads")
log = storage.fetch_df(
    "SELECT uploaded_at, source_file, sheet, period, action, rows_affected "
    "FROM upload_log ORDER BY uploaded_at DESC LIMIT 50"
)
if log.empty:
    st.caption("No uploads yet.")
else:
    st.dataframe(log, use_container_width=True, hide_index=True)
