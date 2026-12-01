"""LEVEL 3 · EMBED: turn every chunk into a vector with text-embedding-3-small and store it.

Chunks whose text was embedded before are filled from the cache (by content hash) when chopped,
so only new text is sent and paid for.
"""

import numpy as np

from app.config import settings
from app.providers import openai_client
from app.store import db


def embed_missing() -> dict:
    """Embed every chunk that has no vector yet. Returns the numbers for the power meter."""
    todo = db.chunks_without_embedding()
    tokens = ms = attempts = 0
    if todo:
        vectors, stats = openai_client.embed_texts([c["text"] for c in todo])
        db.save_embeddings([(c["id"], c["content_hash"], v) for c, v in zip(todo, vectors)])
        tokens, ms, attempts = stats.input_tokens, stats.ms, stats.attempts
    counts = db.embedding_counts()
    return {
        "embedded_now": len(todo),
        "embedded": counts["embedded"],
        "total": counts["total"],
        "tokens_billed": tokens,
        "cost_usd": tokens * settings.embedding_price_per_m / 1_000_000,
        "ms": ms,
        "attempts": attempts,
        "model": settings.embedding_model,
    }


def status() -> dict:
    counts = db.embedding_counts()
    return {"embedded": counts["embedded"], "total": counts["total"], "chunk_tokens": counts["tokens"], "model": settings.embedding_model}


def map_2d() -> list[dict]:
    """Squash the 1536-number vectors to 2 numbers (PCA) so they can be drawn as dots."""
    rows = db.all_embeddings()
    if len(rows) < 2:
        return [{"id": r["id"], "doc_id": r["doc_id"], "label": r["label"], "preview": r["preview"], "x": 0.5, "y": 0.5} for r in rows]
    matrix = np.array([np.asarray(r["embedding"]) for r in rows], dtype=np.float32)
    centred = matrix - matrix.mean(axis=0)
    _, _, vt = np.linalg.svd(centred, full_matrices=False)
    points = centred @ vt[:2].T
    low, high = points.min(axis=0), points.max(axis=0)
    points = (points - low) / np.where(high - low == 0, 1, high - low)
    return [
        {"id": r["id"], "doc_id": r["doc_id"], "label": r["label"], "preview": r["preview"], "x": float(p[0]), "y": float(p[1])}
        for r, p in zip(rows, points)
    ]
