"""LEVEL 6 · HIGH SCORE: give the question and the top 5 chunks to the chat model, and get an answer
where every statement ends with the number of the chunk it came from, like [2].
"""

import re

from app.config import settings
from app.providers import openai_client
from app.store import db

SYSTEM = (
    "You answer questions using only the numbered sources you are given. "
    "After every sentence, add the number of the source it came from in square brackets, like [1] or [2][3]. "
    "If the sources do not contain the answer, say so plainly and do not guess. Keep the answer short."
)


def build_prompt(question: str, chunks: list[dict]) -> str:
    sources = "\n\n".join(
        f"[{n}] ({c['label']}, {c['doc_name']}, {c['location']})\n{c['text']}" for n, c in enumerate(chunks, start=1)
    )
    return f"Sources:\n\n{sources}\n\nQuestion: {question}"


def cited_numbers(answer: str, source_count: int) -> list[int]:
    """The source numbers the answer actually cites, in order of first use."""
    seen: list[int] = []
    for match in re.finditer(r"\[(\d+)\]", answer):
        n = int(match.group(1))
        if 1 <= n <= source_count and n not in seen:
            seen.append(n)
    return seen


def answer(question: str, chunk_ids: list[int]) -> dict:
    chunks = db.get_chunks(chunk_ids[: settings.answer_chunks])
    prompt = build_prompt(question, chunks)
    text, stats = openai_client.chat(SYSTEM, prompt, fake_question=question, fake_sources=[c["text"] for c in chunks])
    cost = (stats.input_tokens * settings.chat_input_price_per_m + stats.output_tokens * settings.chat_output_price_per_m) / 1_000_000
    return {
        "answer": text,
        "sources": [
            {"n": n, "id": c["id"], "label": c["label"], "doc_name": c["doc_name"], "location": c["location"], "text": c["text"]}
            for n, c in enumerate(chunks, start=1)
        ],
        "cited": cited_numbers(text, len(chunks)),
        "prompt": {"system": SYSTEM, "user": prompt},
        "model": "fake" if settings.fake_providers else settings.chat_model,
        "ms": stats.ms,
        "input_tokens": stats.input_tokens,
        "output_tokens": stats.output_tokens,
        "cost_usd": cost,
    }
