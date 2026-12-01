"""OpenAI: embeddings (text-embedding-3-small) and chat (gpt-4.1-mini). The only code that calls OpenAI."""

from app.config import settings
from app.providers import fakes
from app.providers._http import CallStats, ProviderError, log_call, post_json

EMBED_TIMEOUT_S = 30
CHAT_TIMEOUT_S = 60
EMBED_BATCH = 100


def _require_key() -> None:
    if not settings.has_openai:
        raise ProviderError(
            "missing_openai_key",
            "OPENAI_API_KEY is not set. Add it to the environment (.env) and restart the backend.",
        )


def embed_texts(texts: list[str]) -> tuple[list[list[float]], CallStats]:
    """Embed many texts in batches. Returns one vector per text and the summed stats."""
    _require_key()
    total = CallStats(service="openai.embeddings")
    vectors: list[list[float]] = []
    for start in range(0, len(texts), EMBED_BATCH):
        batch = texts[start : start + EMBED_BATCH]
        if settings.fake_providers:
            vectors.extend(fakes.embed(t) for t in batch)
            total.input_tokens += sum(len(t.split()) for t in batch)
            total.attempts += 1
            continue
        data, stats = post_json(
            "openai.embeddings",
            f"{settings.openai_base_url}/embeddings",
            settings.openai_api_key,
            {"model": settings.embedding_model, "input": batch},
            EMBED_TIMEOUT_S,
        )
        stats.input_tokens = data.get("usage", {}).get("prompt_tokens", 0)
        log_call(stats)
        vectors.extend(item["embedding"] for item in sorted(data["data"], key=lambda d: d["index"]))
        total.ms += stats.ms
        total.attempts += stats.attempts
        total.input_tokens += stats.input_tokens
    return vectors, total


def chat(system: str, user: str, fake_question: str = "", fake_sources: list[str] | None = None) -> tuple[str, CallStats]:
    """One chat completion. Returns the answer text and the stats."""
    _require_key()
    if settings.fake_providers:
        text = fakes.answer(fake_question, fake_sources or [])
        return text, CallStats(service="openai.chat(fake)", attempts=1, input_tokens=len((system + user).split()), output_tokens=len(text.split()))
    data, stats = post_json(
        "openai.chat",
        f"{settings.openai_base_url}/chat/completions",
        settings.openai_api_key,
        {
            "model": settings.chat_model,
            "temperature": 0,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        },
        CHAT_TIMEOUT_S,
    )
    usage = data.get("usage", {})
    stats.input_tokens = usage.get("prompt_tokens", 0)
    stats.output_tokens = usage.get("completion_tokens", 0)
    log_call(stats)
    return data["choices"][0]["message"]["content"], stats
