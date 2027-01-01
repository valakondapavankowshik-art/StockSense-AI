import math
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import numpy as np
import pandas as pd
from app.core.config import settings
from app.schemas.stocks import (
    IndicatorPoint,
    OHLCVBar,
    StockHistoryResponse,
    StockIndicatorsResponse,
    StockInfo,
)

DEMO_STOCKS: Dict[str, Dict] = {
    "TCS.NS": {"name": "Tata Consultancy Services Ltd.", "sector": "IT Services", "base": 3950.0, "vol": 0.014, "drift": 0.0004},
    "INFY.NS": {"name": "Infosys Ltd.", "sector": "IT Services", "base": 1840.0, "vol": 0.016, "drift": 0.0005},
    "RELIANCE.NS": {"name": "Reliance Industries Ltd.", "sector": "Energy & Telecom", "base": 1295.0, "vol": 0.015, "drift": 0.0003},
    "HDFCBANK.NS": {"name": "HDFC Bank Ltd.", "sector": "Banking", "base": 1720.0, "vol": 0.013, "drift": 0.0003},
    "ICICIBANK.NS": {"name": "ICICI Bank Ltd.", "sector": "Banking", "base": 1280.0, "vol": 0.015, "drift": 0.0004},
    "WIPRO.NS": {"name": "Wipro Ltd.", "sector": "IT Services", "base": 295.0, "vol": 0.017, "drift": 0.0002},
    "SBIN.NS": {"name": "State Bank of India", "sector": "Banking", "base": 815.0, "vol": 0.018, "drift": 0.0004},
    "BHARTIARTL.NS": {"name": "Bharti Airtel Ltd.", "sector": "Telecom", "base": 1610.0, "vol": 0.015, "drift": 0.0005},
}


def _generate_demo_ohlcv(ticker: str, days: int = 365) -> pd.DataFrame:
    meta = DEMO_STOCKS.get(ticker.upper(), {"base": 1000.0, "vol": 0.015, "drift": 0.0003})
    seed = sum(ord(c) for c in ticker.upper())
    rng = np.random.default_rng(seed)

    end_date = datetime(2026, 12, 31)
    dates = []
    cur = end_date - timedelta(days=int(days * 1.5))
    while cur <= end_date:
        if cur.weekday() < 5:  # Mon-Fri NSE trading calendar approximation
            dates.append(cur)
        cur += timedelta(days=1)
    dates = dates[-days:]

    n = len(dates)
    returns = rng.normal(loc=meta["drift"], scale=meta["vol"], size=n)
    closes = meta["base"] * np.exp(np.cumsum(returns))

    rows = []
    for i, dt in enumerate(dates):
        c = float(closes[i])
        prev_c = float(closes[i - 1]) if i > 0 else c * (1 - returns[0])
        o = prev_c * float(1 + rng.normal(0, 0.003))
        high = max(o, c) * float(1 + abs(rng.normal(0, 0.006)))
        low = min(o, c) * float(1 - abs(rng.normal(0, 0.006)))
        vol = int(rng.integers(1_200_000, 6_500_000))
        rows.append(
            {
                "time": dt.strftime("%Y-%m-%d"),
                "open": round(o, 2),
                "high": round(high, 2),
                "low": round(low, 2),
                "close": round(c, 2),
                "volume": vol,
            }
        )
    return pd.DataFrame(rows)


def _range_to_days(range_str: str) -> int:
    mapping = {"1M": 22, "3M": 66, "6M": 132, "1Y": 252, "5Y": 1260}
    return mapping.get(range_str.upper(), 252)


def search_stocks(query: str = "") -> List[StockInfo]:
    q = query.strip().lower()
    results: List[StockInfo] = []
    for ticker, meta in DEMO_STOCKS.items():
        if not q or q in ticker.lower() or q in meta["name"].lower() or q in meta["sector"].lower():
            df = _generate_demo_ohlcv(ticker, days=30)
            last_close = float(df["close"].iloc[-1])
            prev_close = float(df["close"].iloc[-2])
            chg = ((last_close - prev_close) / prev_close) * 100.0
            results.append(
                StockInfo(
                    ticker=ticker,
                    name=meta["name"],
                    sector=meta["sector"],
                    last_price=round(last_close, 2),
                    change_pct=round(chg, 2),
                    data_source="Demo Historical Dataset (NSE)",
                    freshness="Simulated EOD (Offline Demo)",
                )
            )
    return results


def get_stock_history(ticker: str, range_str: str = "1Y") -> StockHistoryResponse:
    t = ticker.upper()
    days = _range_to_days(range_str)
    meta = DEMO_STOCKS.get(t, {"name": f"{t} (Demo)", "sector": "Equity"})
    df = _generate_demo_ohlcv(t, days=days)
    bars = [OHLCVBar(**row) for row in df.to_dict(orient="records")]
    return StockHistoryResponse(
        ticker=t,
        name=meta["name"],
        timezone="Asia/Kolkata",
        data_source="Demo Historical Dataset (NSE)",
        is_demo=True,
        freshness="Simulated EOD (Not Live)",
        bars=bars,
    )


def compute_indicators(ticker: str, range_str: str = "1Y") -> StockIndicatorsResponse:
    t = ticker.upper()
    days = _range_to_days(range_str)
    # Fetch extra days so SMA50/RSI14 are warm at start of requested range
    df = _generate_demo_ohlcv(t, days=max(days + 60, 120))
    close = df["close"]

    df["sma20"] = close.rolling(20).mean()
    df["sma50"] = close.rolling(50).mean()
    df["ema20"] = close.ewm(span=20, adjust=False).mean()

    delta = close.diff()
    gain = delta.clip(lower=0).rolling(14).mean()
    loss = (-delta.clip(upper=0)).rolling(14).mean()
    rs = gain / loss.replace(0, np.nan)
    df["rsi14"] = 100.0 - (100.0 / (1.0 + rs))

    df_slice = df.tail(days).copy()
    daily_ret = df_slice["close"].pct_change().dropna()
    ann_vol = float(daily_ret.std() * math.sqrt(252) * 100.0) if len(daily_ret) > 1 else 0.0
    total_ret = float(((df_slice["close"].iloc[-1] / df_slice["close"].iloc[0]) - 1.0) * 100.0)

    cum_max = df_slice["close"].cummax()
    drawdown = (df_slice["close"] / cum_max) - 1.0
    max_dd = float(drawdown.min() * 100.0)

    series: List[IndicatorPoint] = []
    for _, row in df_slice.iterrows():
        series.append(
            IndicatorPoint(
                time=row["time"],
                close=round(float(row["close"]), 2),
                sma20=round(float(row["sma20"]), 2) if pd.notna(row["sma20"]) else None,
                sma50=round(float(row["sma50"]), 2) if pd.notna(row["sma50"]) else None,
                ema20=round(float(row["ema20"]), 2) if pd.notna(row["ema20"]) else None,
                rsi14=round(float(row["rsi14"]), 2) if pd.notna(row["rsi14"]) else None,
            )
        )

    last = series[-1]
    return StockIndicatorsResponse(
        ticker=t,
        data_source="Demo Historical Dataset (NSE)",
        is_demo=True,
        latest_close=last.close,
        sma20=last.sma20,
        sma50=last.sma50,
        ema20=last.ema20,
        rsi14=last.rsi14,
        annualized_volatility_pct=round(ann_vol, 2),
        total_return_pct=round(total_ret, 2),
        max_drawdown_pct=round(max_dd, 2),
        series=series,
    )
