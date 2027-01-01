import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, RefreshCw } from 'lucide-react'
import { api } from '../services/api'

export function SentimentPage() {
  const [ticker, setTicker] = useState('TCS.NS')
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['sentiment', ticker],
    queryFn: () => api.getNewsSentiment(ticker),
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold">MarketMood News Sentiment</h1>
          <p className="text-xs text-[#787B86]">{data?.model_used ?? 'FinBERT Sentiment Pipeline'}</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            aria-label="Select ticker"
            className="px-3 py-1.5 text-xs bg-[#1E222D] border border-[#2A2E39] rounded-lg"
          >
            {['TCS.NS', 'INFY.NS', 'RELIANCE.NS', 'HDFCBANK.NS', 'ICICIBANK.NS', 'WIPRO.NS'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-[#2962FF] text-white rounded-lg font-medium disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {isError && (
        <div className="bg-[#EF5350]/15 border border-[#EF5350]/40 text-[#EF5350] text-xs rounded-lg p-3">
          Failed to load news sentiment: {(error as Error)?.message ?? 'Unknown error'}
        </div>
      )}

      {data && (
        <>
          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs rounded-lg p-3">
            {data.disclaimer}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#1E222D] border border-[#2A2E39] rounded-xl p-4">
              <div className="text-xs text-[#787B86]">Positive</div>
              <div className="text-2xl font-bold text-[#26A69A] mt-1">{data.positive_pct}%</div>
              <div className="text-xs text-[#787B86]">{data.positive_count} articles</div>
            </div>
            <div className="bg-[#1E222D] border border-[#2A2E39] rounded-xl p-4">
              <div className="text-xs text-[#787B86]">Neutral</div>
              <div className="text-2xl font-bold text-[#D1D4DC] mt-1">{data.neutral_pct}%</div>
              <div className="text-xs text-[#787B86]">{data.neutral_count} articles</div>
            </div>
            <div className="bg-[#1E222D] border border-[#2A2E39] rounded-xl p-4">
              <div className="text-xs text-[#787B86]">Negative</div>
              <div className="text-2xl font-bold text-[#EF5350] mt-1">{data.negative_pct}%</div>
              <div className="text-xs text-[#787B86]">{data.negative_count} articles</div>
            </div>
          </div>

          <div className="bg-[#1E222D] border border-[#2A2E39] rounded-xl p-4 space-y-3">
            <h2 className="text-sm font-semibold">
              Financial News Headlines ({data.articles.some((a) => !a.is_demo) ? 'Live NewsAPI' : 'Demo Dataset'})
            </h2>
            {isLoading ? (
              <div className="text-xs text-[#787B86] py-6 text-center">Analyzing headlines...</div>
            ) : (
              <div className="divide-y divide-[#2A2E39]">
                {data.articles.map((a) => (
                  <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-1 max-w-2xl">
                      <div className="text-sm font-medium">{a.headline}</div>
                      <div className="text-xs text-[#787B86]">
                        {a.source} • {a.published_at}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          a.sentiment === 'positive'
                            ? 'bg-[#26A69A]/15 text-[#26A69A]'
                            : a.sentiment === 'negative'
                            ? 'bg-[#EF5350]/15 text-[#EF5350]'
                            : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        {a.sentiment.toUpperCase()} ({Math.round(a.confidence * 100)}%)
                      </span>
                      <a href={a.url} target="_blank" rel="noreferrer" className="text-[#2962FF] hover:underline text-xs flex items-center gap-1">
                        Source <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
