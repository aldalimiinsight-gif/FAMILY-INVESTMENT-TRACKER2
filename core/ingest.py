"""Parse a monthly upload file and decide what to do per (sheet, period).

A file may be:
  - .xlsx with one sheet per asset class: contributions, stocks, real_estate,
    private_business
  - .csv with a single section (sheet kind inferred from columns)

For every (table, period) detected we look up the existing rows and ask the
caller to choose APPEND, OVERWRITE, or SKIP. Decisions are passed back into
``commit_data`` to actually mutate the database.
"""
from __future__ import annotations

from typing import Dict, List

import pandas as pd

from . import storage

SHEET_TO_TABLE = {
    "contributions": "contributions",
    "stocks": "stock_transactions",
    "real_estate": "real_estate",
    "private_business": "private_business",
}

REQUIRED_COLS = {
    "contributions": ["date", "member", "amount"],
    "stocks": ["date", "market", "ticker", "quantity", "price"],
    "real_estate": ["date", "property_name", "investment_amount", "annual_roi_pct"],
    "private_business": ["date", "business_name", "capital_invested", "ownership_pct"],
}

OPTIONAL_COLS = {
    "contributions": ["currency", "notes"],
    "stocks": ["name", "side", "fees", "currency", "notes"],
    "real_estate": ["currency", "notes"],
    "private_business": ["current_valuation", "currency", "notes"],
}


class IngestError(ValueError):
    pass


def _normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
    return df


def _guess_kind(columns) -> str | None:
    cols = set(columns)
    for kind, required in REQUIRED_COLS.items():
        if set(required).issubset(cols):
            return kind
    return None


def _coerce_dates(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df = df.dropna(subset=["date"])
    df["period"] = df["date"].dt.strftime("%Y-%m")
    df["date"] = df["date"].dt.strftime("%Y-%m-%d")
    return df


def parse_file(uploaded_file) -> Dict[str, pd.DataFrame]:
    """Read uploaded Excel/CSV and return {kind: dataframe}."""
    name = getattr(uploaded_file, "name", "uploaded").lower()
    if name.endswith((".xlsx", ".xls")):
        raw = pd.read_excel(uploaded_file, sheet_name=None)
    elif name.endswith(".csv"):
        raw = {"_": pd.read_csv(uploaded_file)}
    else:
        raise IngestError("Unsupported file type. Use .xlsx or .csv.")

    out: Dict[str, pd.DataFrame] = {}
    for sheet_name, df in raw.items():
        if df is None or df.empty:
            continue
        df = _normalize_columns(df)
        sheet_key = sheet_name.strip().lower().replace(" ", "_")
        kind = sheet_key if sheet_key in SHEET_TO_TABLE else _guess_kind(df.columns)
        if not kind:
            continue
        missing = [c for c in REQUIRED_COLS[kind] if c not in df.columns]
        if missing:
            raise IngestError(
                f"Sheet '{sheet_name}' (kind={kind}) is missing columns: {missing}"
            )
        df = _coerce_dates(df)
        if df.empty:
            continue
        out[kind] = df
    if not out:
        raise IngestError(
            "No recognizable sheets found. Expected sheets named: "
            + ", ".join(SHEET_TO_TABLE.keys())
        )
    return out


def detect_conflicts(parsed: Dict[str, pd.DataFrame]) -> List[Dict]:
    """For each (kind, period) in upload, report existing rows already in DB."""
    conflicts: List[Dict] = []
    for kind, df in parsed.items():
        table = SHEET_TO_TABLE[kind]
        for period, group in df.groupby("period"):
            existing = storage.fetch_df(
                f"SELECT COUNT(*) AS n FROM {table} WHERE period=?", (period,)
            )
            existing_n = int(existing["n"].iloc[0]) if not existing.empty else 0
            conflicts.append(
                {
                    "kind": kind,
                    "table": table,
                    "period": period,
                    "incoming_rows": int(len(group)),
                    "existing_rows": existing_n,
                    "has_conflict": existing_n > 0,
                }
            )
    return conflicts


def _row_to_record(kind: str, row: pd.Series, source_file: str, uploaded_at: str) -> dict:
    base = {
        "date": row["date"],
        "period": row["period"],
        "source_file": source_file,
        "uploaded_at": uploaded_at,
        "notes": row.get("notes"),
    }
    if kind == "contributions":
        return {
            **base,
            "member": str(row["member"]).strip(),
            "amount": float(row["amount"]),
            "currency": str(row.get("currency") or "USD").upper(),
        }
    if kind == "stocks":
        side = str(row.get("side") or "BUY").strip().upper()
        if side not in {"BUY", "SELL"}:
            side = "BUY"
        return {
            **base,
            "market": str(row["market"]).strip().upper(),
            "ticker": str(row["ticker"]).strip().upper(),
            "name": (str(row.get("name")).strip() if pd.notna(row.get("name")) else None),
            "side": side,
            "quantity": float(row["quantity"]),
            "price": float(row["price"]),
            "fees": float(row.get("fees") or 0),
            "currency": (str(row.get("currency")).upper() if pd.notna(row.get("currency")) else None),
        }
    if kind == "real_estate":
        return {
            **base,
            "property_name": str(row["property_name"]).strip(),
            "investment_amount": float(row["investment_amount"]),
            "annual_roi_pct": float(row["annual_roi_pct"]),
            "currency": str(row.get("currency") or "USD").upper(),
        }
    if kind == "private_business":
        valuation = row.get("current_valuation")
        return {
            **base,
            "business_name": str(row["business_name"]).strip(),
            "capital_invested": float(row["capital_invested"]),
            "ownership_pct": float(row["ownership_pct"]),
            "current_valuation": float(valuation) if pd.notna(valuation) else None,
            "currency": str(row.get("currency") or "USD").upper(),
        }
    raise IngestError(f"Unknown kind: {kind}")


def commit_data(
    parsed: Dict[str, pd.DataFrame],
    decisions: Dict[tuple, str],
    source_file: str,
) -> List[Dict]:
    """Apply decisions and persist rows. Decisions key: (kind, period)."""
    uploaded_at = storage.now_iso()
    summary: List[Dict] = []
    for kind, df in parsed.items():
        table = SHEET_TO_TABLE[kind]
        for period, group in df.groupby("period"):
            decision = decisions.get((kind, period), "append")
            inserted = 0
            removed = 0
            if decision == "skip":
                storage.log_upload(source_file, kind, period, "SKIP", 0)
                summary.append(
                    {"kind": kind, "period": period, "action": "SKIP", "rows": 0}
                )
                continue
            if decision == "overwrite":
                removed = storage.delete_period(table, period)
            records = [
                _row_to_record(kind, row, source_file, uploaded_at)
                for _, row in group.iterrows()
            ]
            inserted = storage.insert_rows(table, records)
            storage.log_upload(
                source_file, kind, period, decision.upper(), inserted - removed
            )
            summary.append(
                {
                    "kind": kind,
                    "period": period,
                    "action": decision.upper(),
                    "rows": inserted,
                    "removed": removed,
                }
            )
    return summary
