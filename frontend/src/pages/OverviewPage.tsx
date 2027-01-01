import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ChevronDown,
  ChevronUp,
  Maximize,
  Minimize,
  Moon,
  Search,
  Settings2,
  SlidersHorizontal,
  Sun,
} from 'lucide-react'
import { StockChart, type StockChartHandle } from '../charts/StockChart'
import { api } from '../services/api'
import {
  DEFAULT_SETTINGS,
  loadChartSettings,
  saveChartSettings,
  type ChartSettings,
  type ChartType,
} from '../types/chartSettings'

const RANGES = ['1M', '3M', '6M', '1Y', '5Y'] as const
type BottomTab = 'news' | 'indicators' | 'chat' | 'portfolio'

export function OverviewPage() {
  const chartRef = useRef<StockChartHandle>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [ticker, setTicker] = useState('TCS.NS')
  const [search, setSearch] = useState('')
  const [range, setRange] = useState<string>('1Y')
  const [settings, setSettings] = useState<ChartSettings>(loadChartSettings)
  const [showIndicators, setShowIndicators] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [bottomOpen, setBottomOpen] = useState(true)
  const [bottomTab, setBottomTab] = useState<BottomTab>('news')
  const [chatInput, setChatInput] = useState('')
  const [chatReply, setChatReply] = useState<string | null>(null)

  useEffect(() => {
    saveChartSettings(settings)
  }, [settings])

  const updateSetting = <K extends keyof ChartSettings>(key: K, val: ChartSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: val }))
  }

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen().catch(() => {})
      setIsFullscreen(true)
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
      setIsFullscreen(false)
    }
  }

  const { data: stocks } = useQuery({ queryKey: ['stocks', search], queryFn: () => api.searchStocks(search) })
  const { data: history, isLoading } = useQuery({
    queryKey: ['history', ticker, range],
    queryFn: () => api.getHistory(ticker, range),
  })
  const { data: indicators } = useQuery({
    queryKey: ['indicators', ticker, range],
    queryFn: () => api.getIndicators(ticker, range),
  })
  const { data: sentiment } = useQuery({
    queryKey: ['sentiment', ticker],
    queryFn: () => api.getNewsSentiment(ticker),
  })
  const { data: portfolio } = useQuery({ queryKey: ['portfolio'], queryFn: api.getPortfolio })

  const isDark = settings.theme === 'dark'
  const panelBg = isDark ? 'bg-[#1E222D] border-[#2A2E39] text-[#D1D4DC]' : 'bg-white border-slate-200 text-slate-900'
  const subBg = isDark ? 'bg-[#131722] border-[#2A2E39]' : 'bg-slate-50 border-slate-200'

  const sendQuickChat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim()) return
    const res = await api.chat(chatInput, ticker)
    setChatReply(res.answer)
    setChatInput('')
  }

  return (
    <div ref={containerRef} className={`flex flex-col h-full rounded-lg border overflow-hidden ${panelBg}`}>
      {/* Compact Top Trading Toolbar */}
      <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b text-xs ${panelBg}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-[#2962FF] tracking-tight">StockSense AI</span>
          <div className={`h-4 w-px ${isDark ? 'bg-[#2A2E39]' : 'bg-slate-300'}`} />

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#787B86] absolute left-2 top-1.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search NSE..."
              className={`pl-7 pr-2 py-1 w-28 rounded border text-xs focus:outline-none focus:ring-1 focus:ring-[#2962FF] ${subBg}`}
            />
          </div>

          <select
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            aria-label="Select ticker"
            className={`px-2 py-1 rounded border font-mono font-bold text-[#2962FF] ${subBg}`}
          >
            {(stocks ?? [{ ticker: 'TCS.NS' }]).map((s) => (
              <option key={s.ticker} value={s.ticker}>
                {s.ticker}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-0.5">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-2 py-1 rounded font-medium ${
                  range === r ? 'bg-[#2962FF] text-white' : 'hover:bg-[#2A2E39]/60 text-[#787B86]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className={`h-4 w-px ${isDark ? 'bg-[#2A2E39]' : 'bg-slate-300'}`} />

          {(['candlestick', 'line', 'area'] as ChartType[]).map((ct) => (
            <button
              key={ct}
              onClick={() => updateSetting('chartType', ct)}
              className={`px-2 py-1 rounded capitalize ${
                settings.chartType === ct ? 'bg-[#2962FF]/20 text-[#2962FF] font-semibold' : 'hover:bg-[#2A2E39]/60'
              }`}
            >
              {ct}
            </button>
          ))}

          <div className="relative">
            <button
              onClick={() => setShowIndicators((v) => !v)}
              className="flex items-center gap-1 px-2 py-1 rounded hover:bg-[#2A2E39]/60"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#2962FF]" /> Indicators
            </button>
            {showIndicators && (
              <div className={`absolute left-0 mt-1 w-44 p-2.5 rounded-lg border shadow-xl z-30 space-y-1.5 ${panelBg}`}>
                {(
                  [
                    ['showSma20', 'SMA (20)'],
                    ['showSma50', 'SMA (50)'],
                    ['showEma20', 'EMA (20)'],
                    ['showRsi', 'RSI (14)'],
                    ['showVolume', 'Volume'],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="flex items-center justify-between cursor-pointer text-xs">
                    <span>{label}</span>
                    <input type="checkbox" checked={settings[k]} onChange={(e) => updateSetting(k, e.target.checked)} />
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button onClick={() => setShowSettings(true)} className="p-1.5 rounded hover:bg-[#2A2E39]/60" title="Chart Settings">
            <Settings2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={toggleFullscreen} className="p-1.5 rounded hover:bg-[#2A2E39]/60" title="Fullscreen">
            {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => updateSetting('theme', isDark ? 'light' : 'dark')}
            className="p-1.5 rounded hover:bg-[#2A2E39]/60"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Split: Center Chart (72%) + Right Watchlist & Info (28%) */}
      <div className="flex-1 flex min-h-0">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 min-h-[340px] overflow-hidden">
            {isLoading || !history ? (
              <div className="h-full flex items-center justify-center text-xs text-[#787B86]">Loading chart...</div>
            ) : (
              <StockChart
                ref={chartRef}
                ticker={ticker}
                bars={history.bars}
                indicators={indicators?.series}
                settings={settings}
                height={bottomOpen ? (settings.showRsi ? 290 : 390) : settings.showRsi ? 420 : 520}
              />
            )}
          </div>

          {/* Collapsible Bottom Panel */}
          <div className={`border-t ${panelBg}`}>
            <div className="flex items-center justify-between px-3 py-1 border-b border-inherit text-xs">
              <div className="flex items-center gap-3">
                {(['news', 'indicators', 'chat', 'portfolio'] as BottomTab[]).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => {
                      setBottomTab(tab)
                      setBottomOpen(true)
                    }}
                    className={`capitalize py-0.5 font-medium ${
                      bottomTab === tab && bottomOpen ? 'text-[#2962FF] border-b-2 border-[#2962FF]' : 'text-[#787B86]'
                    }`}
                  >
                    {tab === 'chat' ? 'AI Assistant' : tab}
                  </button>
                ))}
              </div>
              <button onClick={() => setBottomOpen((v) => !v)} className="p-0.5 text-[#787B86] hover:text-white">
                {bottomOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>

            {bottomOpen && (
              <div className={`h-28 overflow-y-auto p-2.5 text-xs ${subBg}`}>
                {bottomTab === 'news' && (
                  <div className="space-y-1.5">
                    {sentiment?.articles.map((a) => (
                      <div key={a.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">{a.headline}</span>
                        <span
                          className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            a.sentiment === 'positive'
                              ? 'bg-[#26A69A]/20 text-[#26A69A]'
                              : a.sentiment === 'negative'
                              ? 'bg-[#EF5350]/20 text-[#EF5350]'
                              : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {a.sentiment.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {bottomTab === 'indicators' && indicators && (
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 font-mono">
                    <div>Close: ₹{indicators.latest_close}</div>
                    <div>RSI(14): {indicators.rsi14 ?? '—'}</div>
                    <div>SMA20: {indicators.sma20 ?? '—'}</div>
                    <div>EMA20: {indicators.ema20 ?? '—'}</div>
                    <div>Vol: {indicators.annualized_volatility_pct}%</div>
                    <div className="text-[#EF5350]">MaxDD: {indicators.max_drawdown_pct}%</div>
                  </div>
                )}
                {bottomTab === 'chat' && (
                  <div className="space-y-1.5">
                    <form onSubmit={sendQuickChat} className="flex gap-2">
                      <input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder={`Ask AI about ${ticker} RSI, sentiment, or risks...`}
                        className={`flex-1 px-2.5 py-1 rounded border text-xs ${panelBg}`}
                      />
                      <button type="submit" className="px-3 py-1 bg-[#2962FF] text-white rounded font-semibold">
                        Ask
                      </button>
                    </form>
                    {chatReply && <div className="text-slate-300">{chatReply}</div>}
                  </div>
                )}
                {bottomTab === 'portfolio' && portfolio && (
                  <div className="flex flex-wrap items-center gap-6 font-mono">
                    <div>Equity: ₹{portfolio.total_equity.toLocaleString()}</div>
                    <div>Cash: ₹{portfolio.cash_balance.toLocaleString()}</div>
                    <div>Holdings: {portfolio.holdings.length}</div>
                    <div>Realized P&amp;L: ₹{portfolio.realized_pnl.toFixed(2)}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right-Side Watchlist & Company/Sentiment Panel */}
        <div className={`hidden lg:flex w-72 border-l flex-col ${panelBg}`}>
          <div className="px-3 py-2 border-b border-inherit text-xs font-semibold flex items-center justify-between">
            <span>Watchlist (NSE)</span>
            <span className="text-[10px] text-[#787B86]">{stocks?.length ?? 0}</span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[#2A2E39]/60">
            {stocks?.map((s) => (
              <button
                key={s.ticker}
                onClick={() => setTicker(s.ticker)}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-[#2A2E39]/40 ${
                  s.ticker === ticker ? 'bg-[#2962FF]/15 border-l-2 border-[#2962FF]' : ''
                }`}
              >
                <div>
                  <div className="font-mono font-bold">{s.ticker}</div>
                  <div className="text-[10px] text-[#787B86] truncate max-w-[125px]">{s.sector}</div>
                </div>
                <div className="text-right font-mono">
                  <div>₹{s.last_price.toFixed(2)}</div>
                  <div className={`text-[10px] ${s.change_pct >= 0 ? 'text-[#26A69A]' : 'text-[#EF5350]'}`}>
                    {s.change_pct >= 0 ? '+' : ''}
                    {s.change_pct}%
                  </div>
                </div>
              </button>
            ))}
          </div>

          {sentiment && (
            <div className={`p-3 border-t border-inherit text-xs space-y-1.5 ${subBg}`}>
              <div className="font-semibold flex items-center justify-between">
                <span>{ticker} Sentiment</span>
                <span className="text-[#26A69A] font-mono">{sentiment.positive_pct}% Pos</span>
              </div>
              <div className="text-[10px] text-[#787B86]">
                {sentiment.positive_count} Pos • {sentiment.neutral_count} Neu • {sentiment.negative_count} Neg
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chart Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className={`w-full max-w-sm rounded-xl border p-4 space-y-3 text-xs ${panelBg}`}>
            <div className="flex items-center justify-between font-bold text-sm">
              <span>Chart Settings</span>
              <button onClick={() => setShowSettings(false)}>✕</button>
            </div>
            <label className="flex items-center justify-between">
              <span>Bullish Candle</span>
              <input type="color" value={settings.bullColor} onChange={(e) => updateSetting('bullColor', e.target.value)} />
            </label>
            <label className="flex items-center justify-between">
              <span>Bearish Candle</span>
              <input type="color" value={settings.bearColor} onChange={(e) => updateSetting('bearColor', e.target.value)} />
            </label>
            <label className="flex items-center justify-between">
              <span>Show Grid</span>
              <input type="checkbox" checked={settings.showGrid} onChange={(e) => updateSetting('showGrid', e.target.checked)} />
            </label>
            <div className="flex justify-between pt-2">
              <button onClick={() => setSettings(DEFAULT_SETTINGS)} className="px-3 py-1 rounded bg-slate-700 text-white">
                Reset
              </button>
              <button onClick={() => setShowSettings(false)} className="px-3 py-1 rounded bg-[#2962FF] text-white font-semibold">
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
