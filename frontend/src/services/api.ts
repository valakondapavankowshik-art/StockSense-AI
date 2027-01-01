import type {
  ChatResponse,
  DocumentMeta,
  DocumentQueryResponse,
  PortfolioResponse,
  SentimentSummary,
  StockHistoryResponse,
  StockIndicatorsResponse,
  StockInfo,
} from '../types/api'

const DEFAULT_PROD_API = 'https://stocksense-ai-api-63wr.onrender.com'
const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  (import.meta.env.PROD ? DEFAULT_PROD_API : '')

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, init)
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `HTTP ${res.status}`)
  }
  return res.json() as Promise<T>
}

export const api = {
  health: () => fetchJson<{ status: string; service: string; version: string; demo_mode: boolean }>('/health'),
  systemStatus: () => fetchJson<Record<string, unknown>>('/api/system/status'),
  searchStocks: (q = '') => fetchJson<StockInfo[]>(`/api/stocks/search?q=${encodeURIComponent(q)}`),
  getHistory: (ticker: string, range = '1Y') =>
    fetchJson<StockHistoryResponse>(`/api/stocks/${encodeURIComponent(ticker)}/history?range=${range}`),
  getIndicators: (ticker: string, range = '1Y') =>
    fetchJson<StockIndicatorsResponse>(`/api/stocks/${encodeURIComponent(ticker)}/indicators?range=${range}`),
  getNewsSentiment: (ticker: string) =>
    fetchJson<SentimentSummary>(`/api/news/${encodeURIComponent(ticker)}/sentiment`),
  chat: (message: string, ticker?: string) =>
    fetchJson<ChatResponse>('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, ticker }),
    }),
  listDocuments: () => fetchJson<DocumentMeta[]>('/api/documents'),
  uploadDocument: async (file: File, ticker = 'GENERAL') => {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('ticker', ticker)
    return fetchJson<DocumentMeta>('/api/documents/upload', { method: 'POST', body: fd })
  },
  queryDocuments: (query: string, doc_id?: string) =>
    fetchJson<DocumentQueryResponse>('/api/documents/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, doc_id }),
    }),
  deleteDocument: (docId: string) => fetchJson<{ deleted: string }>(`/api/documents/${docId}`, { method: 'DELETE' }),
  getPortfolio: () => fetchJson<PortfolioResponse>('/api/portfolio'),
  trade: (ticker: string, side: 'BUY' | 'SELL', quantity: number) =>
    fetchJson<PortfolioResponse>('/api/portfolio/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker, side, quantity }),
    }),
  getTokenization: (text?: string) =>
    fetchJson<Record<string, unknown>>(`/api/gaape/tokenization${text ? `?text=${encodeURIComponent(text)}` : ''}`),
  getAttentionDemo: (tokens: string[]) =>
    fetchJson<{ tokens: string[]; d_k: number; attention_weights: number[][]; formula: string }>('/api/gaape/attention-demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokens }),
    }),
}
