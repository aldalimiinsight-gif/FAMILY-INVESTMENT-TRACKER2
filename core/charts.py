"""Reusable plotly charts."""
from __future__ import annotations

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go

from .config import ASSET_PALETTE


def allocation_pie(totals: dict) -> go.Figure:
    rows = [
        {"asset": "Stocks", "value": totals.get("stocks_value", 0)},
        {"asset": "Real Estate", "value": totals.get("real_estate_value", 0)},
        {"asset": "Private Business", "value": totals.get("private_business_value", 0)},
        {"asset": "Cash / Uninvested", "value": totals.get("cash", 0)},
    ]
    df = pd.DataFrame(rows)
    df = df[df["value"] > 0]
    if df.empty:
        return go.Figure().update_layout(
            title="Asset Allocation", annotations=[dict(text="No data", showarrow=False)]
        )
    fig = px.pie(
        df,
        names="asset",
        values="value",
        hole=0.55,
        color="asset",
        color_discrete_map=ASSET_PALETTE,
    )
    fig.update_traces(textposition="inside", textinfo="percent+label")
    fig.update_layout(
        title="Asset Allocation", showlegend=True, margin=dict(t=50, b=10, l=10, r=10)
    )
    return fig


def family_pie(members: pd.DataFrame) -> go.Figure:
    if members.empty:
        return go.Figure().update_layout(
            title="Family Ownership",
            annotations=[dict(text="No contributions yet", showarrow=False)],
        )
    fig = px.pie(members, names="member", values="ownership_pct", hole=0.45)
    fig.update_traces(textposition="inside", textinfo="percent+label")
    fig.update_layout(title="Family Ownership", margin=dict(t=50, b=10, l=10, r=10))
    return fig


def growth_line(contributions: pd.DataFrame, current_value: float) -> go.Figure:
    if contributions.empty:
        return go.Figure().update_layout(
            title="Cumulative Contributions vs Current Value",
            annotations=[dict(text="No data", showarrow=False)],
        )
    df = contributions.copy()
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values("date")
    df["cumulative"] = df["amount_base"].cumsum()
    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=df["date"],
            y=df["cumulative"],
            mode="lines+markers",
            name="Cumulative Contributions",
            line=dict(color="#5C8AE6", width=3),
        )
    )
    fig.add_trace(
        go.Scatter(
            x=[df["date"].max()],
            y=[current_value],
            mode="markers+text",
            name="Current Portfolio Value",
            marker=dict(size=14, color="#0E7C7B"),
            text=[f"${current_value:,.0f}"],
            textposition="top center",
        )
    )
    fig.update_layout(
        title="Cumulative Contributions vs Current Value",
        xaxis_title="Date",
        yaxis_title="Value (base currency)",
        margin=dict(t=50, b=40, l=40, r=10),
    )
    return fig


def stock_pl_bar(stocks: pd.DataFrame) -> go.Figure:
    if stocks.empty:
        return go.Figure().update_layout(
            title="Unrealized P/L by Position",
            annotations=[dict(text="No positions", showarrow=False)],
        )
    df = stocks.sort_values("unrealized_pl_pct", ascending=True)
    colors = ["#0E7C7B" if v >= 0 else "#C0392B" for v in df["unrealized_pl_pct"]]
    fig = go.Figure(
        go.Bar(
            x=df["unrealized_pl_pct"],
            y=df["ticker"],
            orientation="h",
            marker_color=colors,
            text=df["unrealized_pl_pct"].map(lambda v: f"{v:+.1f}%"),
            textposition="outside",
        )
    )
    fig.update_layout(
        title="Unrealized P/L by Position (%)",
        xaxis_title="P/L %",
        yaxis_title="Ticker",
        margin=dict(t=50, b=40, l=40, r=10),
    )
    return fig
