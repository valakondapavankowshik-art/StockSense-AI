import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileText, Trash2, Upload } from 'lucide-react'
import { api } from '../services/api'
import type { DocumentQueryResponse } from '../types/api'

export function RagPage() {
  const qc = useQueryClient()
  const [query, setQuery] = useState('What are the key risk factors for TCS?')
  const [ticker, setTicker] = useState('TCS.NS')
  const [result, setResult] = useState<DocumentQueryResponse | null>(null)

  const { data: docs } = useQuery({ queryKey: ['docs'], queryFn: api.listDocuments })

  const uploadMut = useMutation({
    mutationFn: (file: File) => api.uploadDocument(file, ticker),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['docs'] }),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.deleteDocument(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['docs'] }),
  })

  const runQuery = async () => {
    const res = await api.queryDocuments(query)
    setResult(res)
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold">Annual Report PDF RAG</h1>
        <p className="text-xs text-slate-400">Page-provenance chunking • Hybrid TF-IDF + BM25 retrieval • Grounded citations &amp; refusal</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#172033] border border-slate-800 rounded-xl p-4 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#38BDF8]" /> Upload Annual Report (PDF)
          </h2>
          <div className="flex items-center gap-2">
            <input
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
              placeholder="Ticker"
              className="w-28 px-2.5 py-1.5 text-xs bg-[#0B1120] border border-slate-700 rounded-lg"
            />
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) uploadMut.mutate(f)
              }}
              className="text-xs text-slate-300"
            />
          </div>
          {uploadMut.isPending && <div className="text-xs text-[#38BDF8]">Extracting &amp; indexing PDF...</div>}
        </div>

        <div className="bg-[#172033] border border-slate-800 rounded-xl p-4 space-y-2">
          <h2 className="text-sm font-semibold">Indexed Documents ({docs?.length ?? 0})</h2>
          <div className="space-y-2 max-h-36 overflow-y-auto">
            {docs?.map((d) => (
              <div key={d.doc_id} className="flex items-center justify-between text-xs bg-[#0B1120] p-2 rounded-lg">
                <div className="flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{d.filename}</span>
                  <span className="text-slate-400">({d.page_count}p, {d.chunk_count} chunks)</span>
                </div>
                <button onClick={() => deleteMut.mutate(d.doc_id)} className="text-slate-400 hover:text-[#EF4444]" aria-label="Delete document">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#172033] border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-lg"
            placeholder="Query indexed annual reports..."
          />
          <button onClick={runQuery} className="px-4 py-2 bg-[#38BDF8] text-slate-950 font-semibold text-xs rounded-lg">
            Query RAG
          </button>
        </div>

        {result && (
          <div className="space-y-3 pt-2">
            <div className="text-sm leading-relaxed">{result.answer}</div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span>
                Sufficient Evidence:{' '}
                <span className={result.sufficient_evidence ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                  {String(result.sufficient_evidence)}
                </span>
              </span>
              {result.retrieval_mode && (
                <span className="px-2 py-0.5 rounded bg-[#0B1120] border border-slate-700 text-[#38BDF8]">
                  Mode: {result.retrieval_mode}
                </span>
              )}
            </div>
            {result.citations.length > 0 && (
              <div className="space-y-2">
                {result.citations.map((c, i) => (
                  <div key={i} className="bg-[#0B1120] border border-slate-800 rounded-lg p-2.5 text-xs">
                    <div className="font-semibold text-[#38BDF8]">
                      {c.filename} — Page {c.page} (Score: {c.score})
                    </div>
                    <div className="text-slate-300 mt-1">{c.excerpt}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
