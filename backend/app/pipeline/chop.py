"""LEVEL 2 · CHOP: cut each document's text into chunks of N tokens, each overlapping the previous by M tokens.

Deterministic: the same text, size and overlap always give the same chunks (architecture rule 7).
"""

import hashlib

import tiktoken

_encoding = tiktoken.get_encoding("cl100k_base")


def count_tokens(text: str) -> int:
    return len(_encoding.encode(text))


def chop_document(doc_number: int, segments: list[dict], chunk_size: int, overlap: int) -> list[dict]:
    """Return chunks for one document.

    1. Turn each segment into tokens and join them, remembering where each segment starts.
    2. Slide a window of `chunk_size` tokens, stepping by `chunk_size - overlap`.
    3. Each chunk's location is the segment(s) its first and last token come from.
    """
    if chunk_size <= 0 or not 0 <= overlap < chunk_size:
        raise ValueError("chunk size must be positive and overlap smaller than chunk size")

    tokens: list[int] = []
    starts: list[tuple[int, str]] = []  # (first token index, location)
    for seg in segments:
        starts.append((len(tokens), seg["location"]))
        tokens.extend(_encoding.encode(seg["text"] + "\n\n"))

    def location_at(token_index: int) -> str:
        found = starts[0][1]
        for start, location in starts:
            if start <= token_index:
                found = location
            else:
                break
        return found

    step = chunk_size - overlap
    chunks = []
    start = 0
    while start < len(tokens):
        end = min(start + chunk_size, len(tokens))
        text = _encoding.decode(tokens[start:end]).strip()
        first, last = location_at(start), location_at(end - 1)
        seq = len(chunks) + 1
        if text:
            chunks.append(
                {
                    "seq": seq,
                    "label": f"D{doc_number}-C{seq:03d}",
                    "text": text,
                    "tokens": end - start,
                    "token_start": start,
                    "token_end": end,
                    "location": first if first == last else f"{first} → {last}",
                    "content_hash": hashlib.sha256(text.encode()).hexdigest(),
                }
            )
        if end == len(tokens):
            break
        start += step
    return chunks
