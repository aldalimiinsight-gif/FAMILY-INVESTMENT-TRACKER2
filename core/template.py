"""Build a downloadable monthly-upload template (.xlsx) on demand."""
from __future__ import annotations

import io
from datetime import date

import pandas as pd


def build_template_xlsx() -> bytes:
    today = date.today().isoformat()
    contributions = pd.DataFrame(
        [
            {"date": today, "member": "Father", "amount": 5000, "currency": "USD",
             "notes": "Monthly deposit"},
            {"date": today, "member": "Mother", "amount": 3000, "currency": "USD",
             "notes": ""},
            {"date": today, "member": "Son 1", "amount": 1500, "currency": "USD",
             "notes": ""},
        ]
    )
    stocks = pd.DataFrame(
        [
            {"date": today, "market": "US", "ticker": "AAPL", "name": "Apple",
             "side": "BUY", "quantity": 10, "price": 175, "fees": 2,
             "currency": "USD", "notes": ""},
            {"date": today, "market": "QSE", "ticker": "QNBK", "name": "Qatar Nat. Bank",
             "side": "BUY", "quantity": 100, "price": 16.2, "fees": 1,
             "currency": "QAR", "notes": ""},
            {"date": today, "market": "TADAWUL", "ticker": "2222", "name": "Saudi Aramco",
             "side": "BUY", "quantity": 50, "price": 30, "fees": 1,
             "currency": "SAR", "notes": ""},
        ]
    )
    real_estate = pd.DataFrame(
        [
            {"date": today, "property_name": "Stake - Dubai Marina A",
             "investment_amount": 10000, "annual_roi_pct": 8.5,
             "currency": "USD", "notes": ""},
        ]
    )
    private_business = pd.DataFrame(
        [
            {"date": today, "business_name": "Family Logistics LLC",
             "capital_invested": 25000, "ownership_pct": 20,
             "current_valuation": 150000, "currency": "USD",
             "notes": "Q1 valuation"},
        ]
    )
    instructions = pd.DataFrame(
        [
            {"sheet": "contributions",
             "purpose": "Monthly deposits per family member.",
             "required": "date, member, amount",
             "optional": "currency, notes"},
            {"sheet": "stocks",
             "purpose": "Stock trades for the month.",
             "required": "date, market, ticker, quantity, price",
             "optional": "name, side (BUY/SELL), fees, currency, notes"},
            {"sheet": "real_estate",
             "purpose": "Stake / property investments.",
             "required": "date, property_name, investment_amount, annual_roi_pct",
             "optional": "currency, notes"},
            {"sheet": "private_business",
             "purpose": "Private equity / family ventures.",
             "required": "date, business_name, capital_invested, ownership_pct",
             "optional": "current_valuation, currency, notes"},
        ]
    )
    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        instructions.to_excel(writer, sheet_name="instructions", index=False)
        contributions.to_excel(writer, sheet_name="contributions", index=False)
        stocks.to_excel(writer, sheet_name="stocks", index=False)
        real_estate.to_excel(writer, sheet_name="real_estate", index=False)
        private_business.to_excel(writer, sheet_name="private_business", index=False)
    return buf.getvalue()
