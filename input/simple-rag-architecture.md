# Simple RAG: architecture constraints

The fixed technical decisions for the Simple RAG teaching tool. The brief (`simple-rag-brief.md`) says what it does;
the design (`simple-rag-design.md`) says how it looks; this document says what it is built with and the rules the code
must follow. Anything not decided here is the planner's choice, written down in the architecture it produces.

## 1. What shapes these decisions

- **It runs on a laptop with 8 GB of memory**, beside Elixa (which builds it) and, on some machines, other apps. The
  whole app, including its database, must stay under about **1.5 GB** while running and under 3 GB while building.
- **It teaches.** The code is read by learners, so plain, explicit code beats clever code: one obvious place for each
  step of the pipeline, named after the step.
- **It calls three outside services** (OpenAI embeddings, OpenAI chat, TypeSafe Jev). They are slow, can fail and cost
  money, so every call is bounded, retried and counted.

## 2. Stack (fixed)

| Part | Choice | Why |
|---|---|---|
| Backend | **Python 3.12, FastAPI**, uvicorn, one process | Python is the language of RAG tutorials; FastAPI gives typed, documented endpoints |
| Frontend | **React 19 + Vite + TypeScript**, served as static files by nginx | the design's animated levels need a real UI layer; static files cost no memory at run time |
| Database | **PostgreSQL 17 with pgvector** | one store for documents, chunks and embeddings; vector search in SQL, which a learner can read |
| Keyword search | **rank-bm25** (Python), index built in memory from the chunks at start and on change | BM25 exactly as the textbooks describe it; up to 50 documents fit in memory easily |
| Embeddings | OpenAI **text-embedding-3-small** (1536 dimensions) | cheap, good, one call per batch |
| Answers | OpenAI **gpt-4.1-mini** (model name a setting) | cheap and good enough for grounded answers |
| Reranker | **TypeSafe Jev** (`jev-latest`), hosted; the call is in the design, section 9 | no model runs locally |
| Token counting | **tiktoken** (`cl100k_base`) | chunk sizes in real tokens |
| Parsing | **pypdf** (PDF), **python-docx** (DOCX), plain read for MD and TXT | small, pure Python, no system packages |
| Tests | **pytest** (unit and API), **Playwright** (acceptance, through the browser) | |

**Not allowed:** PyTorch, sentence-transformers, transformers, any local model, LangChain or LlamaIndex (the tutorial
shows each step itself; a framework would hide exactly what it teaches), any GPU dependency.

## 3. Running it (Docker)

One `docker-compose.yml` with three services. Everything binds to **127.0.0.1** only (one user, own computer).

| Service | Test stack port | Approved version port | Memory limit |
|---|---|---|---|
| `frontend` (nginx, static files; passes `/api` to the backend) | **4410** | **4510** | 64 MB |
| `backend` (FastAPI) | **8410** | **8510** | 768 MB |
| `db` (pgvector/pgvector:pg17) | **5442** | **5542** | 512 MB |

- Ports are **settings with these defaults** (`RAG_FRONTEND_PORT`, `RAG_BACKEND_PORT`, `RAG_DB_PORT`), never fixed in
  files, so the approved version runs from the same compose file as its own project (`simple-rag-approved`, from
  `stack/approved.env`) with its own data volume. They avoid Elixa (8009, 3005) and other local apps (3000).
- Postgres is tuned for the limit: `shared_buffers=128MB`, `effective_cache_size=256MB`, `work_mem=8MB`,
  `maintenance_work_mem=64MB`.
- The browser always uses the frontend port; `/api` is passed through, so there is one address and no CORS.
- Uploaded files are stored in a Docker volume (`uploads`), never in the image.

## 4. The code's shape

```
backend/app/
  main.py              the FastAPI app and its routes, nothing else
  config.py            every setting, read from the environment once
  pipeline/            one module per level, named after it:
    load.py            parse PDF, DOCX, MD, TXT to text with page or heading
    chop.py            chunking with size and overlap
    embed.py           embeddings for chunks, cached by content hash
    race.py            BM25, vector and hybrid (reciprocal rank fusion, k = 60)
    referee.py         reranking with Jev
    answer.py          the prompt, the model call, the source tags
  providers/           the only code that calls the outside world:
    openai_client.py   embeddings and chat
    jev_client.py      TypeSafe Jev
  store/               database access (SQL, pgvector)
  explain/             the "how it works" texts, as Markdown files
frontend/src/
  levels/              one folder per level (Load, Chop, Embed, Race, Referee, HighScore)
  components/          the design's components (buttons, lanes, score bars, cassette cards)
  theme/               the design's colour and type tokens, nothing hard-coded elsewhere
```

## 5. Rules (each one an architecture test)

1. **Only `providers/` makes HTTP calls to outside services.** No other module imports an HTTP client or the OpenAI
   SDK. (Checked by an architecture test that scans imports.)
2. **Only `config.py` reads the environment.** API keys (`OPENAI_API_KEY`, `TYPESAFE_API_KEY`) come from there, are
   never logged, never sent to the browser, never written to files.
3. **Only `store/` talks to the database.**
4. **Every outside call has a time-out, a retry and a count.** Time-outs: embeddings 30 s, chat 60 s, Jev 60 s; up to
   3 attempts with a short growing pause; each call records tokens and time, shown on the screen (the design's power
   meter and VAR box).
5. **One error shape** for every API error: `{"error": "<code>", "message": "<plain words>"}`, and the screen shows
   the message. A failed outside call never shows a stack trace.
6. **Failures are said, not hidden.** No TypeSafe key or Jev down: the rerank step says so and keeps the hybrid order.
   No OpenAI key: the app starts, and the embed and answer steps say what is missing.
7. **The pipeline is deterministic where it can be:** chunking, BM25 and RRF give the same result for the same input
   (tests rely on it). Embeddings are cached by the chunk's content hash, so re-chopping does not pay twice for an
   unchanged chunk.
8. **Logging:** one line per request and per outside call (what, how long, tokens), to standard output; never the
   chunk text or the keys.
9. **The frontend uses the design's tokens only**: no colour or font written directly in a component.

## 6. Limits the code enforces

- 50 documents, 20 MB each, checked before upload is accepted.
- Text extracted per document capped at 2 million characters.
- A PDF page without a text layer is reported ("this page is a scan"), not guessed at.
- Retrieval: top 10 per player shown; the hybrid top 20 go to Jev; the reranked top 5 go to the answer.

## 7. Tests

- **Unit:** each pipeline module (load each file type from small fixtures in `tests/fixtures/`, chunk sizes and
  overlap, BM25 order on a known set, RRF arithmetic, the Jev request body and answer reading, the prompt with
  source tags).
- **Outside services faked in tests:** OpenAI and Jev are replaced by local fakes that return fixed answers, so tests
  run offline, free and the same every time. One optional smoke test calls the real services when the keys are set.
- **Architecture tests:** the rules in section 5.
- **Acceptance (Playwright):** the brief's "Done means": load a PDF and a DOCX, ask a question, see chunks, three
  lanes, the reranked list and an answer with sources; with the fakes, so the result is known in advance.
- **Fixtures:** a small PDF (2 pages), a DOCX, an MD and a TXT about one invented subject, with questions whose right
  chunks are known.
