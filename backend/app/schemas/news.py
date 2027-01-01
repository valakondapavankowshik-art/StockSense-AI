from pydantic import BaseModel
from typing import List


class NewsArticle(BaseModel):
    id: str
    ticker: str
    headline: str
    source: str
    url: str
    published_at: str
    sentiment: str  # positive | negative | neutral
    confidence: float
    is_demo: bool = True


class SentimentSummary(BaseModel):
    ticker: str
    total_articles: int
    positive_count: int
    negative_count: int
    neutral_count: int
    positive_pct: float
    negative_pct: float
    neutral_pct: float
    model_used: str
    disclaimer: str
    articles: List[NewsArticle]
