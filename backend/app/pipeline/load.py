"""LEVEL 1 · LOAD: turn a PDF, DOCX, MD or TXT file into text, remembering the page or heading of each part.

The result is a list of *segments*: {"text": ..., "location": "page 2" | "§ Heading" | "text"}.
Chunking (chop.py) uses the location to say where each chunk came from.
"""

import io
import re
from dataclasses import dataclass, field

from docx import Document as DocxDocument
from pypdf import PdfReader

KINDS = {".pdf": "PDF", ".docx": "DOCX", ".md": "MD", ".markdown": "MD", ".txt": "TXT"}


@dataclass
class Loaded:
    kind: str
    segments: list[dict] = field(default_factory=list)
    pages: int | None = None
    warnings: list[str] = field(default_factory=list)
    error: str | None = None

    @property
    def chars(self) -> int:
        return sum(len(s["text"]) for s in self.segments)


def kind_of(filename: str) -> str | None:
    match = re.search(r"\.[A-Za-z]+$", filename)
    return KINDS.get(match.group(0).lower()) if match else None


def load(filename: str, data: bytes, max_chars: int) -> Loaded:
    """Parse one file. Never raises for a bad file: the reason goes in `error` for the screen."""
    kind = kind_of(filename)
    if kind is None:
        return Loaded(kind="?", error="Unsupported type: only PDF, DOCX, MD and TXT can be loaded.")
    try:
        result = {"PDF": _pdf, "DOCX": _docx, "MD": _markdown, "TXT": _text}[kind](data)
    except Exception as exc:  # a corrupt file: say why instead of crashing
        return Loaded(kind=kind, error=f"Could not read this {kind} file ({type(exc).__name__}).")
    result.segments = [s for s in result.segments if s["text"].strip()]
    if not result.segments and result.error is None:
        result.error = (
            "No text layer: this PDF is a scan (images only)." if kind == "PDF" else "The file contains no text."
        )
    _cap(result, max_chars)
    return result


def _cap(result: Loaded, max_chars: int) -> None:
    total = 0
    kept = []
    for seg in result.segments:
        if total + len(seg["text"]) > max_chars:
            seg = {**seg, "text": seg["text"][: max_chars - total]}
            kept.append(seg)
            result.warnings.append(f"Text cut at {max_chars:,} characters.")
            break
        kept.append(seg)
        total += len(seg["text"])
    result.segments = kept


def _pdf(data: bytes) -> Loaded:
    reader = PdfReader(io.BytesIO(data))
    result = Loaded(kind="PDF", pages=len(reader.pages))
    scans = []
    for number, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        if text:
            result.segments.append({"text": text, "location": f"page {number}"})
        else:
            scans.append(number)
    if scans and result.segments:
        result.warnings.append(f"No text layer on page {', '.join(map(str, scans))}: this page is a scan.")
    return result


def _docx(data: bytes) -> Loaded:
    document = DocxDocument(io.BytesIO(data))
    result = Loaded(kind="DOCX")
    heading = "start"
    lines: list[str] = []

    def flush():
        if lines:
            result.segments.append({"text": "\n".join(lines), "location": f"§ {heading}"})
            lines.clear()

    for para in document.paragraphs:
        text = para.text.strip()
        if not text:
            continue
        if (para.style.name or "").lower().startswith(("heading", "title")):
            flush()
            heading = text
        lines.append(text)
    flush()
    return result


def _markdown(data: bytes) -> Loaded:
    result = Loaded(kind="MD")
    heading = "start"
    lines: list[str] = []
    for line in data.decode("utf-8", errors="replace").splitlines():
        match = re.match(r"^#{1,6}\s+(.*)", line)
        if match:
            if any(l.strip() for l in lines):
                result.segments.append({"text": "\n".join(lines).strip(), "location": f"§ {heading}"})
            lines = []
            heading = match.group(1).strip()
        lines.append(line)
    if any(l.strip() for l in lines):
        result.segments.append({"text": "\n".join(lines).strip(), "location": f"§ {heading}"})
    return result


def _text(data: bytes) -> Loaded:
    return Loaded(kind="TXT", segments=[{"text": data.decode("utf-8", errors="replace").strip(), "location": "text"}])
