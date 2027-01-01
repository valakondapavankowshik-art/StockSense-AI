from typing import List, Optional
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.core.config import settings
from app.schemas.chat import ChatRequest, ChatResponse
from app.schemas.news import SentimentSummary
from app.schemas.portfolio import PortfolioResponse, TransactionRequest
from app.schemas.rag import DocumentMeta, DocumentQueryRequest, DocumentQueryResponse
from app.schemas.stocks import StockHistoryResponse, StockIndicatorsResponse, StockInfo
from app.services import chat_service, gaape_service, news_service, portfolio_service, rag_service, stock_service

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="StockSense AI — Intelligent Stock Market Analysis & Financial News Sentiment Platform (25CS2207E)",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AttentionRequest(BaseModel):
    tokens: List[str] = ["TCS", "RSI", "is", "neutral"]


@app.get("/health")
def health():
    return {"status": "ok", "service": settings.app_name, "version": settings.app_version, "demo_mode": settings.demo_mode}


@app.get("/api/system/status")
def system_status():
    return {
        "app_name": settings.app_name,
        "version": settings.app_version,
        "demo_mode": settings.demo_mode,
        "llm_provider": settings.llm_provider,
        "llm_configured": bool(settings.gemini_api_key),
        "news_api_configured": bool(settings.news_api_key),
        "storage_mode": "In-Memory / Local Demo Fallback",
        "disclaimer": "Educational & GAAPE coursework platform. Not financial advice.",
    }


@app.get("/api/stocks/search", response_model=List[StockInfo])
def stocks_search(q: str = ""):
    return stock_service.search_stocks(q)


@app.get("/api/stocks/{ticker}/history", response_model=StockHistoryResponse)
def stocks_history(ticker: str, range: str = "1Y"):
    return stock_service.get_stock_history(ticker, range)


@app.get("/api/stocks/{ticker}/indicators", response_model=StockIndicatorsResponse)
def stocks_indicators(ticker: str, range: str = "1Y"):
    return stock_service.compute_indicators(ticker, range)


@app.get("/api/news/{ticker}", response_model=SentimentSummary)
def news_by_ticker(ticker: str):
    return news_service.get_ticker_news(ticker)


@app.get("/api/news/{ticker}/sentiment", response_model=SentimentSummary)
def news_sentiment_by_ticker(ticker: str):
    return news_service.get_ticker_news(ticker)


@app.post("/api/chat", response_model=ChatResponse)
def chat_endpoint(req: ChatRequest):
    return chat_service.handle_chat(req)


@app.get("/api/documents", response_model=List[DocumentMeta])
def list_documents():
    return rag_service.list_documents()


@app.post("/api/documents/upload", response_model=DocumentMeta)
async def upload_document(file: UploadFile = File(...), ticker: str = Form("GENERAL")):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    content = await file.read()
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="PDF exceeds 15 MB limit.")
    return rag_service.ingest_pdf(file.filename, content, ticker)


@app.post("/api/documents/query", response_model=DocumentQueryResponse)
def query_documents(req: DocumentQueryRequest):
    return rag_service.query_documents(req.query, req.doc_id, req.top_k)


@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: str):
    if not rag_service.delete_document(doc_id):
        raise HTTPException(status_code=404, detail="Document not found")
    return {"deleted": doc_id}


@app.get("/api/portfolio", response_model=PortfolioResponse)
def get_portfolio():
    return portfolio_service.get_portfolio()


@app.post("/api/portfolio/transactions", response_model=PortfolioResponse)
def create_transaction(req: TransactionRequest):
    return portfolio_service.execute_transaction(req)


@app.get("/api/gaape/tokenization")
def gaape_tokenization(text: Optional[str] = "StockSense AI analyzes TCS & Infosys."):
    return gaape_service.get_tokenization_demo(text or "StockSense AI analyzes TCS & Infosys.")


@app.post("/api/gaape/attention-demo")
def gaape_attention_demo(req: AttentionRequest):
    return gaape_service.compute_attention_demo(req.tokens)
