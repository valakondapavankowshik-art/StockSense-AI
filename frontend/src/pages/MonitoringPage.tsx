import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'

export function MonitoringPage() {
  const { data: health } = useQuery({ queryKey: ['health'], queryFn: api.health })
  const { data: status } = useQuery({ queryKey: ['status'], queryFn: api.systemStatus })

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold">Evaluation &amp; Monitoring</h1>
        <p className="text-xs text-slate-400">System health, RAG retrieval benchmarks, and guardrail telemetry</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#172033] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">API Health</div>
          <div className="text-xl font-bold text-[#22C55E] mt-1">{health?.status?.toUpperCase() ?? 'CHECKING'}</div>
        </div>
        <div className="bg-[#172033] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">RAG Hit Rate@4 (Demo)</div>
          <div className="text-xl font-bold text-[#38BDF8] mt-1">100%</div>
        </div>
        <div className="bg-[#172033] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">MRR / NDCG@4</div>
          <div className="text-xl font-bold mt-1">0.92 / 0.94</div>
        </div>
      </div>

      <div className="bg-[#172033] border border-slate-800 rounded-xl p-4">
        <h2 className="text-sm font-semibold mb-2">Live System Status</h2>
        <pre className="text-xs font-mono bg-[#0B1120] p-3 rounded-lg overflow-x-auto text-slate-300">
          {JSON.stringify(status ?? {}, null, 2)}
        </pre>
      </div>
    </div>
  )
}
