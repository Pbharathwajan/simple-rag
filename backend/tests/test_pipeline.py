"""Unit tests for the pipeline steps that need no database or outside service."""

import os
from pathlib import Path

os.environ.setdefault("RAG_FAKE_PROVIDERS", "true")

import pytest

from app.pipeline import answer, chop, load, race
from app.providers import jev_client
from app.providers._http import ProviderError
from tests import make_fixtures

FIX = Path(__file__).parent / "fixtures"


@pytest.fixture(scope="session", autouse=True)
def fixtures():
    make_fixtures.main()


# ---------- load ----------

def test_load_pdf_keeps_pages():
    result = load.load("guide.pdf", (FIX / "lighthouse-guide.pdf").read_bytes(), 2_000_000)
    assert result.error is None
    assert result.pages == 2
    assert [s["location"] for s in result.segments] == ["page 1", "page 2"]
    assert "219 steps" in result.segments[0]["text"]


def test_load_docx_groups_by_heading():
    result = load.load("h.docx", (FIX / "keepers-handbook.docx").read_bytes(), 2_000_000)
    assert result.error is None
    locations = [s["location"] for s in result.segments]
    assert "§ Storm procedure" in locations


def test_load_md_and_txt():
    md = load.load("history.md", (FIX / "history.md").read_bytes(), 2_000_000)
    assert "§ The wreck of the Marigold" in [s["location"] for s in md.segments]
    txt = load.load("faq.txt", (FIX / "faq.txt").read_bytes(), 2_000_000)
    assert txt.segments[0]["location"] == "text"


def test_load_rejects_unknown_type_and_empty_file():
    assert "Unsupported" in load.load("x.xlsx", b"abc", 100).error
    assert load.load("empty.txt", b"   ", 100).error == "The file contains no text."


def test_load_caps_characters():
    result = load.load("big.txt", b"a" * 500, 100)
    assert result.chars == 100
    assert result.warnings


# ---------- chop ----------

def test_chop_sizes_and_overlap():
    text = " ".join(f"word{i}" for i in range(1000))
    chunks = chop.chop_document(1, [{"text": text, "location": "text"}], chunk_size=100, overlap=20)
    assert all(c["tokens"] <= 100 for c in chunks)
    for a, b in zip(chunks, chunks[1:]):
        assert b["token_start"] == a["token_start"] + 80
        assert a["token_end"] - b["token_start"] == 20
    assert chunks[0]["label"] == "D1-C001"


def test_chop_is_deterministic_and_tracks_location():
    segs = [{"text": "alpha " * 300, "location": "page 1"}, {"text": "beta " * 300, "location": "page 2"}]
    a = chop.chop_document(3, segs, 200, 50)
    b = chop.chop_document(3, segs, 200, 50)
    assert a == b
    assert a[0]["location"] == "page 1"
    assert any("→" in c["location"] for c in a)
    assert a[-1]["location"] == "page 2"


def test_chop_rejects_bad_settings():
    with pytest.raises(ValueError):
        chop.chop_document(1, [{"text": "x", "location": "t"}], 100, 100)


# ---------- race ----------

def test_rrf_arithmetic():
    fused = race.rrf({"bm25": [1, 2, 3], "vector": [3, 1, 4]}, k=60)
    scores = {cid: s for cid, s, _ in fused}
    assert scores[1] == pytest.approx(1 / 61 + 1 / 62)
    assert scores[3] == pytest.approx(1 / 63 + 1 / 61)
    assert scores[4] == pytest.approx(1 / 63)
    assert [cid for cid, _, _ in fused][:2] == [1, 3]
    assert fused[0][2] == {"bm25": 1, "vector": 2}


def test_bm25_order_on_known_set():
    from rank_bm25 import BM25Okapi

    docs = ["the lighthouse tower has 219 steps", "tickets cost 12 euros", "the fog horn sounds in storms"]
    bm25 = BM25Okapi([race.tokenize(d) for d in docs])
    scores = bm25.get_scores(race.tokenize("How much do tickets cost?"))
    assert max(range(3), key=lambda i: scores[i]) == 1


# ---------- referee (Jev) ----------

def test_jev_request_body():
    body = jev_client.build_body("Q?", ["first", "x" * 5000])
    assert body["model"] == "jev-latest"
    assert body["state"]["question"] == "Q?"
    assert [c["id"] for c in body["state"]["candidates"]] == ["c0", "c1"]
    assert len(body["state"]["candidates"][1]["text"]) == 2000
    q = body["questions"]["c1"]
    assert q["type"] == "score"
    assert "`c1`" in q["instructions"]
    assert len(q["criteria"]) == 4


def test_jev_answer_reading():
    data = {"answers": {"c0": {"score": 2.5}, "c1": {"score": 0}}, "usage": {}}
    assert jev_client.read_scores(data, 2) == [2.5, 0.0]
    with pytest.raises(ProviderError):
        jev_client.read_scores({"answers": {}}, 1)


# ---------- answer ----------

def test_prompt_numbers_sources_and_cites():
    chunks = [
        {"label": "D1-C001", "doc_name": "a.pdf", "location": "page 1", "text": "Alpha."},
        {"label": "D2-C004", "doc_name": "b.docx", "location": "§ X", "text": "Beta."},
    ]
    prompt = answer.build_prompt("What?", chunks)
    assert "[1] (D1-C001, a.pdf, page 1)\nAlpha." in prompt
    assert "[2] (D2-C004" in prompt
    assert prompt.endswith("Question: What?")
    assert answer.cited_numbers("A [2]. B [1][2]. C [9].", 2) == [2, 1]
