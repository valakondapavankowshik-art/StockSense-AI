import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart2,
  Crosshair,
  Download,
  Grid,
  Maximize2,
  Moon,
  Search,
  Settings2,
  SlidersHorizontal,
  Sun,
  ZoomIn,
  ZoomOut,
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

export function ExplorerPage() {
  const chartRef = useRef<StockChartHandle>(null)
  const [ticker, setTicker] = useState('TCS.NS')
  const [search, setSearch] = useState('')
  const [range, setRange] = useState<string>('1Y')
  const [settings, setSettings] = useState<ChartSettings>(loadChartSettings)
  const [showIndicators, setShowIndicators] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    saveChartSettings(settings)
  }, [settings])

  const updateSetting = <K extends keyof ChartSettings>(key: K, val: ChartSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: val }))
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

  const isDark = settings.theme === 'dark'
  const panelBg = isDark ? 'bg-[#111827] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
  const subBg = isDark ? 'bg-[#0B1120] border-slate-800' : 'bg-slate-50 border-slate-200'

  const exportCsv = () => {
    if (!history?.bars.length) return
    const header = 'time,open,high,low,close,volume\n'
    const rows = history.bars.map((b) => `${b.time},${b.open},${b.high},${b.low},${b.close},${b.volume}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${ticker}_${range}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className={`flex flex-col h-[calc(100vh-4.5rem)] rounded-xl border overflow-hidden ${panelBg}`}>
      {/* Compact Top Toolbar */}
      <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b text-xs ${panelBg}`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search NSE..."
              className={`pl-7 pr-2 py-1 w-32 rounded border text-xs focus:outline-none focus:ring-1 focus:ring-[#38BDF8] ${subBg}`}
            />
          </div>
          <select
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            aria-label="Select ticker"
            className={`px-2.5 py-1 rounded border font-mono font-bold text-[#38BDF8] ${subBg}`}
          >
            {(stocks ?? [{ ticker: 'TCS.NS', name: 'TCS' }]).map((s) => (
              <option key={s.ticker} value={s.ticker}>
                {s.ticker}
              </option>
            ))}
          </select>

          <div className={`h-4 w-px ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />

          {(['candlestick', 'line', 'area'] as ChartType[]).map((ct) => (
            <button
              key={ct}
              onClick={() => updateSetting('chartType', ct)}
              className={`px-2 py-1 rounded capitalize ${
                settings.chartType === ct ? 'bg-[#38BDF8] text-slate-950 font-semibold' : 'hover:bg-slate-700/40'
              }`}
            >
              {ct}
            </button>
          ))}

          <div className={`h-4 w-px ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />

          <div className="relative">
            <button
              onClick={() => setShowIndicators((v) => !v)}
              className="flex items-center gap-1 px-2.5 py-1 rounded hover:bg-slate-700/40"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#38BDF8]" /> Indicators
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

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowSettings((v) => !v)}
            className="flex items-center gap-1 px-2.5 py-1 rounded hover:bg-slate-700/40"
            title="Chart Settings"
          >
            <Settings2 className="w-3.5 h-3.5" /> Settings
          </button>
          <button
            onClick={() => updateSetting('theme', isDark ? 'light' : 'dark')}
            className="p-1.5 rounded hover:bg-slate-700/40"
            aria-label="Toggle chart theme"
            title="Toggle Light/Dark Chart Theme"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
          </button>
          <button onClick={exportCsv} className="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-700/40">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* Main Workspace: Left Toolbar + Center Chart + Right Watchlist/Info */}
      <div className="flex-1 flex min-h-0">
        {/* Thin Left Vertical Toolbar */}
        <div className={`w-10 border-r flex flex-col items-center py-2 gap-2 ${panelBg}`}>
          <button
            onClick={() => updateSetting('magnetCrosshair', !settings.magnetCrosshair)}
            title="Toggle Magnet Crosshair"
            className={`p-1.5 rounded ${settings.magnetCrosshair ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : 'hover:bg-slate-700/40'}`}
          >
            <Crosshair className="w-4 h-4" />
          </button>
          <button onClick={() => chartRef.current?.zoomIn()} title="Zoom In" className="p-1.5 rounded hover:bg-slate-700/40">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button onClick={() => chartRef.current?.zoomOut()} title="Zoom Out" className="p-1.5 rounded hover:bg-slate-700/40">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button onClick={() => chartRef.current?.fitContent()} title="Fit Content" className="p-1.5 rounded hover:bg-slate-700/40">
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => updateSetting('showGrid', !settings.showGrid)}
            title="Toggle Grid"
            className={`p-1.5 rounded ${settings.showGrid ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : 'hover:bg-slate-700/40'}`}
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => updateSetting('showVolume', !settings.showVolume)}
            title="Toggle Volume"
            className={`p-1.5 rounded ${settings.showVolume ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : 'hover:bg-slate-700/40'}`}
          >
            <BarChart2 className="w-4 h-4" />
          </button>
        </div>

        {/* Center Chart Area (~72% width on desktop) */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-hidden">
            {isLoading || !history ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Loading TradingView chart...</div>
            ) : (
              <StockChart
                ref={chartRef}
                ticker={ticker}
                bars={history.bars}
                indicators={indicators?.series}
                settings={settings}
                height={settings.showRsi ? 360 : 475}
              />
            )}
          </div>

          {/* Bottom Range Toolbar */}
          <div className={`flex items-center justify-between px-3 py-1.5 border-t text-xs ${panelBg}`}>
            <div className="flex items-center gap-1">
              {RANGES.map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`px-2.5 py-0.5 rounded font-medium ${
                    range === r ? 'bg-[#38BDF8] text-slate-950' : 'hover:bg-slate-700/40'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="text-[11px] text-slate-400">
              {history?.freshness ?? 'Simulated EOD'} • TZ: {history?.timezone ?? 'Asia/Kolkata'}
            </div>
          </div>
        </div>

        {/* Right-Side Watchlist & Stock Info Panel */}
        <div className={`hidden lg:flex w-72 border-l flex-col ${panelBg}`}>
          <div className="px-3 py-2 border-b border-inherit text-xs font-semibold flex items-center justify-between">
            <span>NSE Watchlist</span>
            <span className="text-[10px] text-slate-400">{stocks?.length ?? 0} symbols</span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/40">
            {stocks?.map((s) => (
              <button
                key={s.ticker}
                onClick={() => setTicker(s.ticker)}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-700/30 ${
                  s.ticker === ticker ? 'bg-[#38BDF8]/10 border-l-2 border-[#38BDF8]' : ''
                }`}
              >
                <div>
                  <div className="font-mono font-bold">{s.ticker}</div>
                  <div className="text-[10px] text-slate-400 truncate max-w-[120px]">{s.sector}</div>
                </div>
                <div className="text-right font-mono">
                  <div>₹{s.last_price.toFixed(2)}</div>
                  <div className={`text-[10px] ${s.change_pct >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                    {s.change_pct >= 0 ? '+' : ''}
                    {s.change_pct}%
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Selected Stock Info Panel */}
          {indicators && (
            <div className={`p-3 border-t border-inherit text-xs space-y-2 ${subBg}`}>
              <div className="font-semibold flex items-center justify-between">
                <span>{ticker} Details</span>
                <span className="text-[10px] text-[#38BDF8]">{range}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="text-slate-400">Return:</div>
                <div className={`text-right font-mono ${indicators.total_return_pct >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                  {indicators.total_return_pct}%
                </div>
                <div className="text-slate-400">RSI (14):</div>
                <div className="text-right font-mono">{indicators.rsi14 ?? '—'}</div>
                <div className="text-slate-400">Ann. Volatility:</div>
                <div className="text-right font-mono">{indicators.annualized_volatility_pct}%</div>
                <div className="text-slate-400">Max Drawdown:</div>
                <div className="text-right font-mono text-[#EF4444]">{indicators.max_drawdown_pct}%</div>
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
              <span>Chart Appearance &amp; Settings</span>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="space-y-2">
              <label className="flex items-center justify-between">
                <span>Theme</span>
                <select
                  value={settings.theme}
                  onChange={(e) => updateSetting('theme', e.target.value as 'dark' | 'light')}
                  className={`px-2 py-1 rounded border ${subBg}`}
                >
                  <option value="dark">Dark Terminal</option>
                  <option value="light">Light Terminal</option>
                </select>
              </label>
              <label className="flex items-center justify-between">
                <span>Bullish Candle Color</span>
                <input type="color" value={settings.bullColor} onChange={(e) => updateSetting('bullColor', e.target.value)} />
              </label>
              <label className="flex items-center justify-between">
                <span>Bearish Candle Color</span>
                <input type="color" value={settings.bearColor} onChange={(e) => updateSetting('bearColor', e.target.value)} />
              </label>
              <label className="flex items-center justify-between">
                <span>Price Scale Mode</span>
                <select
                  value={settings.priceScaleMode}
                  onChange={(e) => updateSetting('priceScaleMode', e.target.value as 'normal' | 'logarithmic')}
                  className={`px-2 py-1 rounded border ${subBg}`}
                >
                  <option value="normal">Normal</option>
                  <option value="logarithmic">Logarithmic</option>
                </select>
              </label>
              <label className="flex items-center justify-between">
                <span>Show Grid Lines</span>
                <input type="checkbox" checked={settings.showGrid} onChange={(e) => updateSetting('showGrid', e.target.checked)} />
              </label>
              <label className="flex items-center justify-between">
                <span>Magnet Crosshair</span>
                <input type="checkbox" checked={settings.magnetCrosshair} onChange={(e) => updateSetting('magnetCrosshair', e.target.checked)} />
              </label>
            </div>
            <div className="flex justify-between pt-2">
              <button onClick={() => setSettings(DEFAULT_SETTINGS)} className="px-3 py-1 rounded bg-slate-700 text-white">
                Reset Defaults
              </button>
              <button onClick={() => setShowSettings(false)} className="px-3 py-1 rounded bg-[#38BDF8] text-slate-950 font-semibold">
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
