import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'

const MODULES = [
  { mod: 'Module I', title: 'Generative AI & Tokenization', status: 'IMPLEMENTED', desc: 'BPE/WordPiece/SentencePiece comparison across English, Hindi, and Telugu + token economics.' },
  { mod: 'Module II', title: 'Foundations & Attention', status: 'DEMONSTRATED', desc: 'Scaled dot-product Softmax attention Q/K/V matrix demo + BERT vs GPT vs T5.' },
  { mod: 'Module III', title: 'Embeddings, Vector Stores & RAG', status: 'IMPLEMENTED', desc: 'Hybrid TF-IDF + BM25 retrieval, page-cited PDF RAG, Hit Rate@k / MRR / NDCG.' },
  { mod: 'Module IV', title: 'Prompt Engineering & Guardrails', status: 'IMPLEMENTED', desc: 'Pydantic schemas, allow-listed read-only tools, prompt-injection blocking.' },
  { mod: 'Module V', title: 'Fine-Tuning, LoRA & Alignment', status: 'DOCUMENTED', desc: 'PEFT/LoRA/QLoRA/DPO/RLHF tradeoffs & build-vs-buy decision matrix.' },
  { mod: 'Module VI', title: 'AI Platform Engineering', status: 'IMPLEMENTED', desc: 'React+Vite, FastAPI, Docker Compose, GitHub Actions, Terraform AWS IaC.' },
]

export function GaapeLabPage() {
  const [text, setText] = useState('StockSense AI analyzes TCS & Infosys.')
  const { data: tok } = useQuery({ queryKey: ['tok', text], queryFn: () => api.getTokenization(text) })
  const { data: att } = useQuery({
    queryKey: ['att'],
    queryFn: () => api.getAttentionDemo(['TCS', 'RSI', 'is', 'bullish']),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">GAAPE Six-Module AI Lab (25CS2207E)</h1>
        <p className="text-xs text-slate-400">Interactive demonstrations &amp; syllabus mapping</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {MODULES.map((m) => (
          <div key={m.mod} className="bg-[#172033] border border-slate-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#38BDF8]">{m.mod}</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-[#22C55E] font-semibold">{m.status}</span>
            </div>
            <div className="text-sm font-semibold">{m.title}</div>
            <div className="text-xs text-slate-400">{m.desc}</div>
          </div>
        ))}
      </div>

      <div className="bg-[#172033] border border-slate-800 rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-semibold">Module I: Multilingual Tokenization &amp; Cost Lab</h2>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full px-3 py-1.5 text-xs bg-[#0B1120] border border-slate-700 rounded-lg"
        />
        {tok && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {Object.entries((tok as { languages: Record<string, Record<string, unknown>> }).languages).map(([lang, info]) => (
              <div key={lang} className="bg-[#0B1120] p-3 rounded-lg space-y-1">
                <div className="font-bold uppercase text-[#38BDF8]">{lang}</div>
                <div className="text-slate-300 truncate">{String(info.text)}</div>
                <div>Estimated BPE Tokens: <span className="font-mono font-bold">{String(info.estimated_bpe_tokens)}</span></div>
                <div>Est. Cost / 1k calls: <span className="font-mono">${String(info.estimated_cost_usd_per_1k_calls)}</span></div>
              </div>
            ))}
          </div>
        )}
      </div>

      {att && (
        <div className="bg-[#172033] border border-slate-800 rounded-xl p-4 space-y-3">
          <h2 className="text-sm font-semibold">Module II: Scaled Dot-Product Attention Weights</h2>
          <div className="text-xs font-mono text-slate-400">{att.formula}</div>
          <div className="overflow-x-auto">
            <table className="text-xs font-mono">
              <thead>
                <tr>
                  <th className="p-2"></th>
                  {att.tokens.map((t) => (
                    <th key={t} className="p-2 text-[#38BDF8]">{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {att.attention_weights.map((row, i) => (
                  <tr key={i}>
                    <td className="p-2 font-bold text-[#38BDF8]">{att.tokens[i]}</td>
                    {row.map((w, j) => (
                      <td key={j} className="p-2 text-center bg-[#0B1120] border border-slate-800">
                        {w}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
