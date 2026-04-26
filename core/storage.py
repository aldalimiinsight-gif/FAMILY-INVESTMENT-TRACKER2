import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

import pandas as pd

from .config import DB_PATH, DEFAULT_SETTINGS

SCHEMA = """
CREATE TABLE IF NOT EXISTS contributions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    period TEXT NOT NULL,
    member TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    notes TEXT,
    source_file TEXT,
    uploaded_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_contrib_period ON contributions(period);
CREATE INDEX IF NOT EXISTS idx_contrib_member ON contributions(member);

CREATE TABLE IF NOT EXISTS stock_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    period TEXT NOT NULL,
    market TEXT NOT NULL,
    ticker TEXT NOT NULL,
    name TEXT,
    side TEXT NOT NULL DEFAULT 'BUY',
    quantity REAL NOT NULL,
    price REAL NOT NULL,
    fees REAL DEFAULT 0,
    currency TEXT,
    notes TEXT,
    source_file TEXT,
    uploaded_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_stock_period ON stock_transactions(period);
CREATE INDEX IF NOT EXISTS idx_stock_ticker ON stock_transactions(ticker);

CREATE TABLE IF NOT EXISTS real_estate (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    period TEXT NOT NULL,
    property_name TEXT NOT NULL,
    investment_amount REAL NOT NULL,
    annual_roi_pct REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    notes TEXT,
    source_file TEXT,
    uploaded_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_re_period ON real_estate(period);

CREATE TABLE IF NOT EXISTS private_business (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    period TEXT NOT NULL,
    business_name TEXT NOT NULL,
    capital_invested REAL NOT NULL,
    ownership_pct REAL NOT NULL,
    current_valuation REAL,
    currency TEXT DEFAULT 'USD',
    notes TEXT,
    source_file TEXT,
    uploaded_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_pb_period ON private_business(period);

CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
);

CREATE TABLE IF NOT EXISTS upload_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uploaded_at TEXT NOT NULL,
    source_file TEXT,
    sheet TEXT,
    period TEXT,
    action TEXT,
    rows_affected INTEGER
);

CREATE TABLE IF NOT EXISTS price_cache (
    ticker TEXT PRIMARY KEY,
    price REAL,
    currency TEXT,
    fetched_at TEXT
);
"""

DATA_TABLES = ("contributions", "stock_transactions", "real_estate", "private_business")


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db():
    with get_conn() as c:
        c.executescript(SCHEMA)
        for k, v in DEFAULT_SETTINGS.items():
            c.execute(
                "INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)",
                (k, v),
            )


def get_setting(key: str) -> str:
    with get_conn() as c:
        row = c.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
    return row["value"] if row else DEFAULT_SETTINGS.get(key, "")


def set_setting(key: str, value) -> None:
    with get_conn() as c:
        c.execute(
            "INSERT INTO settings(key, value) VALUES (?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            (key, str(value)),
        )


def fetch_df(query: str, params: tuple = ()) -> pd.DataFrame:
    with get_conn() as c:
        return pd.read_sql_query(query, c, params=params)


def execute(query: str, params: tuple = ()) -> None:
    with get_conn() as c:
        c.execute(query, params)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def delete_period(table: str, period: str) -> int:
    if table not in DATA_TABLES:
        raise ValueError(f"Unknown table: {table}")
    with get_conn() as c:
        cur = c.execute(f"DELETE FROM {table} WHERE period=?", (period,))
        return cur.rowcount


def insert_rows(table: str, rows: list[dict]) -> int:
    if not rows:
        return 0
    if table not in DATA_TABLES:
        raise ValueError(f"Unknown table: {table}")
    cols = list(rows[0].keys())
    placeholders = ",".join("?" for _ in cols)
    col_list = ",".join(cols)
    with get_conn() as c:
        c.executemany(
            f"INSERT INTO {table} ({col_list}) VALUES ({placeholders})",
            [tuple(r.get(col) for col in cols) for r in rows],
        )
    return len(rows)


def log_upload(source_file: str, sheet: str, period: str, action: str, rows: int) -> None:
    with get_conn() as c:
        c.execute(
            "INSERT INTO upload_log(uploaded_at, source_file, sheet, period, action, rows_affected) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (now_iso(), source_file, sheet, period, action, rows),
        )


def cache_price(ticker: str, price: float, currency: str) -> None:
    with get_conn() as c:
        c.execute(
            "INSERT INTO price_cache(ticker, price, currency, fetched_at) VALUES (?, ?, ?, ?) "
            "ON CONFLICT(ticker) DO UPDATE SET price=excluded.price, "
            "currency=excluded.currency, fetched_at=excluded.fetched_at",
            (ticker, price, currency, now_iso()),
        )


def get_cached_price(ticker: str) -> dict | None:
    with get_conn() as c:
        row = c.execute(
            "SELECT price, currency, fetched_at FROM price_cache WHERE ticker=?",
            (ticker,),
        ).fetchone()
    return dict(row) if row else None


def reset_database() -> None:
    """Drop and rebuild — used by Settings page when user wants a fresh start."""
    with get_conn() as c:
        for tbl in (*DATA_TABLES, "upload_log", "price_cache"):
            c.execute(f"DROP TABLE IF EXISTS {tbl}")
    init_db()
