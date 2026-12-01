"""LEVEL 4 · RACE: three ways to find the chunks that answer a question.

P1 BM25    ranks chunks by the words they share with the question (rank-bm25, in memory).
P2 VECTOR  ranks chunks by cosine similarity of embeddings (pgvector, in SQL).
P3 HYBRID  merges both lists with reciprocal rank fusion: score = sum of 1 / (k + rank), k = 60.
"""

import re

from rank_bm25 import BM25Okapi

from app.config import settings
from app.providers import openai_client
from app.store import db

POOL = 50  # how deep each list goes before fusion

WORD = re.compile(r"[a-z0-9]+")
STOP = {"the", "a", "an", "of", "and", "or", "to", "in", "is", "are", "was", "for", "on", "what", "how", "does", "do", "it", "with", "by", "that", "this", "which", "be", "as", "at", "from", "?"}


def tokenize(text: str) -> list[str]:
    """Lower-case words, minus very common ones. The same rule for chunks and questions."""
    return [w for w in WORD.findall(text.lower()) if w not in STOP]


class _Bm25Index:
    """The BM25 index, rebuilt in memory whenever the set of chunks changes."""

    def __init__(self):
        self.key: tuple = ()
        self.chunks: list[dict] = []
        self.bm25: BM25Okapi | None = None

    def get(self) -> tuple[list[dict], BM25Okapi | None]:
        chunks = db.list_chunks()
        key = tuple((c["id"], c["label"]) for c in chunks)
        if key != self.key:
            self.key, self.chunks = key, chunks
            self.bm25 = BM25Okapi([tokenize(c["text"]) for c in chunks]) if chunks else None
        return self.chunks, self.bm25


_index = _Bm25Index()


def bm25_search(question: str, limit: int) -> list[dict]:
    chunks, bm25 = _index.get()
    if bm25 is None:
        return []
    scores = bm25.get_scores(tokenize(question))
    order = sorted(range(len(chunks)), key=lambda i: (-scores[i], chunks[i]["id"]))
    return [{**chunks[i], "score": float(scores[i])} for i in order[:limit] if scores[i] > 0]


def rrf(rankings: dict[str, list[int]], k: int) -> list[tuple[int, float, dict[str, int]]]:
    """Reciprocal rank fusion. Returns (chunk id, fused score, {list name: rank}) best first.

    Ties are broken by chunk id so the result is deterministic.
    """
    scores: dict[int, float] = {}
    ranks: dict[int, dict[str, int]] = {}
    for name, ids in rankings.items():
        for rank, chunk_id in enumerate(ids, start=1):
            scores[chunk_id] = scores.get(chunk_id, 0.0) + 1.0 / (k + rank)
            ranks.setdefault(chunk_id, {})[name] = rank
    order = sorted(scores, key=lambda cid: (-scores[cid], cid))
    return [(cid, scores[cid], ranks[cid]) for cid in order]


def _public(chunk: dict, rank: int, score: float, **extra) -> dict:
    return {
        "id": chunk["id"], "label": chunk["label"], "doc_name": chunk["doc_name"], "location": chunk["location"],
        "text": chunk["text"], "tokens": chunk["tokens"], "rank": rank, "score": score, **extra,
    }


def race(question: str) -> dict:
    question = question.strip()
    bm25_hits = bm25_search(question, POOL)

    counts = db.embedding_counts()
    vector_hits: list[dict] = []
    query_tokens = 0
    vector_note = None
    if counts["embedded"] == 0:
        vector_note = "No embeddings yet: finish LEVEL 3 · EMBED so the vector player can run."
    else:
        (query_vector,), stats = openai_client.embed_texts([question])
        query_tokens = stats.input_tokens
        vector_hits = [dict(h) for h in db.vector_search(query_vector, POOL)]

    fused = rrf({"bm25": [h["id"] for h in bm25_hits], "vector": [h["id"] for h in vector_hits]}, settings.rrf_k)
    by_id = {h["id"]: h for h in bm25_hits + vector_hits}
    hybrid = [
        _public(by_id[cid], rank, score, ranks=ranks)
        for rank, (cid, score, ranks) in enumerate(fused[: settings.rerank_candidates], start=1)
    ]

    top = settings.top_shown
    return {
        "question": question,
        "bm25": [_public(h, r, h["score"]) for r, h in enumerate(bm25_hits[:top], start=1)],
        "vector": [_public(h, r, float(h["score"])) for r, h in enumerate(vector_hits[:top], start=1)],
        "hybrid": hybrid[:top],
        "hybrid_candidates": hybrid,  # the top 20 sent to the referee
        "rrf_k": settings.rrf_k,
        "query_tokens": query_tokens,
        "vector_note": vector_note,
    }
