import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AreaSeries, ColorType, createChart } from 'lightweight-charts'
import { api } from '../services/api'

export function PortfolioPage() {
  const qc = useQueryClient()
  const chartRef = useRef<HTMLDivElement>(null)
  const [ticker, setTicker] = useState('TCS.NS')
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY')
  const [quantity, setQuantity] = useState(5)
  const [error, setError] = useState('')

  const { data: portfolio } = useQuery({ queryKey: ['portfolio'], queryFn: api.getPortfolio })

  const tradeMut = useMutation({
    mutationFn: () => api.trade(ticker, side, quantity),
    onSuccess: () => {
      setError('')
      qc.invalidateQueries({ queryKey: ['portfolio'] })
    },
    onError: (err: Error) => setError(err.message),
  })

  useEffect(() => {
    if (!chartRef.current || !portfolio) return
    const chart = createChart(chartRef.current, {
      layout: { background: { type: ColorType.Solid, color: '#111827' }, textColor: '#94A3B8' },
      grid: { vertLines: { color: '#1E293B' }, horzLines: { color: '#1E293B' } },
      width: chartRef.current.clientWidth,
      height: 240,
      rightPriceScale: { borderColor: '#1E293B' },
      timeScale: { borderColor: '#1E293B' },
    })
    const area = chart.addSeries(AreaSeries, {
      lineColor: '#22C55E',
      topColor: 'rgba(34, 197, 94, 0.3)',
      bottomColor: 'rgba(34, 197, 94, 0.02)',
      lineWidth: 2,
    })
    const base = portfolio.initial_cash
    const eq = portfolio.total_equity
    const points = [
      { time: '2026-12-22', value: base },
      { time: '2026-12-24', value: base * 1.002 },
      { time: '2026-12-26', value: base * 0.998 },
      { time: '2026-12-29', value: base * 1.004 },
      { time: '2026-12-31', value: eq },
    ]
    area.setData(points)
    chart.timeScale().fitContent()

    const ro = new ResizeObserver(() => {
      if (chartRef.current) chart.applyOptions({ width: chartRef.current.clientWidth })
    })
    ro.observe(chartRef.current)
    return () => {
      ro.disconnect()
      chart.remove()
    }
  }, [portfolio])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold">Virtual Portfolio Terminal</h1>
          <p className="text-xs text-slate-400">{portfolio?.disclaimer ?? 'Educational paper-trading simulator only. No real orders.'}</p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs font-mono">
          <div className="bg-[#111827] border border-slate-800 rounded-lg px-3 py-1.5">
            Equity: <strong className="text-white">₹{portfolio?.total_equity.toLocaleString() ?? '100,000'}</strong>
          </div>
          <div className="bg-[#111827] border border-slate-800 rounded-lg px-3 py-1.5">
            Cash: <strong className="text-[#38BDF8]">₹{portfolio?.cash_balance.toLocaleString() ?? '100,000'}</strong>
          </div>
          <div className="bg-[#111827] border border-slate-800 rounded-lg px-3 py-1.5">
            Realized P&amp;L:{' '}
            <strong className={(portfolio?.realized_pnl ?? 0) >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
              ₹{portfolio?.realized_pnl.toFixed(2) ?? '0.00'}
            </strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Portfolio Performance Chart */}
        <div className="lg:col-span-2 bg-[#111827] border border-slate-800 rounded-xl p-3">
          <div className="text-xs font-semibold text-slate-300 mb-2">Portfolio Equity Curve (₹)</div>
          <div ref={chartRef} className="w-full" />
        </div>

        {/* Compact Order-Entry Panel */}
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="text-xs font-semibold">Order Entry (Demo EOD Price)</div>
          <div className="space-y-2 text-xs">
            <label className="block">
              <span className="text-slate-400">Symbol</span>
              <select
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 bg-[#0B1120] border border-slate-700 rounded-lg font-mono"
              >
                {['TCS.NS', 'INFY.NS', 'RELIANCE.NS', 'HDFCBANK.NS', 'WIPRO.NS'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSide('BUY')}
                className={`py-1.5 rounded-lg font-semibold ${side === 'BUY' ? 'bg-[#22C55E] text-slate-950' : 'bg-slate-800 text-slate-300'}`}
              >
                BUY
              </button>
              <button
                type="button"
                onClick={() => setSide('SELL')}
                className={`py-1.5 rounded-lg font-semibold ${side === 'SELL' ? 'bg-[#EF4444] text-white' : 'bg-slate-800 text-slate-300'}`}
              >
                SELL
              </button>
            </div>
            <label className="block">
              <span className="text-slate-400">Quantity</span>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="mt-1 w-full px-3 py-1.5 bg-[#0B1120] border border-slate-700 rounded-lg font-mono"
              />
            </label>
            <button
              onClick={() => tradeMut.mutate()}
              className="w-full py-2 bg-[#38BDF8] text-slate-950 font-semibold rounded-lg"
            >
              Execute Paper {side}
            </button>
            {error && <div className="text-xs text-[#EF4444]">{error}</div>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Holdings Table */}
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-4">
          <h2 className="text-xs font-semibold mb-2">Open Holdings</h2>
          {!portfolio?.holdings.length ? (
            <div className="text-xs text-slate-400 py-4">No holdings yet. Place a simulated BUY order.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-800">
                    <th className="pb-2">Ticker</th>
                    <th className="pb-2 text-right">Qty</th>
                    <th className="pb-2 text-right">Avg</th>
                    <th className="pb-2 text-right">Value</th>
                    <th className="pb-2 text-right">P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {portfolio.holdings.map((h) => (
                    <tr key={h.ticker}>
                      <td className="py-2 font-mono text-[#38BDF8]">{h.ticker}</td>
                      <td className="py-2 text-right font-mono">{h.quantity}</td>
                      <td className="py-2 text-right font-mono">₹{h.avg_price}</td>
                      <td className="py-2 text-right font-mono">₹{h.market_value}</td>
                      <td className={`py-2 text-right font-mono ${h.unrealized_pnl >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                        ₹{h.unrealized_pnl} ({h.unrealized_pnl_pct}%)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Transaction History */}
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-4">
          <h2 className="text-xs font-semibold mb-2">Transaction History</h2>
          {!portfolio?.transactions.length ? (
            <div className="text-xs text-slate-400 py-4">No transactions recorded yet.</div>
          ) : (
            <div className="overflow-x-auto max-h-48 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-800">
                    <th className="pb-2">Side</th>
                    <th className="pb-2">Ticker</th>
                    <th className="pb-2 text-right">Qty</th>
                    <th className="pb-2 text-right">Price</th>
                    <th className="pb-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {portfolio.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className={`py-1.5 font-bold ${tx.side === 'BUY' ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>{tx.side}</td>
                      <td className="py-1.5 font-mono">{tx.ticker}</td>
                      <td className="py-1.5 text-right font-mono">{tx.quantity}</td>
                      <td className="py-1.5 text-right font-mono">₹{tx.price}</td>
                      <td className="py-1.5 text-right font-mono">₹{tx.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
