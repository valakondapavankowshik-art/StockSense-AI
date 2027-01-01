import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'

export function IndicatorsPage() {
  const [ticker, setTicker] = useState('TCS.NS')
  const [compareTicker, setCompareTicker] = useState('RELIANCE.NS')

  const { data: primary } = useQuery({ queryKey: ['ind', ticker], queryFn: () => api.getIndicators(ticker, '1Y') })
  const { data: secondary } = useQuery({ queryKey: ['ind', compareTicker], queryFn: () => api.getIndicators(compareTicker, '1Y') })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Technical Indicators</h1>
          <p className="text-xs text-slate-400">SMA20, SMA50, EMA20, RSI14, Annualized Volatility &amp; Max Drawdown</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <select value={ticker} onChange={(e) => setTicker(e.target.value)} className="px-3 py-1.5 bg-[#172033] border border-slate-700 rounded-lg">
            {['TCS.NS', 'INFY.NS', 'RELIANCE.NS', 'HDFCBANK.NS', 'ICICIBANK.NS', 'WIPRO.NS'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <span className="text-slate-400">vs</span>
          <select value={compareTicker} onChange={(e) => setCompareTicker(e.target.value)} className="px-3 py-1.5 bg-[#172033] border border-slate-700 rounded-lg">
            {['RELIANCE.NS', 'INFY.NS', 'TCS.NS', 'HDFCBANK.NS', 'ICICIBANK.NS', 'WIPRO.NS'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[primary, secondary].map((ind, idx) => (
          <div key={idx} className="bg-[#172033] border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-[#38BDF8]">{ind?.ticker ?? 'Loading...'}</h2>
              <span className="text-[11px] text-slate-400">{ind?.data_source}</span>
            </div>
            {ind && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#0B1120] p-3 rounded-lg">
                  <div className="text-slate-400">Latest Close</div>
                  <div className="font-mono font-bold text-base">₹{ind.latest_close}</div>
                </div>
                <div className="bg-[#0B1120] p-3 rounded-lg">
                  <div className="text-slate-400">RSI (14)</div>
                  <div className="font-mono font-bold text-base">{ind.rsi14 ?? '—'}</div>
                </div>
                <div className="bg-[#0B1120] p-3 rounded-lg">
                  <div className="text-slate-400">SMA 20 / SMA 50</div>
                  <div className="font-mono font-semibold">{ind.sma20 ?? '—'} / {ind.sma50 ?? '—'}</div>
                </div>
                <div className="bg-[#0B1120] p-3 rounded-lg">
                  <div className="text-slate-400">EMA 20</div>
                  <div className="font-mono font-semibold">{ind.ema20 ?? '—'}</div>
                </div>
                <div className="bg-[#0B1120] p-3 rounded-lg">
                  <div className="text-slate-400">1Y Return</div>
                  <div className={`font-mono font-bold ${ind.total_return_pct >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                    {ind.total_return_pct}%
                  </div>
                </div>
                <div className="bg-[#0B1120] p-3 rounded-lg">
                  <div className="text-slate-400">Ann. Volatility / Max DD</div>
                  <div className="font-mono font-semibold">{ind.annualized_volatility_pct}% / {ind.max_drawdown_pct}%</div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
