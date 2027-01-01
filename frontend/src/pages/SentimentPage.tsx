import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { api } from '../services/api'

export function SentimentPage() {
  const [ticker, setTicker] = useState('TCS.NS')
  const { data, isLoading } = useQuery({
    queryKey: ['sentiment', ticker],
    queryFn: () => api.getNewsSentiment(ticker),
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">MarketMood News Sentiment</h1>
          <p className="text-xs text-slate-400">{data?.model_used ?? 'FinBERT Sentiment Pipeline'}</p>
        </div>
        <select value={ticker} onChange={(e) => setTicker(e.target.value)} className="px-3 py-1.5 text-xs bg-[#172033] border border-slate-700 rounded-lg">
          {['TCS.NS', 'INFY.NS', 'RELIANCE.NS', 'HDFCBANK.NS'].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      {data && (
        <>
          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs rounded-lg p-3">
            {data.disclaimer}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#172033] border border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-400">Positive</div>
              <div className="text-2xl font-bold text-[#22C55E] mt-1">{data.positive_pct}%</div>
              <div className="text-xs text-slate-400">{data.positive_count} articles</div>
            </div>
            <div className="bg-[#172033] border border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-400">Neutral</div>
              <div className="text-2xl font-bold text-slate-200 mt-1">{data.neutral_pct}%</div>
              <div className="text-xs text-slate-400">{data.neutral_count} articles</div>
            </div>
            <div className="bg-[#172033] border border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-400">Negative</div>
              <div className="text-2xl font-bold text-[#EF4444] mt-1">{data.negative_pct}%</div>
              <div className="text-xs text-slate-400">{data.negative_count} articles</div>
            </div>
          </div>

          <div className="bg-[#172033] border border-slate-800 rounded-xl p-4 space-y-3">
            <h2 className="text-sm font-semibold">Headlines (Demo Dataset)</h2>
            {isLoading ? (
              <div className="text-xs text-slate-400">Analyzing headlines...</div>
            ) : (
              <div className="divide-y divide-slate-800">
                {data.articles.map((a) => (
                  <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="text-sm font-medium">{a.headline}</div>
                      <div className="text-xs text-slate-400">
                        {a.source} • {a.published_at}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          a.sentiment === 'positive'
                            ? 'bg-emerald-500/15 text-[#22C55E]'
                            : a.sentiment === 'negative'
                            ? 'bg-red-500/15 text-[#EF4444]'
                            : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        {a.sentiment.toUpperCase()} ({Math.round(a.confidence * 100)}%)
                      </span>
                      <a href={a.url} target="_blank" rel="noreferrer" className="text-[#38BDF8] hover:underline text-xs flex items-center gap-1">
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
