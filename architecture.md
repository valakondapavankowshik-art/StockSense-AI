# StockSense AI — System Architecture

## 1. High-Level Layered Architecture (GAAPE Module VI)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        UI Layer (React + Vite + TS)                     │
│  TradingView Lightweight Charts │ Tailwind Dark UI │ TanStack Query     │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTP/JSON (Pydantic Contracts)
┌───────────────────────────────────▼─────────────────────────────────────┐
│                      API Gateway (FastAPI)                              │
│  /health │ /api/stocks │ /api/news │ /api/chat │ /api/documents         │
│  /api/portfolio │ /api/gaape │ /api/system/status                       │
└───────┬───────────────────┬───────────────────┬─────────────────────────┘
        │                   │                   │
┌───────▼───────┐   ┌───────▼───────┐   ┌───────▼─────────────────────────┐
│ Market &      │   │ AI / ML       │   │ Storage & Vector Layer          │
│ Portfolio     │   │ Services      │   │ • MongoDB (System of Record)    │
│ • yfinance    │   │ • FinBERT     │   │ • ChromaDB (HNSW Vector Store)  │
│ • Demo OHLCV  │   │ • Gemini LLM  │   │ • Local Demo Fallback Store     │
│ • Paper Trade │   │ • TF-IDF/BM25 │   │                                 │
└───────────────┘   └───────────────┘   └─────────────────────────────────┘
```

## 2. Design Principles
- **12-Factor Configuration**: All secrets, model providers, and DB URIs loaded via `.env` / environment variables.
- **Graceful Degradation**: Works offline in Local Demonstration Mode without cloud credentials, MongoDB, or external API keys, clearly labeling demo vs live data.
- **Guardrails & Safety**: Read-only allow-listed tools, Pydantic schema validation, prompt-injection checks, unsupported-question refusal, and no real brokerage execution.
