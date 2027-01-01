from typing import Dict, List, Tuple
import httpx
from app.core.config import settings
from app.schemas.news import NewsArticle, SentimentSummary

DEMO_NEWS: Dict[str, List[Dict]] = {
    "TCS.NS": [
        {
            "id": "tcs-1",
            "headline": "TCS expands cloud modernization partnership with European banking group",
            "source": "Demo Financial Wire",
            "url": "https://example.com/demo/tcs-cloud-deal",
            "published_at": "2026-12-28T09:30:00+05:30",
        },
        {
            "id": "tcs-2",
            "headline": "IT services sector faces cautious discretionary spending in North America",
            "source": "Demo Market Desk",
            "url": "https://example.com/demo/it-discretionary-spend",
            "published_at": "2026-12-26T14:15:00+05:30",
        },
        {
            "id": "tcs-3",
            "headline": "TCS reports steady operating margins and strong deal pipeline in Q3",
            "source": "Demo Equity Research",
            "url": "https://example.com/demo/tcs-margins",
            "published_at": "2026-12-24T11:00:00+05:30",
        },
    ],
    "INFY.NS": [
        {
            "id": "infy-1",
            "headline": "Infosys raises full-year revenue guidance on strong AI platform adoption",
            "source": "Demo Financial Wire",
            "url": "https://example.com/demo/infy-guidance",
            "published_at": "2026-12-29T10:00:00+05:30",
        },
        {
            "id": "infy-2",
            "headline": "Infosys announces new generative AI center of excellence in Bengaluru",
            "source": "Demo Tech Finance",
            "url": "https://example.com/demo/infy-genai-coe",
            "published_at": "2026-12-25T16:45:00+05:30",
        },
    ],
    "RELIANCE.NS": [
        {
            "id": "rel-1",
            "headline": "Reliance Jio subscriber additions beat street estimates for the quarter",
            "source": "Demo Market Desk",
            "url": "https://example.com/demo/rel-jio",
            "published_at": "2026-12-29T09:15:00+05:30",
        },
        {
            "id": "rel-2",
            "headline": "Refining margin volatility weighs on near-term energy segment outlook",
            "source": "Demo Commodity Watch",
            "url": "https://example.com/demo/rel-refining",
            "published_at": "2026-12-27T13:20:00+05:30",
        },
    ],
}

POSITIVE_WORDS = {"expands", "raises", "strong", "steady", "beat", "growth", "adoption", "partnership", "profit", "gain", "tops", "up"}
NEGATIVE_WORDS = {"cautious", "volatility", "weighs", "decline", "loss", "risk", "drop", "miss", "weak", "fall", "slump"}

_FINBERT_PIPE = None
_FINBERT_TRIED = False


def _get_finbert():
    global _FINBERT_PIPE, _FINBERT_TRIED
    if _FINBERT_TRIED:
        return _FINBERT_PIPE
    _FINBERT_TRIED = True
    try:
        from transformers import pipeline
        _FINBERT_PIPE = pipeline("sentiment-analysis", model="ProsusAI/finbert")
    except Exception:
        _FINBERT_PIPE = None
    return _FINBERT_PIPE


def _classify_sentiment(headline: str) -> Tuple[str, float, str]:
    pipe = _get_finbert()
    if pipe is not None:
        try:
            res = pipe(headline[:512])[0]
            return str(res["label"]).lower(), round(float(res["score"]), 3), "ProsusAI/finbert"
        except Exception:
            pass
    words = set(headline.lower().replace(",", "").replace(".", "").split())
    pos = len(words & POSITIVE_WORDS)
    neg = len(words & NEGATIVE_WORDS)
    if pos > neg:
        return "positive", round(min(0.72 + 0.08 * pos, 0.96), 2), "Lexical Fallback"
    if neg > pos:
        return "negative", round(min(0.70 + 0.08 * neg, 0.95), 2), "Lexical Fallback"
    return "neutral", 0.68, "Lexical Fallback"


TICKER_QUERIES: Dict[str, str] = {
    "TCS.NS": "Tata Consultancy Services OR TCS",
    "INFY.NS": "Infosys",
    "RELIANCE.NS": "Reliance Industries",
    "HDFCBANK.NS": "HDFC Bank",
    "ICICIBANK.NS": "ICICI Bank",
    "WIPRO.NS": "Wipro",
    "SBIN.NS": "State Bank of India",
    "BHARTIARTL.NS": "Bharti Airtel",
}


def _fetch_newsapi(ticker: str) -> List[Dict]:
    if not settings.news_api_key:
        return []
    query = TICKER_QUERIES.get(ticker, ticker.replace(".NS", ""))
    try:
        resp = httpx.get(
            "https://newsapi.org/v2/everything",
            params={"q": query, "language": "en", "sortBy": "publishedAt", "pageSize": 6, "apiKey": settings.news_api_key},
            timeout=8.0,
        )
        if resp.status_code != 200:
            return []
        articles = resp.json().get("articles", [])
        return [
            {
                "id": f"live-{i}",
                "headline": a.get("title") or "",
                "source": (a.get("source") or {}).get("name") or "NewsAPI",
                "url": a.get("url") or "",
                "published_at": a.get("publishedAt") or "",
                "is_demo": False,
            }
            for i, a in enumerate(articles)
            if a.get("title") and a.get("url")
        ]
    except Exception:
        return []


def get_ticker_news(ticker: str) -> SentimentSummary:
    t = ticker.upper()
    live_items = _fetch_newsapi(t)
    is_live = len(live_items) > 0
    raw_items = live_items if is_live else DEMO_NEWS.get(
        t,
        [
            {
                "id": f"{t.lower()}-1",
                "headline": f"{t} trades in line with broader Nifty 50 benchmark",
                "source": "Demo Market Desk",
                "url": "https://example.com/demo/benchmark",
                "published_at": "2026-12-28T15:30:00+05:30",
            }
        ],
    )

    articles: List[NewsArticle] = []
    pos_c = neg_c = neu_c = 0
    classifier_used = "Lexical Fallback"
    for item in raw_items:
        label, conf, clf = _classify_sentiment(item["headline"])
        classifier_used = clf
        if label == "positive":
            pos_c += 1
        elif label == "negative":
            neg_c += 1
        else:
            neu_c += 1
        articles.append(
            NewsArticle(
                id=item["id"],
                ticker=t,
                headline=item["headline"],
                source=item["source"],
                url=item["url"],
                published_at=item["published_at"],
                sentiment=label,
                confidence=conf,
                is_demo=item.get("is_demo", True),
            )
        )

    total = max(len(articles), 1)
    source_label = "NewsAPI Live" if is_live else "Offline Demo"
    return SentimentSummary(
        ticker=t,
        total_articles=len(articles),
        positive_count=pos_c,
        negative_count=neg_c,
        neutral_count=neu_c,
        positive_pct=round((pos_c / total) * 100, 1),
        negative_pct=round((neg_c / total) * 100, 1),
        neutral_pct=round((neu_c / total) * 100, 1),
        model_used=f"{source_label} + {classifier_used}",
        disclaimer="Sentiment analysis reflects headline tone only and is NOT a reliable forecast of future stock prices.",
        articles=articles,
    )
