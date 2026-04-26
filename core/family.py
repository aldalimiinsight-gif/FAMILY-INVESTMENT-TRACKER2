"""Family equity logic.

Ownership rule (per spec): each member's ownership % equals their cumulative
contributions divided by the total of all contributions. That percentage is
applied to the total portfolio value to get each member's net worth.
"""
from __future__ import annotations

from typing import Dict

import pandas as pd

from . import market_data, storage
from .config import MARKETS


def base_currency() -> str:
    return storage.get_setting("base_currency") or "USD"


def contributions_df() -> pd.DataFrame:
    df = storage.fetch_df(
        "SELECT date, period, member, amount, COALESCE(currency,'USD') AS currency "
        "FROM contributions ORDER BY date"
    )
    if df.empty:
        return df.assign(amount_base=[])
    base = base_currency()
    df["amount_base"] = df.apply(
        lambda r: market_data.fx_to_base(r["amount"], r["currency"], base), axis=1
    )
    return df


def ownership_table() -> pd.DataFrame:
    df = contributions_df()
    if df.empty:
        return pd.DataFrame(columns=["member", "total_contributed", "ownership_pct"])
    grouped = (
        df.groupby("member", as_index=False)["amount_base"]
        .sum()
        .rename(columns={"amount_base": "total_contributed"})
    )
    total = grouped["total_contributed"].sum()
    grouped["ownership_pct"] = (
        grouped["total_contributed"] / total * 100 if total > 0 else 0
    )
    return grouped.sort_values("total_contributed", ascending=False).reset_index(drop=True)


def stocks_positions() -> pd.DataFrame:
    """Aggregate stock_transactions into open positions (BUY-SELL)."""
    df = storage.fetch_df(
        "SELECT market, ticker, COALESCE(name, ticker) AS name, side, "
        "quantity, price, fees, COALESCE(currency,'') AS currency FROM stock_transactions"
    )
    if df.empty:
        return pd.DataFrame(
            columns=[
                "market", "ticker", "name", "quantity", "avg_cost",
                "cost_basis", "currency",
            ]
        )
    df["signed_qty"] = df.apply(
        lambda r: r["quantity"] if r["side"] == "BUY" else -r["quantity"], axis=1
    )
    df["buy_qty"] = df.apply(
        lambda r: r["quantity"] if r["side"] == "BUY" else 0.0, axis=1
    )
    df["buy_value"] = df["buy_qty"] * df["price"] + df.apply(
        lambda r: r["fees"] if r["side"] == "BUY" else 0, axis=1
    )

    def _agg(g: pd.DataFrame) -> pd.Series:
        qty = g["signed_qty"].sum()
        buy_qty = g["buy_qty"].sum()
        cost = g["buy_value"].sum()
        avg_cost = cost / buy_qty if buy_qty > 0 else 0.0
        # Cost basis applies to remaining shares only.
        cost_basis = avg_cost * max(qty, 0.0)
        currency = (g["currency"].dropna().replace("", pd.NA).dropna().iloc[0]
                    if not g["currency"].dropna().replace("", pd.NA).dropna().empty
                    else MARKETS.get(g["market"].iloc[0], {}).get("currency", "USD"))
        return pd.Series(
            {
                "name": g["name"].iloc[0],
                "quantity": qty,
                "avg_cost": avg_cost,
                "cost_basis": cost_basis,
                "currency": currency,
            }
        )

    out = (
        df.groupby(["market", "ticker"], as_index=False)
        .apply(_agg, include_groups=False)
        .reset_index(drop=True)
    )
    return out[out["quantity"] > 1e-9].reset_index(drop=True)


def stocks_with_prices(force: bool = False) -> pd.DataFrame:
    pos = stocks_positions()
    if pos.empty:
        return pos.assign(
            current_price=[], market_value=[], unrealized_pl=[],
            unrealized_pl_pct=[], price_stale=[],
        )
    pos = market_data.fetch_prices(pos, force=force)
    base = base_currency()
    pos["market_value_native"] = pos["current_price"].fillna(pos["avg_cost"]) * pos["quantity"]
    pos["cost_basis_base"] = pos.apply(
        lambda r: market_data.fx_to_base(r["cost_basis"], r["currency"], base), axis=1
    )
    pos["market_value"] = pos.apply(
        lambda r: market_data.fx_to_base(r["market_value_native"], r["currency"], base), axis=1
    )
    pos["unrealized_pl"] = pos["market_value"] - pos["cost_basis_base"]
    pos["unrealized_pl_pct"] = pos.apply(
        lambda r: (r["unrealized_pl"] / r["cost_basis_base"] * 100)
        if r["cost_basis_base"] > 0 else 0.0,
        axis=1,
    )
    return pos


def real_estate_value() -> pd.DataFrame:
    df = storage.fetch_df(
        "SELECT date, property_name, investment_amount, annual_roi_pct, "
        "COALESCE(currency,'USD') AS currency FROM real_estate ORDER BY date"
    )
    if df.empty:
        return df.assign(invested_base=[], value_base=[], accrued_income=[])
    base = base_currency()
    df["invested_base"] = df.apply(
        lambda r: market_data.fx_to_base(r["investment_amount"], r["currency"], base),
        axis=1,
    )
    today = pd.Timestamp.today()
    df["years_held"] = (today - pd.to_datetime(df["date"])).dt.days / 365.25
    df["accrued_income"] = (
        df["invested_base"] * df["annual_roi_pct"] / 100 * df["years_held"]
    )
    df["value_base"] = df["invested_base"] + df["accrued_income"]
    return df


def private_business_value() -> pd.DataFrame:
    df = storage.fetch_df(
        "SELECT date, business_name, capital_invested, ownership_pct, "
        "current_valuation, COALESCE(currency,'USD') AS currency "
        "FROM private_business ORDER BY date"
    )
    if df.empty:
        return df.assign(invested_base=[], value_base=[])
    base = base_currency()
    df["invested_base"] = df.apply(
        lambda r: market_data.fx_to_base(r["capital_invested"], r["currency"], base),
        axis=1,
    )
    df["valuation_base"] = df.apply(
        lambda r: market_data.fx_to_base(r["current_valuation"], r["currency"], base)
        if pd.notna(r["current_valuation"]) else None,
        axis=1,
    )
    df["value_base"] = df.apply(
        lambda r: r["valuation_base"] * (r["ownership_pct"] / 100)
        if pd.notna(r["valuation_base"]) else r["invested_base"],
        axis=1,
    )
    return df


def portfolio_totals(force_prices: bool = False) -> Dict[str, float]:
    stocks = stocks_with_prices(force=force_prices)
    re_df = real_estate_value()
    pb_df = private_business_value()
    contrib = contributions_df()

    stocks_value = float(stocks["market_value"].sum()) if not stocks.empty else 0.0
    stocks_cost = float(stocks["cost_basis_base"].sum()) if not stocks.empty else 0.0
    re_value = float(re_df["value_base"].sum()) if not re_df.empty else 0.0
    re_cost = float(re_df["invested_base"].sum()) if not re_df.empty else 0.0
    pb_value = float(pb_df["value_base"].sum()) if not pb_df.empty else 0.0
    pb_cost = float(pb_df["invested_base"].sum()) if not pb_df.empty else 0.0

    total_contributions = float(contrib["amount_base"].sum()) if not contrib.empty else 0.0
    invested = stocks_cost + re_cost + pb_cost
    cash = max(total_contributions - invested, 0.0)

    return {
        "stocks_value": stocks_value,
        "stocks_cost": stocks_cost,
        "real_estate_value": re_value,
        "real_estate_cost": re_cost,
        "private_business_value": pb_value,
        "private_business_cost": pb_cost,
        "cash": cash,
        "total_contributions": total_contributions,
        "total_value": stocks_value + re_value + pb_value + cash,
        "total_pl": (stocks_value + re_value + pb_value + cash) - total_contributions,
    }


def member_breakdown(force_prices: bool = False) -> pd.DataFrame:
    own = ownership_table()
    totals = portfolio_totals(force_prices=force_prices)
    if own.empty:
        return own.assign(net_worth=[], stocks_share=[], real_estate_share=[],
                          private_business_share=[], cash_share=[])
    own = own.copy()
    own["net_worth"] = own["ownership_pct"] / 100 * totals["total_value"]
    own["stocks_share"] = own["ownership_pct"] / 100 * totals["stocks_value"]
    own["real_estate_share"] = own["ownership_pct"] / 100 * totals["real_estate_value"]
    own["private_business_share"] = own["ownership_pct"] / 100 * totals["private_business_value"]
    own["cash_share"] = own["ownership_pct"] / 100 * totals["cash"]
    return own
