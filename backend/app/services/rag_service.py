import io
import math
import uuid
from collections import Counter
from datetime import datetime
from typing import Dict, List, Optional
import httpx
from pypdf import PdfReader
from rank_bm25 import BM25Okapi
from app.core.config import settings
from app.schemas.rag import DocumentCitation, DocumentMeta, DocumentQueryResponse

# In-memory fallback + optional MongoDB persistence
_DOCUMENTS: Dict[str, DocumentMeta] = {}
_CHUNKS: List[Dict] = []


def _get_mongo_db():
    try:
        from pymongo import MongoClient
        client = MongoClient(settings.mongodb_uri, serverSelectionTimeoutMS=1000)
        client.admin.command("ping")
        return client[settings.mongodb_db]
    except Exception:
        return None


def embed_documents(texts: List[str]) -> Optional[List[List[float]]]:
    """Remote embedding provider (Gemini text-embedding-004) without PyTorch/Chroma."""
    if not settings.gemini_api_key or not texts:
        return None
    vectors: List[List[float]] = []
    try:
        url = "https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent"
        for t in texts:
            resp = httpx.post(
                url,
                params={"key": settings.gemini_api_key},
                json={"model": "models/text-embedding-004", "content": {"parts": [{"text": t[:2000]}]}},
                timeout=10.0,
            )
            if resp.status_code != 200:
                return None
            vec = resp.json().get("embedding", {}).get("values")
            if not vec:
                return None
            vectors.append([float(x) for x in vec])
        return vectors
    except Exception:
        return None


def embed_query(text: str) -> Optional[List[float]]:
    res = embed_documents([text])
    return res[0] if res else None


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
    try:
        reader = PdfReader(io.BytesIO(content))
    except Exception as exc:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail=f"Invalid or corrupted PDF: {exc}")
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

    if not new_chunks:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="No extractable text found in PDF (empty or scanned image PDF).")

    embeddings = embed_documents([c["text"] for c in new_chunks])
    if embeddings and len(embeddings) == len(new_chunks):
        for c, emb in zip(new_chunks, embeddings):
            c["embedding"] = emb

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
    db = _get_mongo_db()
    if db is not None:
        db["documents"].replace_one({"doc_id": doc_id}, meta.model_dump(), upsert=True)
        if new_chunks:
            db["chunks"].insert_many([dict(c) for c in new_chunks])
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

    combined = []
    q_emb = embed_query(query)
    has_semantic = q_emb is not None and any("embedding" in c for c in pool)
    retrieval_mode = "Hybrid (Semantic + TF-IDF/BM25)" if has_semantic else "Keyword (TF-IDF + BM25 Fallback)"

    for i in range(len(pool)):
        kw_score = 0.6 * float(tfidf_scores[i]) + 0.4 * float(norm_bm25[i])
        if has_semantic and "embedding" in pool[i]:
            d_emb = pool[i]["embedding"]
            dot_s = sum(a * b for a, b in zip(q_emb, d_emb))
            na = math.sqrt(sum(a * a for a in q_emb)) or 1.0
            nb = math.sqrt(sum(b * b for b in d_emb)) or 1.0
            sem_score = max(0.0, dot_s / (na * nb))
            combined.append((0.5 * sem_score + 0.5 * kw_score, i))
        else:
            combined.append((kw_score, i))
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
        retrieval_mode=retrieval_mode,
        citations=citations,
    )
