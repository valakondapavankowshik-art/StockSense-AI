# StockSense AI — Implementation Plan

## Overview
**StockSense AI** is a full-stack Intelligent Stock Market Analysis and Financial News Sentiment Intelligence Platform built for **25CS2207E — Generative AI and AI Platform Engineering (GAAPE)**.

## Milestones & Phases

1. **Phase 1: Bootstrap & Core Infrastructure**
   - Initialize `backend/` (FastAPI, Pydantic, Pandas, NumPy, HTTPX, pytest) and `frontend/` (React, TypeScript, Vite, Tailwind CSS, Lucide icons, TanStack Query, React Router, `lightweight-charts`).
   - Implement `/health`, `/api/system/status`, deterministic demo stock data (`TCS.NS`, `INFY.NS`, `RELIANCE.NS`, `HDFCBANK.NS`, `ICICIBANK.NS`), and dark TradingView-inspired UI shell with all 10 navigation routes.
2. **Phase 2: Stock Explorer & Technical Indicators**
   - Indian ticker search, historical OHLCV with IST timezone & freshness labels, TradingView Lightweight Charts (candlestick, volume histogram, crosshair, OHLC tooltips, 1M/3M/6M/1Y/5Y range, line/candle switch, SMA20/SMA50/EMA20 overlays, separate RSI14 panel, TradingView attribution).
   - Technical indicators (SMA, EMA, RSI, historical volatility, percentage returns, max drawdown), ticker comparison, CSV export, and watchlists.
3. **Phase 3: MarketMood News Sentiment**
   - News collection with real headline, publication time, source URL, and clearly labeled demo dataset fallback.
   - FinBERT sentiment classification pipeline (with graceful fallback if offline/model unavailable), sentiment proportion cards, trend chart, sortable news list, and financial disclaimer.
4. **Phase 4: AI Financial Chat**
   - Configurable LLM provider (Gemini / OpenAI-compatible / safe deterministic fallback) via `.env`.
   - Read-only allow-listed tools (historical price lookup, indicator calculation, news lookup, RAG retrieval).
   - Pydantic-validated structured responses, citations, timestamps, retries, conversation history, and guardrails.
5. **Phase 5: Annual Report PDF RAG**
   - PDF upload, size/type validation, page-provenance text extraction, cleaning, chunking with overlap.
   - Metadata in MongoDB (with local JSON/in-memory fallback), embeddings in Chroma (with local vector/TF-IDF/BM25 fallback), hybrid retrieval, grounded prompt with page citations, and "insufficient evidence" refusal.
6. **Phase 6: Virtual Portfolio & GAAPE Six-Module Lab**
   - Paper-trading portfolio (₹100,000 virtual cash, simulated buy/sell at historical/demo prices, holdings, realized/unrealized P&L, allocation, risk metrics).
   - Interactive GAAPE Six-Module Lab: Tokenization (English/Hindi/Telugu, BPE/WordPiece/SentencePiece, cost arithmetic), Attention & Decoding demo, RAG evaluation (Hit Rate@k, MRR, NDCG), Prompting & Guardrails, Fine-tuning/LoRA/DPO documentation, and Platform Engineering status.
7. **Phase 7: Security, Observability, Docker, CI & Terraform**
   - `.env.example`, `docker-compose.yml`, hardened `Dockerfile`s, GitHub Actions CI with pytest, frontend build, Trivy/tfsec/checkov, and optional AWS Terraform (`VPC`, `IAM`, `ECR`, `EC2`).
8. **Phase 8: Comprehensive Testing, Browser Verification & Documentation**
   - Backend `pytest` suite, frontend `tsc` + `npm run build`, live browser testing across all 10 pages, `TEST_REPORT.md`, `README.md`, and faculty-review demo script.
