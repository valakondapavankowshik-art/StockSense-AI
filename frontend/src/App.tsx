import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Layout } from './components/Layout'
import { OverviewPage } from './pages/OverviewPage'
import { ExplorerPage } from './pages/ExplorerPage'
import { IndicatorsPage } from './pages/IndicatorsPage'
import { SentimentPage } from './pages/SentimentPage'
import { ChatPage } from './pages/ChatPage'
import { RagPage } from './pages/RagPage'
import { PortfolioPage } from './pages/PortfolioPage'
import { GaapeLabPage } from './pages/GaapeLabPage'
import { MonitoringPage } from './pages/MonitoringPage'
import { SettingsPage } from './pages/SettingsPage'

const queryClient = new QueryClient()

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/explorer" element={<ExplorerPage />} />
            <Route path="/indicators" element={<IndicatorsPage />} />
            <Route path="/sentiment" element={<SentimentPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/rag" element={<RagPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/gaape-lab" element={<GaapeLabPage />} />
            <Route path="/monitoring" element={<MonitoringPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
