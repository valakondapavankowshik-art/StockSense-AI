from pydantic import BaseModel
from typing import List, Optional


class DocumentMeta(BaseModel):
    doc_id: str
    filename: str
    ticker: str
    page_count: int
    chunk_count: int
    uploaded_at: str


class DocumentQueryRequest(BaseModel):
    query: str
    doc_id: Optional[str] = None
    top_k: int = 4


class DocumentCitation(BaseModel):
    doc_id: str
    filename: str
    page: int
    score: float
    excerpt: str


class DocumentQueryResponse(BaseModel):
    query: str
    answer: str
    sufficient_evidence: bool
    retrieval_mode: str = "Keyword (TF-IDF + BM25 Fallback)"
    citations: List[DocumentCitation]
