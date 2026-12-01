"""TypeSafe Jev, the hosted reranker. The only code that calls TypeSafe. See design section 9."""

from app.config import settings
from app.providers import fakes
from app.providers._http import CallStats, ProviderError, log_call, post_json

JEV_TIMEOUT_S = 60
MAX_CANDIDATE_CHARS = 2000

LEVELS = [
    "LEVEL 0: Unrelated to the question.",
    "LEVEL 1: Same subject, but does not help answer the question.",
    "LEVEL 2: Contributes part of the answer: a supporting detail.",
    "LEVEL 3: Directly answers the question.",
]


def build_body(question: str, candidates: list[str]) -> dict:
    """The score-mode request: one score question per candidate, ids c0, c1, ..."""
    ids = [f"c{i}" for i in range(len(candidates))]
    return {
        "model": settings.jev_model,
        "state": {
            "question": question,
            "candidates": [{"id": cid, "text": text[:MAX_CANDIDATE_CHARS]} for cid, text in zip(ids, candidates)],
        },
        "questions": {
            cid: {
                "type": "score",
                "instructions": (
                    f"How well does the candidate passage with id `{cid}` in `candidates` answer the question "
                    "in `question`? Judge only that candidate, on its own merits."
                ),
                "criteria": LEVELS,
            }
            for cid in ids
        },
    }


def read_scores(data: dict, count: int) -> list[float]:
    """Read `answers.c<i>.score` (0 to 3, may be fractional) for each candidate, in order."""
    answers = data.get("answers", {})
    scores = []
    for i in range(count):
        entry = answers.get(f"c{i}") or {}
        score = entry.get("score")
        if score is None:
            raise ProviderError("jev_bad_answer", f"Jev's answer has no score for candidate c{i}.")
        scores.append(float(score))
    return scores


def rerank(question: str, candidates: list[str]) -> tuple[list[float], CallStats]:
    """Score every candidate. Returns one level (0-3) per candidate and the stats."""
    if not settings.has_typesafe:
        raise ProviderError(
            "missing_typesafe_key",
            "TYPESAFE_API_KEY is not set, so the referee cannot play. The hybrid order is kept.",
        )
    if settings.fake_providers:
        scores = [fakes.overlap_level(question, c) for c in candidates]
        return scores, CallStats(service="jev(fake)", attempts=1, input_tokens=sum(len(c.split()) for c in candidates))
    data, stats = post_json("jev", settings.jev_url, settings.typesafe_api_key, build_body(question, candidates), JEV_TIMEOUT_S)
    usage = data.get("usage") or {}
    stats.input_tokens = int(usage.get("input_tokens", usage.get("prompt_tokens", 0)) or 0)
    stats.output_tokens = int(usage.get("output_tokens", usage.get("completion_tokens", 0)) or 0)
    stats.extra = {"usage": usage}
    log_call(stats)
    return read_scores(data, len(candidates)), stats
