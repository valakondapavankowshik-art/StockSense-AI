# StockSense AI — Test & Verification Report

## 1. Automated Test Results

### Backend (`pytest`)
- **Command**: `cd backend; .\.venv\Scripts\python.exe -m pytest -v`
- **Result**: **8 passed, 0 failed** (13.91s)
  - `test_health` — PASSED
  - `test_stocks_search_and_history` — PASSED
  - `test_stock_indicators` — PASSED
  - `test_news_sentiment` — PASSED
  - `test_chat_and_guardrail` — PASSED
  - `test_rag_query` — PASSED
  - `test_portfolio_flow` — PASSED
  - `test_gaape_labs` — PASSED

### Frontend (`tsc` + `vite build`)
- **Command**: `cd frontend; npm run build`
- **Result**: **PASSED** (0 TypeScript errors, built in 4.98s)

## 2. Live Browser Verification (`http://127.0.0.1:5173`)
- **Console Errors**: 0
- **Failed Network Requests**: 0 (all 50+ API requests returned HTTP 200)
- **Pages Verified**:
  1. **Overview Dashboard (`/`)**: 4 summary KPI cards + 8-row NSE Watchlist Snapshot.
  2. **Stock Explorer (`/explorer`)**: TradingView Lightweight Charts rendered (candlestick, volume histogram, RSI(14) panel); verified 1M/3M/1Y range switching and Candlestick/Line toggle.
  3. **Technical Indicators (`/indicators`)**: Verified SMA20/SMA50/EMA20/RSI14/Volatility/Drawdown & ticker comparison.
  4. **MarketMood Sentiment (`/sentiment`)**: Verified sentiment proportion cards, headline list, and non-forecast disclaimer.
  5. **AI Financial Chat (`/chat`)**: Verified `'Explain TCS RSI'` returned tool-grounded response.
  6. **Annual Report PDF RAG (`/rag`)**: Verified `'Query RAG'` returned grounded answer with Page 2 citation.
  7. **Virtual Portfolio (`/portfolio`)**: Verified simulated BUY of 2 shares of `TCS.NS` updated cash (`₹100,000` → `₹91,764.48`) and holdings (`₹8,235.52`).
  8. **GAAPE AI Lab (`/gaape-lab`)**: Verified all 6 module cards + interactive Module I Tokenization and Module II Attention Matrix demos.
  9. **Evaluation & Monitoring (`/monitoring`)**: Verified API health, RAG metrics, and live system status JSON.
  10. **Settings (`/settings`)**: Verified 12-factor config status.

## 3. Known Limitations & Missing Configuration
- **Offline / Demo Mode**: `GEMINI_API_KEY`, `NEWS_API_KEY`, `MONGODB_URI`, and `CHROMA_PERSIST_DIR` are optional; the app runs in Local Demonstration Mode with deterministic NSE EOD data, lexical FinBERT fallback, and in-memory RAG/portfolio storage.
- **Responsive Narrow Viewport (`778x724`)**: Minor card text/input overflow was observed on `/portfolio`, `/rag`, and `/gaape-lab` at `778x724`; all resolved cleanly at desktop `1280x800`.
