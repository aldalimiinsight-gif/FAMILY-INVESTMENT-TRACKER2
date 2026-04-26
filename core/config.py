from pathlib import Path

APP_NAME = "Family Office Investment Dashboard"
APP_TAGLINE = "Private. Local-first. Built for family wealth."

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)
DB_PATH = DATA_DIR / "portfolio.db"

# Yahoo Finance ticker suffix per market.
MARKETS = {
    "US": {"label": "US Markets",     "suffix": "",     "currency": "USD"},
    "QSE": {"label": "Qatar (QSE)",   "suffix": ".QA",  "currency": "QAR"},
    "TADAWUL": {"label": "Saudi (Tadawul)", "suffix": ".SR", "currency": "SAR"},
}

ASSET_CLASSES = ["Stocks", "Real Estate", "Private Business", "Cash / Uninvested"]

DEFAULT_SETTINGS = {
    "base_currency": "USD",
    # Pegged-style defaults — adjust on Settings page.
    "fx_USD_USD": "1.0000",
    "fx_QAR_USD": "0.2747",
    "fx_SAR_USD": "0.2667",
    "alert_profit_pct": "30",
    "theme": "Light",
}

ASSET_PALETTE = {
    "Stocks": "#0E7C7B",
    "Real Estate": "#E29578",
    "Private Business": "#5C8AE6",
    "Cash / Uninvested": "#B0B7C3",
}
