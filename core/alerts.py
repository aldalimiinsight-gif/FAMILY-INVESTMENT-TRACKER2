"""Alert engine. Currently raises a flag whenever a stock position's
unrealized P/L percentage crosses a configurable threshold (default 30%).
"""
from __future__ import annotations

from typing import List

import pandas as pd

from . import storage


def threshold_pct() -> float:
    return float(storage.get_setting("alert_profit_pct") or 30)


def stock_alerts(positions: pd.DataFrame) -> List[dict]:
    if positions is None or positions.empty:
        return []
    th = threshold_pct()
    hits = positions[positions["unrealized_pl_pct"] >= th]
    return [
        {
            "ticker": r["ticker"],
            "market": r["market"],
            "name": r["name"],
            "pl_pct": float(r["unrealized_pl_pct"]),
            "pl_value": float(r["unrealized_pl"]),
            "threshold": th,
        }
        for _, r in hits.iterrows()
    ]


def alert_message(alerts: List[dict]) -> str:
    if not alerts:
        return ""
    lines = [f"{a['ticker']} ({a['market']}) +{a['pl_pct']:.1f}%" for a in alerts]
    return "Alerts: " + "; ".join(lines)
