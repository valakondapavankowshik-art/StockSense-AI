import io
import math
import uuid
from collections import Counter
from datetime import datetime
from typing import Dict, List, Optional
from pypdf import PdfReader
from rank_bm25 import BM25Okapi
from app.schemas.rag import DocumentCitation, DocumentMeta, DocumentQueryResponse

# In-memory system-of-record fallback (when MongoDB/Chroma are not running)
_DOCUMENTS: Dict[str, DocumentMeta] = {}
_CHUNKS: List[Dict] = []


def _seed_demo_report() -> None:
    if _DOCUMENTS:
        return
    doc_id = "demo-tcs-ar-2026"
    _DOCUMENTS[doc_id] = DocumentMeta(
        doc_id=doc_id,
        filename="TCS_Annual_Report_Demo_Excerpt.pdf",
        ticker="TCS.NS",
        page_count=3,
        chunk_count=3,
        uploaded_at="2026-12-01T10:00:00+05:30",
    )
    _CHUNKS.extend(
        [
            {
                "doc_id": doc_id,
                "filename": "TCS_Annual_Report_Demo_Excerpt.pdf",
                "page": 1,
                "text": "Tata Consultancy Services (TCS) reported resilient revenue growth driven by cloud migration, enterprise AI modernization, and long-term banking partnerships.",
            },
            {
                "doc_id": doc_id,
                "filename": "TCS_Annual_Report_Demo_Excerpt.pdf",
                "page": 2,
                "text": "Key Risk Factors: Currency exchange rate volatility (USD/INR, EUR/INR), macroeconomic slowdowns in North America and Europe, and rapid generative AI skill transitions.",
            },
            {
                "doc_id": doc_id,
                "filename": "TCS_Annual_Report_Demo_Excerpt.pdf",
                "page": 3,
                "text": "Capital Allocation & Governance: TCS maintained a strong balance sheet with zero long-term debt and consistent dividend payout ratios.",
            },
        ]
    )


_seed_demo_report()


def list_documents() -> List[DocumentMeta]:
    return list(_DOCUMENTS.values())


def delete_document(doc_id: str) -> bool:
    if doc_id not in _DOCUMENTS:
        return False
    del _DOCUMENTS[doc_id]
    _CHUNKS[:] = [c for c in _CHUNKS if c["doc_id"] != doc_id]
    return True


def ingest_pdf(filename: str, content: bytes, ticker: str = "GENERAL") -> DocumentMeta:
    reader = PdfReader(io.BytesIO(content))
    doc_id = str(uuid.uuid4())[:8]
    new_chunks: List[Dict] = []
    chunk_size = 600
    overlap = 100

    for page_idx, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        if not text:
            continue
        start = 0
        while start < len(text):
            end = start + chunk_size
            chunk_text = text[start:end].strip()
            if chunk_text:
                new_chunks.append(
                    {
                        "doc_id": doc_id,
                        "filename": filename,
                        "page": page_idx,
                        "text": chunk_text,
                    }
                )
            start += chunk_size - overlap

    meta = DocumentMeta(
        doc_id=doc_id,
        filename=filename,
        ticker=ticker.upper(),
        page_count=len(reader.pages),
        chunk_count=len(new_chunks),
        uploaded_at=datetime.now().isoformat(timespec="seconds"),
    )
    _DOCUMENTS[doc_id] = meta
    _CHUNKS.extend(new_chunks)
    return meta


def query_documents(query: str, doc_id: Optional[str] = None, top_k: int = 4) -> DocumentQueryResponse:
    pool = [c for c in _CHUNKS if (doc_id is None or c["doc_id"] == doc_id)]
    if not pool:
        return DocumentQueryResponse(
            query=query,
            answer="Insufficient evidence: no matching annual report documents are indexed.",
            sufficient_evidence=False,
            citations=[],
        )

    texts = [c["text"] for c in pool]
    # Pure-Python TF-IDF cosine similarity + BM25 hybrid scoring
    docs_tokens = [t.lower().split() for t in texts]
    q_tokens = query.lower().split()
    n_docs = len(docs_tokens)
    df = Counter(tok for doc in docs_tokens for tok in set(doc))

    def _tfidf_vec(tokens: List[str]) -> Dict[str, float]:
        tf = Counter(tokens)
        return {t: (cnt / max(len(tokens), 1)) * math.log((n_docs + 1) / (df[t] + 1) + 1) for t, cnt in tf.items()}

    q_vec = _tfidf_vec(q_tokens)
    q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0
    tfidf_scores = []
    for doc in docs_tokens:
        d_vec = _tfidf_vec(doc)
        d_norm = math.sqrt(sum(v * v for v in d_vec.values())) or 1.0
        dot = sum(q_vec[t] * d_vec.get(t, 0.0) for t in q_vec)
        tfidf_scores.append(dot / (q_norm * d_norm))

    bm25 = BM25Okapi(docs_tokens)
    bm25_scores = bm25.get_scores(q_tokens)
    max_bm25 = max(bm25_scores) if max(bm25_scores) > 0 else 1.0
    norm_bm25 = [s / max_bm25 for s in bm25_scores]

    combined = [(0.6 * float(tfidf_scores[i]) + 0.4 * float(norm_bm25[i]), i) for i in range(len(pool))]
    combined.sort(key=lambda x: x[0], reverse=True)

    top_hits = [(score, pool[idx]) for score, idx in combined[:top_k] if score > 0.05]
    if not top_hits:
        return DocumentQueryResponse(
            query=query,
            answer="Insufficient evidence: the indexed annual report excerpts do not contain enough information to answer this question.",
            sufficient_evidence=False,
            citations=[],
        )

    citations = [
        DocumentCitation(
            doc_id=chunk["doc_id"],
            filename=chunk["filename"],
            page=chunk["page"],
            score=round(score, 3),
            excerpt=chunk["text"][:260] + ("..." if len(chunk["text"]) > 260 else ""),
        )
        for score, chunk in top_hits
    ]
    synthesized = " ".join(c["text"] for _, c in top_hits[:2])
    answer = f"Based on the indexed annual report excerpts: {synthesized}"
    return DocumentQueryResponse(
        query=query,
        answer=answer,
        sufficient_evidence=True,
        citations=citations,
    )
