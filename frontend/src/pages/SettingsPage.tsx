import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'

export function SettingsPage() {
  const { data: status } = useQuery({ queryKey: ['status'], queryFn: api.systemStatus })

  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold">Settings &amp; 12-Factor Configuration</h1>
        <p className="text-xs text-slate-400">Environment-driven configuration (.env) — secrets are never stored in frontend code.</p>
      </div>
      <div className="bg-[#172033] border border-slate-800 rounded-xl p-4 space-y-2 text-xs">
        <div>Demo Mode: <span className="font-mono text-[#22C55E]">{String(status?.demo_mode ?? true)}</span></div>
        <div>LLM Provider: <span className="font-mono">{String(status?.llm_provider ?? 'gemini')}</span></div>
        <div>LLM API Key Configured: <span className="font-mono">{String(status?.llm_configured ?? false)}</span></div>
        <div>Storage Mode: <span className="font-mono">{String(status?.storage_mode ?? 'In-Memory / Local Demo Fallback')}</span></div>
      </div>
    </div>
  )
}
