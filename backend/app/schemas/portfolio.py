from pydantic import BaseModel, Field
from typing import List


class TransactionRequest(BaseModel):
    ticker: str
    side: str = Field(..., pattern="^(BUY|SELL)$")
    quantity: int = Field(..., gt=0)


class HoldingItem(BaseModel):
    ticker: str
    quantity: int
    avg_price: float
    current_price: float
    market_value: float
    unrealized_pnl: float
    unrealized_pnl_pct: float


class TransactionRecord(BaseModel):
    id: str
    ticker: str
    side: str
    quantity: int
    price: float
    total: float
    timestamp: str


class PortfolioResponse(BaseModel):
    initial_cash: float
    cash_balance: float
    holdings_value: float
    total_equity: float
    realized_pnl: float
    unrealized_pnl: float
    holdings: List[HoldingItem]
    transactions: List[TransactionRecord]
    disclaimer: str = "Educational paper-trading simulator only. Uses historical/demo prices. No real orders."
