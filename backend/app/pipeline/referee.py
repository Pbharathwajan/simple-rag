"""LEVEL 5 · REFEREE: Jev reads the question and each candidate together and grades it on four levels.

If Jev cannot play (no key, offline), the hybrid order is kept and the screen says why (rule 6).
"""

from app.config import settings
from app.providers import jev_client
from app.providers._http import ProviderError
from app.store import db

LEVEL_NAMES = ["Unrelated", "Same subject", "Supporting detail", "Direct answer"]


def referee(question: str, chunk_ids: list[int]) -> dict:
    candidates = db.get_chunks(chunk_ids[: settings.rerank_candidates])
    base = {
        "sent": len(candidates),
        "model": settings.jev_model,
        "levels": LEVEL_NAMES,
    }
    if not candidates:
        return {**base, "ok": False, "message": "No candidates: run the race in LEVEL 4 first.", "ranked": []}

    try:
        scores, stats = jev_client.rerank(question, [c["text"] for c in candidates])
    except ProviderError as exc:
        ranked = [_entry(c, old, old, None) for old, c in enumerate(candidates, start=1)]
        return {**base, "ok": False, "error": exc.code, "message": exc.message, "ranked": ranked}

    order = sorted(range(len(candidates)), key=lambda i: (-scores[i], i))  # ties keep hybrid order
    ranked = [_entry(candidates[i], i + 1, new, scores[i]) for new, i in enumerate(order, start=1)]
    return {
        **base,
        "ok": True,
        "message": None,
        "ms": stats.ms,
        "attempts": stats.attempts,
        "input_tokens": stats.input_tokens,
        "output_tokens": stats.output_tokens,
        "fake": settings.fake_providers,
        "ranked": ranked,
    }


def _entry(chunk: dict, old_rank: int, new_rank: int, level: float | None) -> dict:
    return {
        "id": chunk["id"], "label": chunk["label"], "doc_name": chunk["doc_name"], "location": chunk["location"],
        "text": chunk["text"], "old_rank": old_rank, "new_rank": new_rank,
        "level": level,  # 0 to 3, may be fractional
        "relevance": None if level is None else round(level / 3, 3),
        "level_name": None if level is None else LEVEL_NAMES[min(3, max(0, round(level)))],
    }
