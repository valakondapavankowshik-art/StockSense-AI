from pydantic import BaseModel
from typing import List, Optional


class StockInfo(BaseModel):
    ticker: str
    name: str
    sector: str
    exchange: str = "NSE"
    currency: str = "INR"
    last_price: float
    change_pct: float
    data_source: str
    freshness: str


class OHLCVBar(BaseModel):
    time: str  # YYYY-MM-DD
    open: float
    high: float
    low: float
    close: float
    volume: int


class StockHistoryResponse(BaseModel):
    ticker: str
    name: str
    timezone: str = "Asia/Kolkata"
    data_source: str
    is_demo: bool
    freshness: str
    bars: List[OHLCVBar]


class IndicatorPoint(BaseModel):
    time: str
    close: float
    sma20: Optional[float] = None
    sma50: Optional[float] = None
    ema20: Optional[float] = None
    rsi14: Optional[float] = None


class StockIndicatorsResponse(BaseModel):
    ticker: str
    data_source: str
    is_demo: bool
    latest_close: float
    sma20: Optional[float] = None
    sma50: Optional[float] = None
    ema20: Optional[float] = None
    rsi14: Optional[float] = None
    annualized_volatility_pct: float
    total_return_pct: float
    max_drawdown_pct: float
    series: List[IndicatorPoint]
