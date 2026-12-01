# 🕹️ RAG Arcade: learn RAG by playing it

A small app that teaches **retrieval-augmented generation (RAG)** step by step, on your own documents.
Each step of the pipeline is a level in a retro arcade:

**1 LOAD → 2 CHOP → 3 EMBED → 4 RACE → 5 REFEREE → 6 HIGH SCORE**

You upload documents, they get cut into chunks and turned into numbers, three search methods race to find
the chunks that answer your question, a reranker (Jev) reorders them, and an AI writes an answer that cites
each chunk it used. Every screen shows what happened and why.

> **New to all this?** Open the app and click **📖 START HERE**. It explains everything in plain words.

---

## Install (step by step)

You need two free programs, your API key(s), and about 10 minutes. Nothing else: no Python or Node.js on
your computer. Docker runs everything inside its own containers.

### 1. Install the tools

| Tool | What it is | Get it |
|---|---|---|
| **Docker Desktop** | Runs the app's three parts (website, backend, database) in sealed boxes | https://www.docker.com/products/docker-desktop/ |
| **Git** | Downloads this code | https://git-scm.com/downloads (on a Mac it's usually already installed) |

After installing Docker Desktop, **open it once** and wait until it says it's running (a whale icon in your menu
bar or taskbar). It must be running whenever you use the app.

Check both work by opening a terminal (Mac: *Terminal* app · Windows: *PowerShell*) and typing:

```bash
docker --version
git --version
```

Each should print a version number. If you get "command not found", restart the terminal or your computer.

### 2. Download the code

```bash
git clone https://github.com/Pbharathwajan/simple-rag.git
cd simple-rag
```

### 3. Add your API keys

The app uses two outside AI services, and you need a key for each:

- **OpenAI API key** (required for embeddings and answers): create one at https://platform.openai.com/api-keys.
  Your OpenAI account needs a little credit; a full run with small documents costs well under one cent.
- **TypeSafe API key** (optional, for the Jev reranker in Level 5). Without it, the app still works: Level 5
  says the referee couldn't play and keeps the hybrid order.

Copy the template and fill it in:

```bash
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

Open `.env` in any text editor and paste your keys after the `=` signs:

```
OPENAI_API_KEY=sk-...your key...
TYPESAFE_API_KEY=...your key...
```

`.env` is listed in `.gitignore`, so your keys are never uploaded to GitHub. Don't share this file.

> **No keys yet?** You can still try the app with built-in fake AI stand-ins. See *Demo mode* below.

### 4. Start the app

```bash
docker compose up -d --build
```

The first run downloads and builds everything. It takes 3 to 5 minutes; later starts take seconds.

### 5. Open it

Go to **http://127.0.0.1:4410** in your browser. 🎉

The app runs only on your own computer (127.0.0.1), and nobody else on your network can reach it.

---

## Your first 5 minutes

Sample documents about an invented lighthouse are in `backend/tests/fixtures/`.

1. **LEVEL 1 · LOAD:** drag in `lighthouse-guide.pdf` and `keepers-handbook.docx`.
2. **LEVEL 2 · CHOP:** set chunk size to 100 (these files are small). Click a block to read a chunk.
3. **LEVEL 3 · EMBED:** press **Embed**. Hover the dots on the map.
4. **LEVEL 4 · RACE:** ask *"How much does a climb ticket cost?"* and press **PRESS START**.
5. **LEVEL 5 · REFEREE:** see how the reranker reordered the chunks.
6. **LEVEL 6 · HIGH SCORE:** read the answer and click the `[1]` source tags.

---

## Everyday commands

Run these in a terminal inside the `simple-rag` folder.

| To… | Run |
|---|---|
| Start the app | `docker compose up -d` |
| Stop the app (your documents are kept) | `docker compose down` |
| Stop **and wipe** all documents and embeddings | `docker compose down -v` |
| See what the backend is doing (logs) | `docker compose logs -f backend` (press Ctrl+C to leave) |
| Get the latest code and rebuild | `git pull` then `docker compose up -d --build` |
| Use new keys after editing `.env` | `docker compose up -d --force-recreate backend` |

### Demo mode (no API keys needed)

```bash
RAG_FAKE_PROVIDERS=true docker compose up -d --force-recreate backend
```

OpenAI and Jev are replaced by simple local stand-ins, and a banner on screen says so. Use
`docker compose up -d --force-recreate backend` to switch back.

On Windows PowerShell, set the variable first: `$env:RAG_FAKE_PROVIDERS="true"; docker compose up -d --force-recreate backend`.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot connect to the Docker daemon` / `docker: command not found` | Docker Desktop isn't running. Open it and wait until it's ready. |
| `port is already allocated` | Another program uses port 4410, 8410 or 5442. Pick other ports, e.g. `RAG_FRONTEND_PORT=4420 RAG_BACKEND_PORT=8420 RAG_DB_PORT=5452 docker compose up -d`, then open http://127.0.0.1:4420 |
| The page says **OPENAI_API_KEY is not set** | Check `.env` is in the `simple-rag` folder and the line has no spaces or quotes, then run `docker compose up -d --force-recreate backend`. |
| **refused the API key (HTTP 401)** | The key is wrong or was revoked. Make a new one and update `.env`. |
| **HTTP 429** from OpenAI | Your OpenAI account is out of credit or over its rate limit. |
| The page doesn't load | Wait 20 seconds after starting, then refresh. Check `docker compose ps`: all three services should be *running*. |
| A PDF shows **no text layer** | It's a scanned PDF (only pictures of pages). This app can't read those. |

---

## How it's built

| Part | Technology | Folder |
|---|---|---|
| Website | React 19 + Vite + TypeScript, served by nginx | `frontend/src/` (one folder per level in `levels/`) |
| Backend | Python 3.12 + FastAPI | `backend/app/` (one file per level in `pipeline/`) |
| Database | PostgreSQL 17 + pgvector | runs in Docker; schema in `backend/app/store/db.py` |
| Keyword search | rank-bm25 | `backend/app/pipeline/race.py` |
| Embeddings / answers | OpenAI `text-embedding-3-small` / `gpt-4.1-mini` | `backend/app/providers/openai_client.py` |
| Reranker | TypeSafe Jev (`jev-latest`) | `backend/app/providers/jev_client.py` |

```
backend/app/
  main.py              the web routes (/api/...), nothing else
  config.py            every setting, read from the environment
  pipeline/            load.py · chop.py · embed.py · race.py · referee.py · answer.py
  providers/           the only code that calls outside services (OpenAI, Jev)
  store/db.py          the only code that talks to the database
  explain/             the "HOW IT WORKS" texts shown in the app
frontend/src/
  levels/              Guide, Load, Chop, Embed, Race, Referee, HighScore
  components/          shared pieces: top bar, drawer, score bars, diagrams
  theme/               colours and fonts (tokens.css) and styles
input/                 the brief, design and architecture documents the app was built from
```

Memory use is about 200 MB in total; no GPU and no local AI models are needed.

### Run the tests

```bash
docker compose run --rm --no-deps -v "$PWD/frontend/src:/frontend/src:ro" -e RAG_FAKE_PROVIDERS=true backend python -m pytest -q
```

These are unit tests (file loading, chunking, BM25, RRF, the Jev request, the prompt) and architecture tests
(for example: only `providers/` may call the internet, and only `config.py` may read keys).

### Run a second copy on other ports

```bash
docker compose --env-file stack/approved.env up -d     # http://127.0.0.1:4510
```

### Frontend development with live reload (optional, needs Node.js 20+)

```bash
docker compose up -d db backend
cd frontend && npm install && npm run dev                # http://localhost:5173
```
