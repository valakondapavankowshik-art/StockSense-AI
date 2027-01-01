from typing import Dict, List, Tuple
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

POSITIVE_WORDS = {"expands", "raises", "strong", "steady", "beat", "growth", "adoption", "partnership", "profit"}
NEGATIVE_WORDS = {"cautious", "volatility", "weighs", "decline", "loss", "risk", "drop", "miss", "weak"}


def _classify_sentiment(headline: str) -> Tuple[str, float]:
    words = set(headline.lower().replace(",", "").replace(".", "").split())
    pos = len(words & POSITIVE_WORDS)
    neg = len(words & NEGATIVE_WORDS)
    if pos > neg:
        return "positive", round(min(0.72 + 0.08 * pos, 0.96), 2)
    if neg > pos:
        return "negative", round(min(0.70 + 0.08 * neg, 0.95), 2)
    return "neutral", 0.68


def get_ticker_news(ticker: str) -> SentimentSummary:
    t = ticker.upper()
    raw_items = DEMO_NEWS.get(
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
    for item in raw_items:
        label, conf = _classify_sentiment(item["headline"])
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
                is_demo=True,
            )
        )

    total = max(len(articles), 1)
    return SentimentSummary(
        ticker=t,
        total_articles=len(articles),
        positive_count=pos_c,
        negative_count=neg_c,
        neutral_count=neu_c,
        positive_pct=round((pos_c / total) * 100, 1),
        negative_pct=round((neg_c / total) * 100, 1),
        neutral_pct=round((neu_c / total) * 100, 1),
        model_used="FinBERT-Compatible Lexical Fallback (Offline Demo Mode)",
        disclaimer="Sentiment analysis reflects headline tone only and is NOT a reliable forecast of future stock prices.",
        articles=articles,
    )
