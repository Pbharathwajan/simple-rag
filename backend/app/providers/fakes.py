"""Deterministic local stand-ins for OpenAI and Jev (used when RAG_FAKE_PROVIDERS=true and in tests).

They return fixed, explainable answers so tests run offline, free and the same every time.
"""

import hashlib
import math
import re

WORD = re.compile(r"[a-z0-9]+")
STOP = {"the", "a", "an", "of", "and", "or", "to", "in", "is", "are", "for", "on", "what", "how", "does", "do", "it", "with", "by", "that", "this", "which", "be", "as", "at"}


def _words(text: str) -> list[str]:
    return [w for w in WORD.findall(text.lower()) if w not in STOP]


def embed(text: str, dims: int = 1536) -> list[float]:
    """A bag-of-words hashed into `dims` buckets, then normalised: similar words give close vectors."""
    vector = [0.0] * dims
    for word in _words(text):
        digest = hashlib.sha256(word.encode()).digest()
        index = int.from_bytes(digest[:4], "big") % dims
        vector[index] += 1.0 if digest[4] % 2 else -1.0
    norm = math.sqrt(sum(v * v for v in vector)) or 1.0
    return [v / norm for v in vector]


def overlap_level(question: str, passage: str) -> float:
    """A 0-3 relevance level from the share of question words found in the passage."""
    asked = set(_words(question))
    if not asked:
        return 0.0
    share = len(asked & set(_words(passage))) / len(asked)
    return round(3 * share, 2)


def answer(question: str, sources: list[str]) -> str:
    """Quote the first sentence of the best two sources, each tagged with its number."""
    if not sources:
        return "None of the chunks answer this question."
    ranked = sorted(range(len(sources)), key=lambda i: -overlap_level(question, sources[i]))[:2]
    parts = []
    for i in ranked:
        sentence = re.split(r"(?<=[.!?])\s", sources[i].strip(), maxsplit=1)[0]
        parts.append(f"{sentence.strip()} [{i + 1}]")
    return "(Fake model) " + " ".join(parts)
