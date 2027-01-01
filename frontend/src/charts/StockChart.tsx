import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  PriceScaleMode as LwPriceScaleMode,
  createChart,
  type IChartApi,
} from 'lightweight-charts'
import type { IndicatorPoint, OHLCVBar } from '../types/api'
import type { ChartSettings } from '../types/chartSettings'

export interface StockChartHandle {
  zoomIn: () => void
  zoomOut: () => void
  fitContent: () => void
}

interface StockChartProps {
  ticker: string
  bars: OHLCVBar[]
  indicators?: IndicatorPoint[]
  settings: ChartSettings
  height?: number
}

export const StockChart = forwardRef<StockChartHandle, StockChartProps>(function StockChart(
  { ticker, bars, indicators = [], settings, height = 460 },
  ref
) {
  const mainRef = useRef<HTMLDivElement>(null)
  const rsiRef = useRef<HTMLDivElement>(null)
  const chartApiRef = useRef<IChartApi | null>(null)
  const [tooltip, setTooltip] = useState<OHLCVBar | null>(null)

  const isDark = settings.theme === 'dark'
  const bgColor = isDark ? '#131722' : '#FFFFFF'
  const textColor = isDark ? '#D1D4DC' : '#334155'
  const gridColor = isDark ? '#2A2E39' : '#F1F5F9'
  const borderColor = isDark ? '#2A2E39' : '#E2E8F0'

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      const ts = chartApiRef.current?.timeScale()
      if (!ts) return
      const range = ts.getVisibleLogicalRange()
      if (range) {
        const span = (range.to - range.from) * 0.2
        ts.setVisibleLogicalRange({ from: range.from + span, to: range.to - span })
      }
    },
    zoomOut: () => {
      const ts = chartApiRef.current?.timeScale()
      if (!ts) return
      const range = ts.getVisibleLogicalRange()
      if (range) {
        const span = (range.to - range.from) * 0.25
        ts.setVisibleLogicalRange({ from: range.from - span, to: range.to + span })
      }
    },
    fitContent: () => {
      chartApiRef.current?.timeScale().fitContent()
    },
  }))

  useEffect(() => {
    if (!mainRef.current || bars.length === 0) return

    const chart = createChart(mainRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: bgColor },
        textColor,
      },
      grid: {
        vertLines: { color: gridColor, visible: settings.showGrid },
        horzLines: { color: gridColor, visible: settings.showGrid },
      },
      width: mainRef.current.clientWidth,
      height,
      crosshair: {
        mode: settings.magnetCrosshair ? CrosshairMode.Magnet : CrosshairMode.Normal,
      },
      timeScale: { borderColor, timeVisible: true },
      rightPriceScale: {
        borderColor,
        mode: settings.priceScaleMode === 'logarithmic' ? LwPriceScaleMode.Logarithmic : LwPriceScaleMode.Normal,
      },
    })
    chartApiRef.current = chart

    if (settings.chartType === 'candlestick') {
      const candleSeries = chart.addSeries(CandlestickSeries, {
        upColor: settings.bullColor,
        downColor: settings.bearColor,
        borderVisible: false,
        wickUpColor: settings.bullColor,
        wickDownColor: settings.bearColor,
      })
      candleSeries.setData(bars.map((b) => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close })))
    } else if (settings.chartType === 'line') {
      const lineSeries = chart.addSeries(LineSeries, { color: '#38BDF8', lineWidth: 2 })
      lineSeries.setData(bars.map((b) => ({ time: b.time, value: b.close })))
    } else {
      const areaSeries = chart.addSeries(AreaSeries, {
        lineColor: '#38BDF8',
        topColor: 'rgba(56, 189, 248, 0.35)',
        bottomColor: 'rgba(56, 189, 248, 0.02)',
        lineWidth: 2,
      })
      areaSeries.setData(bars.map((b) => ({ time: b.time, value: b.close })))
    }

    if (settings.showVolume) {
      const volumeSeries = chart.addSeries(HistogramSeries, {
        priceFormat: { type: 'volume' },
        priceScaleId: '',
      })
      volumeSeries.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } })
      volumeSeries.setData(
        bars.map((b) => ({
          time: b.time,
          value: b.volume,
          color: b.close >= b.open ? `${settings.bullColor}55` : `${settings.bearColor}55`,
        }))
      )
    }

    if (settings.showSma20 && indicators.length) {
      const s = chart.addSeries(LineSeries, { color: '#F59E0B', lineWidth: 1, title: 'SMA20' })
      s.setData(indicators.filter((p) => p.sma20 !== null).map((p) => ({ time: p.time, value: p.sma20! })))
    }
    if (settings.showSma50 && indicators.length) {
      const s = chart.addSeries(LineSeries, { color: '#A855F7', lineWidth: 1, title: 'SMA50' })
      s.setData(indicators.filter((p) => p.sma50 !== null).map((p) => ({ time: p.time, value: p.sma50! })))
    }
    if (settings.showEma20 && indicators.length) {
      const s = chart.addSeries(LineSeries, { color: '#38BDF8', lineWidth: 1, title: 'EMA20' })
      s.setData(indicators.filter((p) => p.ema20 !== null).map((p) => ({ time: p.time, value: p.ema20! })))
    }

    const barMap = new Map(bars.map((b) => [b.time, b]))
    chart.subscribeCrosshairMove((param) => {
      if (param.time && typeof param.time === 'string') {
        setTooltip(barMap.get(param.time) ?? null)
      } else {
        setTooltip(bars[bars.length - 1] ?? null)
      }
    })
    setTooltip(bars[bars.length - 1] ?? null)

    chart.timeScale().fitContent()

    const ro = new ResizeObserver(() => {
      if (mainRef.current) chart.applyOptions({ width: mainRef.current.clientWidth })
    })
    ro.observe(mainRef.current)

    return () => {
      ro.disconnect()
      chartApiRef.current = null
      chart.remove()
    }
  }, [bars, indicators, settings, height, bgColor, textColor, gridColor, borderColor])

  useEffect(() => {
    if (!settings.showRsi || !rsiRef.current || indicators.length === 0) return
    const rsiData = indicators.filter((p) => p.rsi14 !== null).map((p) => ({ time: p.time, value: p.rsi14! }))
    if (rsiData.length === 0) return

    const rsiChart = createChart(rsiRef.current, {
      layout: { background: { type: ColorType.Solid, color: bgColor }, textColor },
      grid: {
        vertLines: { color: gridColor, visible: settings.showGrid },
        horzLines: { color: gridColor, visible: settings.showGrid },
      },
      width: rsiRef.current.clientWidth,
      height: 115,
      timeScale: { borderColor },
      rightPriceScale: { borderColor },
    })
    const rsiSeries = rsiChart.addSeries(LineSeries, { color: '#38BDF8', lineWidth: 2, title: 'RSI(14)' })
    rsiSeries.setData(rsiData)
    rsiChart.timeScale().fitContent()

    const ro = new ResizeObserver(() => {
      if (rsiRef.current) rsiChart.applyOptions({ width: rsiRef.current.clientWidth })
    })
    ro.observe(rsiRef.current)

    return () => {
      ro.disconnect()
      rsiChart.remove()
    }
  }, [indicators, settings.showRsi, settings.showGrid, bgColor, textColor, gridColor, borderColor])

  const activeBar = tooltip ?? bars[bars.length - 1]
  const isUp = activeBar ? activeBar.close >= activeBar.open : true

  return (
    <div className="relative flex flex-col">
      {activeBar && (
        <div
          className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono px-3 py-1.5 border-b ${
            isDark ? 'bg-[#0B1120] border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <span className="font-bold text-[#38BDF8]">{ticker}</span>
          <span>{activeBar.time}</span>
          <span>O <strong className={isUp ? 'text-[#22C55E]' : 'text-[#EF4444]'}>₹{activeBar.open}</strong></span>
          <span>H <strong className={isUp ? 'text-[#22C55E]' : 'text-[#EF4444]'}>₹{activeBar.high}</strong></span>
          <span>L <strong className={isUp ? 'text-[#22C55E]' : 'text-[#EF4444]'}>₹{activeBar.low}</strong></span>
          <span>C <strong className={isUp ? 'text-[#22C55E]' : 'text-[#EF4444]'}>₹{activeBar.close}</strong></span>
          <span>Vol <strong>{activeBar.volume.toLocaleString()}</strong></span>
        </div>
      )}
      <div ref={mainRef} className="w-full" />
      {settings.showRsi && (
        <div className={`border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div ref={rsiRef} className="w-full" />
        </div>
      )}
      <div className={`flex items-center justify-between px-3 py-1 text-[10px] border-t ${isDark ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-500'}`}>
        <span>Mouse wheel: Zoom • Drag: Pan • Crosshair: Inspect OHLCV</span>
        <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" className="hover:underline">
          Charts powered by TradingView Lightweight Charts™
        </a>
      </div>
    </div>
  )
})
