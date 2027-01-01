import uuid
from datetime import datetime
from typing import Dict, List
from fastapi import HTTPException
from app.schemas.portfolio import HoldingItem, PortfolioResponse, TransactionRecord, TransactionRequest
from app.services import stock_service

INITIAL_CASH = 100_000.0

_STATE: Dict = {
    "cash": INITIAL_CASH,
    "realized_pnl": 0.0,
    "holdings": {},  # ticker -> {"quantity": int, "avg_price": float}
    "transactions": [],
}


def get_portfolio() -> PortfolioResponse:
    holdings_list: List[HoldingItem] = []
    holdings_val = 0.0
    total_unrealized = 0.0

    for ticker, pos in _STATE["holdings"].items():
        if pos["quantity"] <= 0:
            continue
        hist = stock_service.get_stock_history(ticker, "1M")
        cur_price = hist.bars[-1].close if hist.bars else pos["avg_price"]
        mv = round(cur_price * pos["quantity"], 2)
        upnl = round((cur_price - pos["avg_price"]) * pos["quantity"], 2)
        upnl_pct = round(((cur_price - pos["avg_price"]) / pos["avg_price"]) * 100.0, 2) if pos["avg_price"] else 0.0
        holdings_val += mv
        total_unrealized += upnl
        holdings_list.append(
            HoldingItem(
                ticker=ticker,
                quantity=pos["quantity"],
                avg_price=round(pos["avg_price"], 2),
                current_price=round(cur_price, 2),
                market_value=mv,
                unrealized_pnl=upnl,
                unrealized_pnl_pct=upnl_pct,
            )
        )

    return PortfolioResponse(
        initial_cash=INITIAL_CASH,
        cash_balance=round(_STATE["cash"], 2),
        holdings_value=round(holdings_val, 2),
        total_equity=round(_STATE["cash"] + holdings_val, 2),
        realized_pnl=round(_STATE["realized_pnl"], 2),
        unrealized_pnl=round(total_unrealized, 2),
        holdings=holdings_list,
        transactions=list(reversed(_STATE["transactions"])),
    )


def execute_transaction(req: TransactionRequest) -> PortfolioResponse:
    ticker = req.ticker.upper()
    hist = stock_service.get_stock_history(ticker, "1M")
    if not hist.bars:
        raise HTTPException(status_code=404, detail=f"No price data for {ticker}")
    price = hist.bars[-1].close
    total = round(price * req.quantity, 2)

    if req.side == "BUY":
        if _STATE["cash"] < total:
            raise HTTPException(status_code=400, detail=f"Insufficient virtual cash (need ₹{total}, have ₹{_STATE['cash']:.2f})")
        _STATE["cash"] -= total
        pos = _STATE["holdings"].get(ticker, {"quantity": 0, "avg_price": 0.0})
        new_qty = pos["quantity"] + req.quantity
        new_avg = ((pos["quantity"] * pos["avg_price"]) + total) / new_qty
        _STATE["holdings"][ticker] = {"quantity": new_qty, "avg_price": new_avg}
    else:  # SELL
        pos = _STATE["holdings"].get(ticker)
        if not pos or pos["quantity"] < req.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient shares of {ticker} to sell")
        _STATE["cash"] += total
        _STATE["realized_pnl"] += (price - pos["avg_price"]) * req.quantity
        pos["quantity"] -= req.quantity
        if pos["quantity"] == 0:
            del _STATE["holdings"][ticker]

    _STATE["transactions"].append(
        TransactionRecord(
            id=str(uuid.uuid4())[:8],
            ticker=ticker,
            side=req.side,
            quantity=req.quantity,
            price=round(price, 2),
            total=total,
            timestamp=datetime.now().isoformat(timespec="seconds"),
        )
    )
    return get_portfolio()
