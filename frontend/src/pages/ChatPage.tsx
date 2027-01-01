import { useState } from 'react'
import { Send, ShieldAlert, Wrench } from 'lucide-react'
import { api } from '../services/api'
import type { ChatResponse } from '../types/api'

const EXAMPLES = [
  'Explain TCS RSI',
  'Summarize Infosys news sentiment',
  'Compare TCS and Reliance historical volatility',
  'What are risks from this annual report?',
]

export function ChatPage() {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<{ q: string; res: ChatResponse }[]>([])

  const send = async (msg: string) => {
    if (!msg.trim() || loading) return
    setLoading(true)
    try {
      const res = await api.chat(msg)
      setHistory((prev) => [...prev, { q: msg, res }])
      setInput('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold">AI Financial Chat</h1>
        <p className="text-xs text-slate-400">Read-only allow-listed tools • Pydantic-validated responses • Prompt-injection guardrails</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => send(ex)}
            className="text-xs px-3 py-1.5 rounded-full bg-[#172033] border border-slate-700 hover:border-[#38BDF8] text-slate-300"
          >
            {ex}
          </button>
        ))}
      </div>

      <div className="bg-[#172033] border border-slate-800 rounded-xl p-4 min-h-[320px] space-y-4">
        {history.length === 0 && (
          <div className="text-xs text-slate-400 text-center py-12">
            Ask a question above or click an example prompt to inspect tool-grounded responses.
          </div>
        )}
        {history.map((item, idx) => (
          <div key={idx} className="space-y-2 border-b border-slate-800 pb-4 last:border-0">
            <div className="text-xs font-semibold text-[#38BDF8]">You: {item.q}</div>
            <div className="text-sm text-slate-100 leading-relaxed">{item.res.answer}</div>
            {item.res.guardrail_triggered && (
              <div className="flex items-center gap-1.5 text-xs text-[#EF4444]">
                <ShieldAlert className="w-3.5 h-3.5" /> Guardrail Triggered
              </div>
            )}
            {item.res.tools_used.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {item.res.tools_used.map((t, i) => (
                  <span key={i} className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-[#0B1120] border border-slate-700 text-slate-300">
                    <Wrench className="w-3 h-3 text-[#38BDF8]" /> {t.tool_name}: {t.summary}
                  </span>
                ))}
              </div>
            )}
            <div className="text-[11px] text-slate-500">
              Model: {item.res.model_used} • {item.res.timestamp}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
        className="flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about RSI, news sentiment, volatility, or annual report risks..."
          className="flex-1 px-3 py-2 text-sm bg-[#172033] border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-[#38BDF8] text-slate-950 font-semibold text-xs rounded-lg flex items-center gap-1.5 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" /> {loading ? 'Thinking...' : 'Send'}
        </button>
      </form>
    </div>
  )
}
