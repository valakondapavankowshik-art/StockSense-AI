export type ChartType = 'candlestick' | 'line' | 'area'
export type PriceScaleMode = 'normal' | 'logarithmic'

export interface ChartSettings {
  theme: 'dark' | 'light'
  chartType: ChartType
  bullColor: string
  bearColor: string
  showGrid: boolean
  magnetCrosshair: boolean
  priceScaleMode: PriceScaleMode
  showVolume: boolean
  showSma20: boolean
  showSma50: boolean
  showEma20: boolean
  showRsi: boolean
}

const STORAGE_KEY = 'stocksense_chart_settings_v2'

export const DEFAULT_SETTINGS: ChartSettings = {
  theme: 'dark',
  chartType: 'candlestick',
  bullColor: '#26A69A',
  bearColor: '#EF5350',
  showGrid: true,
  magnetCrosshair: true,
  priceScaleMode: 'normal',
  showVolume: true,
  showSma20: true,
  showSma50: false,
  showEma20: false,
  showRsi: true,
}

export function loadChartSettings(): ChartSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveChartSettings(settings: ChartSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // ignore storage errors
  }
}
