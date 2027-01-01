export interface StockInfo {
  ticker: string
  name: string
  sector: string
  exchange: string
  currency: string
  last_price: number
  change_pct: number
  data_source: string
  freshness: string
}

export interface OHLCVBar {
  time: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface StockHistoryResponse {
  ticker: string
  name: string
  timezone: string
  data_source: string
  is_demo: boolean
  freshness: string
  bars: OHLCVBar[]
}

export interface IndicatorPoint {
  time: string
  close: number
  sma20: number | null
  sma50: number | null
  ema20: number | null
  rsi14: number | null
}

export interface StockIndicatorsResponse {
  ticker: string
  data_source: string
  is_demo: boolean
  latest_close: number
  sma20: number | null
  sma50: number | null
  ema20: number | null
  rsi14: number | null
  annualized_volatility_pct: number
  total_return_pct: number
  max_drawdown_pct: number
  series: IndicatorPoint[]
}

export interface NewsArticle {
  id: string
  ticker: string
  headline: string
  source: string
  url: string
  published_at: string
  sentiment: 'positive' | 'negative' | 'neutral'
  confidence: number
  is_demo: boolean
}

export interface SentimentSummary {
  ticker: string
  total_articles: number
  positive_count: number
  negative_count: number
  neutral_count: number
  positive_pct: number
  negative_pct: number
  neutral_pct: number
  model_used: string
  disclaimer: string
  articles: NewsArticle[]
}

export interface ChatResponse {
  answer: string
  tools_used: { tool_name: string; arguments: Record<string, unknown>; summary: string }[]
  citations: string[]
  model_used: string
  timestamp: string
  guardrail_triggered: boolean
}

export interface DocumentMeta {
  doc_id: string
  filename: string
  ticker: string
  page_count: number
  chunk_count: number
  uploaded_at: string
}

export interface DocumentQueryResponse {
  query: string
  answer: string
  sufficient_evidence: boolean
  retrieval_mode?: string
  citations: { doc_id: string; filename: string; page: number; score: number; excerpt: string }[]
}

export interface PortfolioResponse {
  initial_cash: number
  cash_balance: number
  holdings_value: number
  total_equity: number
  realized_pnl: number
  unrealized_pnl: number
  holdings: {
    ticker: string
    quantity: number
    avg_price: number
    current_price: number
    market_value: number
    unrealized_pnl: number
    unrealized_pnl_pct: number
  }[]
  transactions: {
    id: string
    ticker: string
    side: 'BUY' | 'SELL'
    quantity: number
    price: number
    total: number
    timestamp: string
  }[]
  disclaimer: string
}
