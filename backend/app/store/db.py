"""Database access: documents, chunks and embeddings in PostgreSQL with pgvector.

The only module that talks to the database (architecture rule 3). Plain SQL a learner can read.
"""

import json
from contextlib import contextmanager

import numpy as np
import psycopg
from pgvector.psycopg import register_vector
from psycopg.rows import dict_row

from app.config import settings

SCHEMA = """
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS documents (
    id          SERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    kind        TEXT NOT NULL,
    size_bytes  INTEGER NOT NULL,
    chars       INTEGER NOT NULL DEFAULT 0,
    pages       INTEGER,
    error       TEXT,
    warnings    JSONB NOT NULL DEFAULT '[]',
    segments    JSONB NOT NULL DEFAULT '[]',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS chunks (
    id           SERIAL PRIMARY KEY,
    doc_id       INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    seq          INTEGER NOT NULL,
    label        TEXT NOT NULL,
    text         TEXT NOT NULL,
    tokens       INTEGER NOT NULL,
    token_start  INTEGER NOT NULL,
    token_end    INTEGER NOT NULL,
    location     TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    embedding    vector(1536)
);
CREATE TABLE IF NOT EXISTS embedding_cache (
    content_hash TEXT PRIMARY KEY,
    embedding    vector(1536) NOT NULL
);
CREATE TABLE IF NOT EXISTS app_settings (
    key   TEXT PRIMARY KEY,
    value JSONB NOT NULL
);
"""


@contextmanager
def connect():
    with psycopg.connect(settings.database_url, row_factory=dict_row, autocommit=True) as conn:
        register_vector(conn)
        yield conn


def init() -> None:
    with psycopg.connect(settings.database_url, autocommit=True) as conn:
        conn.execute(SCHEMA)


# ---------- settings ----------

def get_setting(key: str, default):
    with connect() as conn:
        row = conn.execute("SELECT value FROM app_settings WHERE key = %s", (key,)).fetchone()
    return row["value"] if row else default


def set_setting(key: str, value) -> None:
    with connect() as conn:
        conn.execute(
            "INSERT INTO app_settings (key, value) VALUES (%s, %s) "
            "ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
            (key, json.dumps(value)),
        )


# ---------- documents ----------

DOC_COLUMNS = "id, name, kind, size_bytes, chars, pages, error, warnings, created_at"


def count_documents() -> int:
    with connect() as conn:
        return conn.execute("SELECT count(*) AS n FROM documents").fetchone()["n"]


def add_document(name, kind, size_bytes, chars, pages, error, warnings, segments) -> dict:
    with connect() as conn:
        return conn.execute(
            f"INSERT INTO documents (name, kind, size_bytes, chars, pages, error, warnings, segments) "
            f"VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING {DOC_COLUMNS}",
            (name, kind, size_bytes, chars, pages, error, json.dumps(warnings), json.dumps(segments)),
        ).fetchone()


def list_documents() -> list[dict]:
    with connect() as conn:
        return conn.execute(
            f"SELECT {DOC_COLUMNS}, (SELECT count(*) FROM chunks c WHERE c.doc_id = d.id) AS chunk_count "
            "FROM documents d ORDER BY id"
        ).fetchall()


def readable_documents_with_segments() -> list[dict]:
    with connect() as conn:
        return conn.execute("SELECT id, name, segments FROM documents WHERE error IS NULL ORDER BY id").fetchall()


def delete_document(doc_id: int) -> bool:
    with connect() as conn:
        return conn.execute("DELETE FROM documents WHERE id = %s", (doc_id,)).rowcount > 0


# ---------- chunks ----------

CHUNK_COLUMNS = "c.id, c.doc_id, d.name AS doc_name, c.seq, c.label, c.text, c.tokens, c.token_start, c.token_end, c.location"


def replace_chunks(chunks: list[dict]) -> None:
    """Throw away all chunks and write the new ones, reusing cached embeddings by content hash."""
    with connect() as conn:
        with conn.transaction():
            conn.execute("DELETE FROM chunks")
            with conn.cursor() as cur:
                cur.executemany(
                    "INSERT INTO chunks (doc_id, seq, label, text, tokens, token_start, token_end, location, content_hash, embedding) "
                    "VALUES (%(doc_id)s, %(seq)s, %(label)s, %(text)s, %(tokens)s, %(token_start)s, %(token_end)s, "
                    "%(location)s, %(content_hash)s, "
                    "(SELECT embedding FROM embedding_cache WHERE content_hash = %(content_hash)s))",
                    chunks,
                )


def list_chunks() -> list[dict]:
    with connect() as conn:
        return conn.execute(
            f"SELECT {CHUNK_COLUMNS}, (c.embedding IS NOT NULL) AS embedded "
            "FROM chunks c JOIN documents d ON d.id = c.doc_id ORDER BY c.doc_id, c.seq"
        ).fetchall()


def get_chunks(ids: list[int]) -> list[dict]:
    with connect() as conn:
        rows = conn.execute(
            f"SELECT {CHUNK_COLUMNS} FROM chunks c JOIN documents d ON d.id = c.doc_id WHERE c.id = ANY(%s)", (ids,)
        ).fetchall()
    by_id = {r["id"]: r for r in rows}
    return [by_id[i] for i in ids if i in by_id]


def chunks_without_embedding() -> list[dict]:
    with connect() as conn:
        return conn.execute("SELECT id, text, content_hash FROM chunks WHERE embedding IS NULL ORDER BY id").fetchall()


def save_embeddings(rows: list[tuple[int, str, list[float]]]) -> None:
    """rows: (chunk id, content hash, vector). Also fills the cache so re-chopping does not pay twice."""
    with connect() as conn:
        with conn.transaction(), conn.cursor() as cur:
            for chunk_id, content_hash, vector in rows:
                vec = np.array(vector, dtype=np.float32)
                cur.execute("UPDATE chunks SET embedding = %s WHERE id = %s", (vec, chunk_id))
                cur.execute(
                    "INSERT INTO embedding_cache (content_hash, embedding) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                    (content_hash, vec),
                )


def embedding_counts() -> dict:
    with connect() as conn:
        return conn.execute(
            "SELECT count(*) AS total, count(embedding) AS embedded, coalesce(sum(tokens), 0) AS tokens FROM chunks"
        ).fetchone()


def all_embeddings() -> list[dict]:
    with connect() as conn:
        return conn.execute(
            "SELECT c.id, c.doc_id, c.label, left(c.text, 120) AS preview, c.embedding "
            "FROM chunks c WHERE c.embedding IS NOT NULL ORDER BY c.id"
        ).fetchall()


def vector_search(query: list[float], limit: int) -> list[dict]:
    """Nearest chunks by cosine distance (pgvector's <=> operator); score = 1 - distance."""
    vec = np.array(query, dtype=np.float32)
    with connect() as conn:
        return conn.execute(
            f"SELECT {CHUNK_COLUMNS}, 1 - (c.embedding <=> %s) AS score "
            "FROM chunks c JOIN documents d ON d.id = c.doc_id WHERE c.embedding IS NOT NULL "
            "ORDER BY c.embedding <=> %s LIMIT %s",
            (vec, vec, limit),
        ).fetchall()
