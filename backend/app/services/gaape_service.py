import math
from typing import Dict, List
import numpy as np


def get_tokenization_demo(text: str = "StockSense AI analyzes TCS & Infosys.") -> Dict:
    samples = {
        "english": text,
        "hindi": "स्टॉकसेंस एआई टीसीएस और इंफोसिस का विश्लेषण करता है।",
        "telugu": "స్టాక్‌సెన్స్ ఏఐ టీసీఎస్ మరియు ఇన్ఫోసిస్‌ను విశ్లేషిస్తుంది.",
    }
    results = {}
    for lang, sample in samples.items():
        # Approximate BPE / WordPiece / SentencePiece token counts for educational comparison
        words = sample.split()
        bpe_tokens = [t for w in words for t in ([w[:4], w[4:]] if len(w) > 5 else [w])]
        if lang != "english":
            # Non-Latin scripts typically require 2.5x-4x more subword tokens in byte-level BPE
            bpe_tokens = [ch for w in words for ch in (list(w[:3]) + [w[3:]] if len(w) > 3 else list(w))]
        results[lang] = {
            "text": sample,
            "char_count": len(sample),
            "word_count": len(words),
            "estimated_bpe_tokens": len(bpe_tokens),
            "sample_tokens": bpe_tokens[:12],
            "token_ids": [abs(hash(t)) % 50000 for t in bpe_tokens[:12]],
            "estimated_cost_usd_per_1k_calls": round((len(bpe_tokens) * 1000 / 1_000_000) * 0.15, 5),
        }
    return {
        "tokenizer_families": ["BPE (GPT/Llama)", "WordPiece (BERT/FinBERT)", "SentencePiece (T5/Gemini)"],
        "languages": results,
    }


def compute_attention_demo(tokens: List[str]) -> Dict:
    if not tokens:
        tokens = ["TCS", "RSI", "is", "bullish"]
    tokens = tokens[:8]
    n = len(tokens)
    d_k = 4
    rng = np.random.default_rng(42 + n)
    q = rng.normal(size=(n, d_k))
    k = rng.normal(size=(n, d_k))
    scores = (q @ k.T) / math.sqrt(d_k)
    exp_scores = np.exp(scores - np.max(scores, axis=-1, keepdims=True))
    weights = exp_scores / np.sum(exp_scores, axis=-1, keepdims=True)
    return {
        "tokens": tokens,
        "d_k": d_k,
        "attention_weights": [[round(float(w), 3) for w in row] for row in weights],
        "formula": "Attention(Q, K, V) = softmax((Q K^T) / sqrt(d_k)) V",
    }
