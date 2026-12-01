"""The FastAPI app and its routes, nothing else. Each route hands over to one pipeline step."""

import logging
import time
from pathlib import Path

from fastapi import FastAPI, File, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException

from app.config import settings
from app.pipeline import answer as answer_step
from app.pipeline import chop, embed, load, race, referee
from app.providers._http import ProviderError
from app.store import db

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("rag.api")

app = FastAPI(title="Simple RAG", version="1.0.0")
EXPLAIN_DIR = Path(__file__).parent / "explain"
STEPS = ["load", "chop", "embed", "race", "referee", "answer"]


# ---------- one error shape: {"error": code, "message": plain words} (rule 5) ----------

class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str):
        self.status, self.code, self.message = status, code, message


def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": code, "message": message})


@app.exception_handler(ApiError)
async def _api_error(_: Request, exc: ApiError):
    return _error(exc.status, exc.code, exc.message)


@app.exception_handler(ProviderError)
async def _provider_error(_: Request, exc: ProviderError):
    status = 400 if exc.code.startswith("missing_") else 502
    return _error(status, exc.code, exc.message)


@app.exception_handler(HTTPException)
async def _http_error(_: Request, exc: HTTPException):
    return _error(exc.status_code, "http_error", str(exc.detail))


@app.exception_handler(RequestValidationError)
async def _validation_error(_: Request, exc: RequestValidationError):
    first = exc.errors()[0] if exc.errors() else {}
    where = ".".join(str(p) for p in first.get("loc", []) if p != "body")
    return _error(422, "invalid_request", f"{where}: {first.get('msg', 'invalid input')}")


@app.exception_handler(Exception)
async def _unexpected(_: Request, exc: Exception):
    log.exception("unexpected error")
    return _error(500, "internal_error", "Something went wrong on the server. The log has the details.")


@app.middleware("http")
async def _log_requests(request: Request, call_next):
    started = time.monotonic()
    response = await call_next(request)
    log.info("%s %s -> %d in %d ms", request.method, request.url.path, response.status_code, (time.monotonic() - started) * 1000)
    return response


@app.on_event("startup")
def _startup() -> None:
    db.init()
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)


# ---------- status ----------

@app.get("/api/status")
def status():
    return {
        "openai_key": bool(settings.openai_api_key),
        "typesafe_key": bool(settings.typesafe_api_key),
        "fake_providers": settings.fake_providers,
        "can_embed": settings.has_openai,
        "can_rerank": settings.has_typesafe,
        "embedding_model": settings.embedding_model,
        "chat_model": settings.chat_model,
        "jev_model": settings.jev_model,
        "limits": {"max_documents": settings.max_documents, "max_file_mb": settings.max_file_bytes // (1024 * 1024)},
        "chunking": _chunking(),
        "documents": db.count_documents(),
        "embedding": embed.status(),
    }


# ---------- LEVEL 1 · LOAD ----------

@app.get("/api/documents")
def list_documents():
    return db.list_documents()


@app.post("/api/documents")
async def upload(file: UploadFile = File(...)):
    if db.count_documents() >= settings.max_documents:
        raise ApiError(409, "too_many_documents", f"The limit is {settings.max_documents} documents. Remove one first.")
    data = await file.read(settings.max_file_bytes + 1)
    if len(data) > settings.max_file_bytes:
        raise ApiError(413, "file_too_large", f"{file.filename} is over the {settings.max_file_bytes // (1024 * 1024)} MB limit.")
    name = Path(file.filename or "unnamed").name
    loaded = load.load(name, data, settings.max_chars_per_document)
    doc = db.add_document(name, loaded.kind, len(data), loaded.chars, loaded.pages, loaded.error, loaded.warnings, loaded.segments)
    if loaded.error is None:
        (Path(settings.upload_dir) / f"{doc['id']}-{name}").write_bytes(data)
        _rechop()
    return doc


@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: int):
    if not db.delete_document(doc_id):
        raise ApiError(404, "not_found", "That document does not exist.")
    for path in Path(settings.upload_dir).glob(f"{doc_id}-*"):
        path.unlink(missing_ok=True)
    _rechop()
    return {"deleted": doc_id}


# ---------- LEVEL 2 · CHOP ----------

class ChopRequest(BaseModel):
    chunk_size: int = Field(ge=50, le=2000)
    overlap: int = Field(ge=0, le=500)


def _chunking() -> dict:
    return db.get_setting("chunking", {"chunk_size": settings.default_chunk_size, "overlap": settings.default_overlap})


def _rechop() -> None:
    params = _chunking()
    all_chunks = []
    for doc in db.readable_documents_with_segments():
        for c in chop.chop_document(doc["id"], doc["segments"], params["chunk_size"], params["overlap"]):
            all_chunks.append({**c, "doc_id": doc["id"]})
    db.replace_chunks(all_chunks)


@app.post("/api/chop")
def chop_all(req: ChopRequest):
    if req.overlap >= req.chunk_size:
        raise ApiError(422, "invalid_request", "Overlap must be smaller than the chunk size.")
    db.set_setting("chunking", {"chunk_size": req.chunk_size, "overlap": req.overlap})
    _rechop()
    return chunks()


@app.get("/api/chunks")
def chunks():
    return {"chunking": _chunking(), "chunks": db.list_chunks()}


# ---------- LEVEL 3 · EMBED ----------

@app.post("/api/embed")
def embed_chunks():
    return embed.embed_missing()


@app.get("/api/embed")
def embed_status():
    return embed.status()


@app.get("/api/embed/map")
def embed_map():
    return embed.map_2d()


# ---------- LEVEL 4 · RACE ----------

class QuestionRequest(BaseModel):
    question: str = Field(min_length=2, max_length=1000)


@app.post("/api/race")
def run_race(req: QuestionRequest):
    return race.race(req.question)


# ---------- LEVEL 5 · REFEREE ----------

class RerankRequest(BaseModel):
    question: str = Field(min_length=2, max_length=1000)
    chunk_ids: list[int]


@app.post("/api/referee")
def run_referee(req: RerankRequest):
    return referee.referee(req.question, req.chunk_ids)


# ---------- LEVEL 6 · HIGH SCORE ----------

@app.post("/api/answer")
def run_answer(req: RerankRequest):
    if not req.chunk_ids:
        raise ApiError(422, "no_chunks", "No chunks to answer from: run the race first.")
    return answer_step.answer(req.question, req.chunk_ids)


# ---------- HOW IT WORKS ----------

@app.get("/api/explain/{step}")
def explain(step: str):
    if step not in STEPS:
        raise ApiError(404, "not_found", f"No explanation for '{step}'.")
    return {"step": step, "markdown": (EXPLAIN_DIR / f"{step}.md").read_text()}
