"""Real-time price fetching with caching and graceful fallback.

We cache prices in SQLite (``price_cache``) and refresh on demand. yfinance is
used because it covers US, Tadawul (.SR), and many Qatar (.QA) tickers — but
we never crash if a ticker isn't recognized: we fall back to the last cost
basis price and surface ``stale=True`` so the UI can flag it.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Dict

import pandas as pd

from . import storage
from .config import MARKETS

PRICE_TTL_MINUTES = 15


def yf_symbol(market: str, ticker: str) -> str:
    suffix = MARKETS.get(market.upper(), {}).get("suffix", "")
    ticker = ticker.upper().strip()
    if suffix and not ticker.endswith(suffix):
        return f"{ticker}{suffix}"
    return ticker


def _is_fresh(fetched_at: str | None) -> bool:
    if not fetched_at:
        return False
    try:
        ts = datetime.fromisoformat(fetched_at)
    except ValueError:
        return False
    if ts.tzinfo is None:
        ts = ts.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc) - ts < timedelta(minutes=PRICE_TTL_MINUTES)


def fetch_price(market: str, ticker: str, force: bool = False) -> Dict:
    """Return {price, currency, source, stale} for a single ticker."""
    symbol = yf_symbol(market, ticker)
    cached = storage.get_cached_price(symbol)
    if cached and not force and _is_fresh(cached.get("fetched_at")):
        return {
            "price": cached["price"],
            "currency": cached["currency"],
            "source": "cache",
            "stale": False,
        }
    try:
        import yfinance as yf  # imported lazily so the app boots offline

        t = yf.Ticker(symbol)
        info = t.fast_info if hasattr(t, "fast_info") else {}
        price = (
            info.get("last_price")
            or info.get("lastPrice")
            or info.get("regular_market_price")
        )
        currency = info.get("currency") or MARKETS.get(market.upper(), {}).get(
            "currency", "USD"
        )
        if price is None:
            hist = t.history(period="5d")
            if not hist.empty:
                price = float(hist["Close"].iloc[-1])
        if price is None:
            raise RuntimeError("No price returned")
        price = float(price)
        storage.cache_price(symbol, price, currency)
        return {"price": price, "currency": currency, "source": "live", "stale": False}
    except Exception:
        if cached:
            return {
                "price": cached["price"],
                "currency": cached["currency"],
                "source": "stale_cache",
                "stale": True,
            }
        return {
            "price": None,
            "currency": MARKETS.get(market.upper(), {}).get("currency", "USD"),
            "source": "unavailable",
            "stale": True,
        }


def fetch_prices(rows: pd.DataFrame, force: bool = False) -> pd.DataFrame:
    """Given a frame with 'market' and 'ticker', return a frame with prices."""
    if rows.empty:
        return rows.assign(current_price=[], price_currency=[], price_stale=[])
    out = rows.copy()
    prices, currencies, stale = [], [], []
    seen: Dict[str, Dict] = {}
    for _, r in out.iterrows():
        key = f"{r['market']}::{r['ticker']}"
        if key not in seen:
            seen[key] = fetch_price(r["market"], r["ticker"], force=force)
        info = seen[key]
        prices.append(info["price"])
        currencies.append(info["currency"])
        stale.append(info["stale"])
    out["current_price"] = prices
    out["price_currency"] = currencies
    out["price_stale"] = stale
    return out


def fx_to_base(amount: float, currency: str, base: str = "USD") -> float:
    """Convert ``amount`` in ``currency`` to ``base`` using settings-stored rates."""
    if amount is None:
        return 0.0
    currency = (currency or "USD").upper()
    base = (base or "USD").upper()
    if currency == base:
        return float(amount)
    rate_to_usd = float(storage.get_setting(f"fx_{currency}_USD") or 1.0)
    if base == "USD":
        return float(amount) * rate_to_usd
    base_to_usd = float(storage.get_setting(f"fx_{base}_USD") or 1.0)
    if base_to_usd == 0:
        return float(amount) * rate_to_usd
    return float(amount) * rate_to_usd / base_to_usd
