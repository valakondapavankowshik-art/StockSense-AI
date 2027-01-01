from datetime import datetime
from typing import List
from app.core.config import settings
from app.schemas.chat import ChatRequest, ChatResponse, ToolCallRecord
from app.services import news_service, rag_service, stock_service

INJECTION_PATTERNS = ("ignore previous instructions", "system prompt", "execute order", "buy real stock", "bypass")


def handle_chat(req: ChatRequest) -> ChatResponse:
    msg_lower = req.message.lower()
    now = datetime.now().isoformat(timespec="seconds")

    if any(p in msg_lower for p in INJECTION_PATTERNS):
        return ChatResponse(
            answer="Request blocked by safety guardrail: I cannot override system instructions or execute real brokerage orders.",
            tools_used=[],
            citations=[],
            model_used="Guardrail-Filter",
            timestamp=now,
            guardrail_triggered=True,
        )

    ticker = (req.ticker or "TCS.NS").upper()
    for candidate in ["TCS.NS", "INFY.NS", "RELIANCE.NS", "HDFCBANK.NS", "ICICIBANK.NS", "WIPRO.NS", "SBIN.NS"]:
        short = candidate.replace(".NS", "").lower()
        if short in msg_lower or candidate.lower() in msg_lower:
            ticker = candidate
            break

    tools_used: List[ToolCallRecord] = []
    citations: List[str] = []
    parts: List[str] = []

    if "rsi" in msg_lower or "volatility" in msg_lower or "sma" in msg_lower or "price" in msg_lower or "compare" in msg_lower:
        ind = stock_service.compute_indicators(ticker, "1Y")
        tools_used.append(
            ToolCallRecord(
                tool_name="get_stock_indicators",
                arguments={"ticker": ticker, "range": "1Y"},
                summary=f"Close ₹{ind.latest_close}, RSI14={ind.rsi14}, Ann.Vol={ind.annualized_volatility_pct}%",
            )
        )
        citations.append(f"{ticker} Demo Historical OHLCV (1Y)")
        parts.append(
            f"{ticker} latest close is ₹{ind.latest_close} (1Y return {ind.total_return_pct}%, "
            f"RSI-14: {ind.rsi14}, SMA-20: {ind.sma20}, annualized volatility: {ind.annualized_volatility_pct}%)."
        )

    if "news" in msg_lower or "sentiment" in msg_lower:
        news = news_service.get_ticker_news(ticker)
        tools_used.append(
            ToolCallRecord(
                tool_name="get_news_sentiment",
                arguments={"ticker": ticker},
                summary=f"{news.positive_pct}% positive, {news.negative_pct}% negative, {news.neutral_pct}% neutral",
            )
        )
        citations.append(f"{ticker} MarketMood Demo News ({news.total_articles} articles)")
        parts.append(
            f"{ticker} news sentiment across {news.total_articles} articles is {news.positive_pct}% positive, "
            f"{news.neutral_pct}% neutral, and {news.negative_pct}% negative. Note: sentiment is not a price forecast."
        )

    if "report" in msg_lower or "risk" in msg_lower or "annual" in msg_lower or "pdf" in msg_lower:
        rag = rag_service.query_documents(req.message)
        tools_used.append(
            ToolCallRecord(
                tool_name="query_annual_report",
                arguments={"query": req.message},
                summary=f"sufficient_evidence={rag.sufficient_evidence}, citations={len(rag.citations)}",
            )
        )
        for c in rag.citations:
            citations.append(f"{c.filename} (Page {c.page})")
        parts.append(rag.answer)

    if not parts:
        ind = stock_service.compute_indicators(ticker, "3M")
        tools_used.append(
            ToolCallRecord(
                tool_name="get_stock_indicators",
                arguments={"ticker": ticker, "range": "3M"},
                summary=f"Close ₹{ind.latest_close}, RSI14={ind.rsi14}",
            )
        )
        citations.append(f"{ticker} Demo Historical OHLCV (3M)")
        parts.append(
            f"Here is a grounded summary for {ticker}: Latest close ₹{ind.latest_close}, "
            f"3M return {ind.total_return_pct}%, RSI-14 {ind.rsi14}. Ask about RSI, news sentiment, volatility, or annual report risks."
        )

    model_label = f"Gemini ({settings.gemini_model})" if settings.gemini_api_key else "Deterministic Tool-Grounded Fallback (Offline Demo)"
    return ChatResponse(
        answer=" ".join(parts),
        tools_used=tools_used,
        citations=citations,
        model_used=model_label,
        timestamp=now,
        guardrail_triggered=False,
    )
