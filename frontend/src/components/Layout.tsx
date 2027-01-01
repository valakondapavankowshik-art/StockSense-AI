import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Bot,
  Briefcase,
  Cpu,
  FileText,
  Gauge,
  LayoutDashboard,
  Newspaper,
  Settings,
  TrendingUp,
} from 'lucide-react'

const NAV_ITEMS = [
  { to: '/', label: 'Trading Terminal (Overview)', icon: LayoutDashboard },
  { to: '/explorer', label: 'Stock Explorer', icon: TrendingUp },
  { to: '/indicators', label: 'Technical Indicators', icon: BarChart3 },
  { to: '/sentiment', label: 'MarketMood Sentiment', icon: Newspaper },
  { to: '/chat', label: 'AI Financial Chat', icon: Bot },
  { to: '/rag', label: 'Annual Report PDF RAG', icon: FileText },
  { to: '/portfolio', label: 'Virtual Portfolio', icon: Briefcase },
  { to: '/gaape-lab', label: 'GAAPE AI Lab', icon: Cpu },
  { to: '/monitoring', label: 'Evaluation & Monitoring', icon: Gauge },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#131722] text-[#D1D4DC]">
      {/* Narrow Icon-Only Navigation Rail (56px <= 64px) */}
      <aside className="w-14 shrink-0 bg-[#1E222D] border-r border-[#2A2E39] flex flex-col items-center py-2.5 justify-between">
        <div className="flex flex-col items-center gap-1.5 w-full">
          <div className="p-2 rounded-lg bg-[#2962FF]/15 text-[#2962FF] mb-2" title="StockSense AI (25CS2207E)">
            <Activity className="w-5 h-5" />
          </div>
          <nav className="flex flex-col items-center gap-1 w-full px-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={item.label}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `w-10 h-10 flex items-center justify-center rounded-lg transition-colors focus:outline-none focus:ring-1 focus:ring-[#2962FF] ${
                      isActive
                        ? 'bg-[#2962FF]/20 text-[#2962FF]'
                        : 'text-[#787B86] hover:bg-[#2A2E39] hover:text-[#D1D4DC]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                </NavLink>
              )
            })}
          </nav>
        </div>
        <div className="text-[9px] font-mono text-[#787B86] pb-1" title="Demo Mode">
          DEMO
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 min-h-0 overflow-y-auto bg-[#131722] p-2">{children}</main>
    </div>
  )
}
