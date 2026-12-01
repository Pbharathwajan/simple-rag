"""Every setting, read from the environment once.

This is the only module that reads the environment (architecture rule 2).
API keys live here and are never logged, sent to the browser or written to files.
"""

import os
from dataclasses import dataclass


def _bool(name: str, default: bool = False) -> bool:
    return os.environ.get(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    # Outside services
    openai_api_key: str
    typesafe_api_key: str
    openai_base_url: str
    jev_url: str
    embedding_model: str
    chat_model: str
    jev_model: str
    # Fake providers: deterministic local stand-ins for OpenAI and Jev (tests, offline demos)
    fake_providers: bool
    # Database
    database_url: str
    # Files
    upload_dir: str
    # Limits (brief + architecture section 6)
    max_documents: int = 50
    max_file_bytes: int = 20 * 1024 * 1024
    max_chars_per_document: int = 2_000_000
    top_shown: int = 10
    rerank_candidates: int = 20
    answer_chunks: int = 5
    rrf_k: int = 60
    # Chunking defaults
    default_chunk_size: int = 500
    default_overlap: int = 50
    # Prices in USD per million tokens (shown on screen)
    embedding_price_per_m: float = 0.02
    chat_input_price_per_m: float = 0.40
    chat_output_price_per_m: float = 1.60

    @property
    def has_openai(self) -> bool:
        return self.fake_providers or bool(self.openai_api_key)

    @property
    def has_typesafe(self) -> bool:
        return self.fake_providers or bool(self.typesafe_api_key)


def _load() -> Settings:
    return Settings(
        openai_api_key=os.environ.get("OPENAI_API_KEY", ""),
        typesafe_api_key=os.environ.get("TYPESAFE_API_KEY", ""),
        openai_base_url=os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1"),
        jev_url=os.environ.get("JEV_URL", "https://api.typesafe.ai/v1/systemone"),
        embedding_model=os.environ.get("RAG_EMBEDDING_MODEL", "text-embedding-3-small"),
        chat_model=os.environ.get("RAG_CHAT_MODEL", "gpt-4.1-mini"),
        jev_model=os.environ.get("RAG_JEV_MODEL", "jev-latest"),
        fake_providers=_bool("RAG_FAKE_PROVIDERS"),
        database_url=os.environ.get(
            "DATABASE_URL", "postgresql://rag:rag@localhost:5442/rag"
        ),
        upload_dir=os.environ.get("RAG_UPLOAD_DIR", "/data/uploads"),
    )


settings = _load()
