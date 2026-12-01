# Simple RAG: UI design ("RAG Arcade")

The look and feel of the Simple RAG teaching tool (see the brief, `simple-rag-brief.md`). This document is the
reference for every screen: the builder builds to it, and the screen check compares against it.

## 1. The idea

Learning RAG is a run through a game: each step of the pipeline is a **level**, the three retrievers are **three
players racing** for the best chunks, the reranker is the **referee** who reshuffles the leaderboard, and the answer is
the **high-score screen** that shows which chunks earned it. A retro arcade cabinet, 1980s neon on a deep night
background, with chunky type, glowing edges and scoreboards.

Why this fits the subject: RAG is about **ranking and scores**. An arcade is the one visual world where ranked lists,
scores and "who won" are the whole point, so the metaphor teaches instead of decorating. Fun on the surface; every
number on screen is real and explained.

The rule that keeps it usable: **the neon is the frame, never the content.** Text a learner must read (chunks, answers,
explanations) sits on calm panels with normal contrast. Glow is for headings, borders, scores and buttons.

## 2. Colour

Dark is the main theme (the arcade at night). A light theme ("arcade by daylight") is provided for people who need it;
the toggle sits in the top bar and follows the computer's setting by default.

| Token | Dark (default) | Light | Used for |
|---|---|---|---|
| `--bg` | `#0B0820` deep night violet | `#F7F3FF` | page background |
| `--panel` | `#16112E` | `#FFFFFF` | cards, reading panels |
| `--panel-2` | `#1F1842` | `#EEE7FF` | nested panels, table rows |
| `--text` | `#F2EEFF` | `#1B1433` | body text |
| `--muted` | `#A79FD0` | `#5B5280` | secondary text, captions |
| `--grid` | `#2A2257` | `#DCD2FA` | grid lines, dividers |
| `--neon-pink` | `#FF3EA5` | `#D6127A` | **BM25 player**, primary buttons |
| `--neon-cyan` | `#22E4FF` | `#0A8FA8` | **Vector player**, links |
| `--neon-lime` | `#B6FF3B` | `#4E8A00` | **Hybrid player**, success |
| `--neon-amber` | `#FFC23D` | `#B47800` | **Referee (Jev reranker)**, highlights |
| `--neon-violet` | `#9B6BFF` | `#6A3FD6` | the answer, focus rings |
| `--danger` | `#FF5A5F` | `#C62828` | errors |

- Each retriever keeps **its colour everywhere** (pink BM25, cyan vector, lime hybrid), so a learner can follow a
  chunk across screens by colour alone; colour is never the only signal (each also has a label and an icon).
- Glow: `box-shadow: 0 0 0 1px var(--c), 0 0 18px -4px var(--c)` on borders; text glow only on headings
  (`text-shadow: 0 0 12px var(--c)`), never on body text.
- Contrast: body text on panels at least 7:1 (dark) and 4.5:1 (light); neon on `--bg` is used only at 24px and up.

## 3. Type

| Role | Font (Google Fonts) | Size / weight |
|---|---|---|
| Level titles, logo | **Bungee** | 40px / 400, uppercase, letter-spacing 0.04em |
| Section headings | **Space Grotesk** | 22px / 700 |
| Body, explanations | **Inter** | 16px / 400, line-height 1.6, max 68 characters wide |
| Scores, ranks, tokens, chunk ids | **JetBrains Mono** | 14px / 500, tabular numbers |
| Small labels ("LEVEL 3", "P1") | **Press Start 2P** | 10px, uppercase |

Fallbacks: `system-ui` for Inter and Space Grotesk, `ui-monospace` for the mono, `Impact, sans-serif` for Bungee.

## 4. Layout

- **Top bar:** logo "RAG ARCADE" (Bungee, pink-to-cyan gradient), the six level tabs, a document counter
  ("📼 7 tapes loaded"), the theme toggle.
- **Level tabs** across the top, each a cartridge-shaped button: `1 LOAD` · `2 CHOP` · `3 EMBED` · `4 RACE` ·
  `5 REFEREE` · `6 HIGH SCORE`. Done levels show a small lime check; the current one glows. Levels can be visited in
  any order once their inputs exist; a locked level says what it is waiting for.
- **Every level screen** has the same three parts:
  1. a **header strip**: level number in Press Start 2P, the title in Bungee, one sentence on what this step does;
  2. the **play area**: the step itself;
  3. a **"HOW IT WORKS" drawer** on the right (collapsible, 360px; full width under the play area on a phone) with the
     plain-words explanation, a small diagram and the numbers from this run.
- Background: a faint perspective grid (`--grid`) receding to a horizon at the top of the page, static (see Motion).
- Width: content max 1280px; phone layout from 400px (tabs scroll sideways, the drawer stacks below).

## 5. The levels

### Level 1 · LOAD (upload documents)
- A large drop zone styled as a **cassette slot**: "INSERT TAPE: PDF · DOCX · MD · TXT". Dragging a file over it makes
  the slot glow cyan.
- Each loaded document is a **cassette card**: type badge (PDF red, DOCX blue, MD violet, TXT grey), name, size,
  characters extracted, pages. A file that could not be read shows a red label with the reason ("no text layer: this
  PDF is a scan").
- Counter "7 / 50 TAPES", the 20 MB limit shown before upload, not after.

### Level 2 · CHOP (chunking)
- Two sliders with mono read-outs: **chunk size** (tokens) and **overlap**. Changing them re-chops live (debounced) and
  shows the new chunk count.
- The document's text shown as a **strip of coloured blocks**, one per chunk, width by size; overlap drawn as a
  striped band between neighbours. Clicking a block opens the chunk: text, id (`D2-C014`), tokens, source page or
  heading.
- How-it-works: why chunks, why overlap, the trade-off of size.

### Level 3 · EMBED (embeddings)
- A **progress bar styled as a power meter** filling as chunks are embedded, with "142 / 142 chunks · 71,000 tokens ·
  $0.0014".
- A small **2-D scatter map** of the chunk embeddings (reduced to two dimensions), dots coloured by document; hovering
  a dot shows the chunk's first line. It shows that similar chunks sit near each other.
- How-it-works: what an embedding is, in one paragraph and one picture (words to numbers to a point in space).

### Level 4 · RACE (retrieval: three players)
- A **question box** styled as the arcade's name-entry field, with a blinking block cursor and a "PRESS START" button.
- Three **player lanes** side by side (stacked on a phone): **P1 BM25** (pink), **P2 VECTOR** (cyan), **P3 HYBRID**
  (lime). Each lane is a leaderboard of the top 10 chunks: rank, chunk id, first line, score with a small bar.
- The same chunk found by more than one player gets a **shared marker** (a small star in each lane it appears in);
  hovering it highlights that chunk in every lane. This is the moment a learner sees where keyword and meaning agree.
- Scores are shown as they really are (BM25 raw, cosine 0 to 1, RRF), with a note that the three scales differ.
- How-it-works: BM25 in words, cosine similarity in a picture, RRF in one line of arithmetic with this run's numbers.

### Level 5 · REFEREE (reranking with Jev)
- The hybrid list on the left, the **Jev reranked list** on the right, and **lines connecting each chunk's old and
  new position**, amber; a chunk that climbed shows a green ▲ with how many places, one that fell a red ▼.
- Each reranked chunk shows Jev's **graded relevance** as one of four labelled levels (see section 7): a 4-step bar,
  not a bare number.
- A "VAR" box (the referee's notes): how many candidates were sent, the time Jev took, the tokens billed.
- When Jev cannot be reached (no key, offline): the level says so plainly, shows the hybrid order unchanged, and the
  next level still works.
- How-it-works: why a reranker reads the question and the chunk together, and what "graded relevance" means.

### Level 6 · HIGH SCORE (the answer)
- The answer in a calm reading panel (Inter, normal contrast), with **numbered source tags** after each statement
  `[1]`; clicking a tag scrolls to that chunk below and flashes it violet.
- Below: the **winning chunks** (the top 5 sent to the model) as cards with their rank, source and Jev level.
- A **"REPLAY THE RUN" strip**: the whole path of this question in one line (question → 3 players → referee → answer)
  with each stage's top chunk, so the learner can walk back through it.
- How-it-works: what the model was actually sent (the prompt, shown in mono), and why the answer is grounded.

## 6. Components

- **Buttons:** primary = solid `--neon-pink` with dark text, 2px border, hard 4px offset shadow in `--neon-violet`
  (the arcade-button look); pressed = shadow gone, moved 4px down-right. Secondary = outlined in the player colour.
- **Cards and panels:** `--panel`, 12px radius, 1px glowing border in the relevant player colour.
- **Score bars:** 8px high, rounded, filled with the player colour, the number beside it in JetBrains Mono.
- **Badges:** pill, Press Start 2P 10px, player colour on `--panel-2`.
- **Toasts:** bottom-right, a single line, "LEVEL CLEARED" in lime for a finished step, red for an error with its
  reason.
- **Empty states:** every level says what to do first, in one sentence with an arrow to the level that unlocks it
  ("No tapes yet: load a document in LEVEL 1").

## 7. Motion and sound

- Purposeful only: the level-cleared toast (300ms), the rerank lines drawing from old to new position (600ms), the
  power meter filling, chunk blocks appearing left to right in Level 2.
- The background grid and glows are **static**.
- `prefers-reduced-motion: reduce` turns all movement into instant changes.
- No sound by default; an optional "arcade sounds" switch in the top bar (off), for a coin chime on "LEVEL CLEARED".

## 8. Accessibility

- Every player colour also has a label (P1 BM25) and an icon (🔤 keyword, 🧭 vector, 🔀 hybrid, 🧑‍⚖️ referee).
- Keyboard: the level tabs, sliders, lanes and source tags all reachable with Tab, with a visible 2px violet focus
  ring.
- Body text 16px minimum; nothing important in Press Start 2P (it is decoration and labels only).

## 9. The reranker: Jev (TypeSafe)

The reranker is **Jev**, TypeSafe's hosted model, so nothing heavy runs on the laptop (fits the 8 GB limit).

- **Call:** one `POST https://api.typesafe.ai/v1/systemone` per question, header
  `Authorization: Bearer <TYPESAFE_API_KEY>`, model `jev-latest`. The key comes from the environment
  (`TYPESAFE_API_KEY`), never from code or the screen.
- **Body (score mode):** `{"model": "jev-latest", "state": {"question": "...", "candidates": [{"id": "c0", "text":
  "..."}, ...]}, "questions": {"c0": {"type": "score", "instructions": "How well does the candidate passage with id
  `c0` in `candidates` answer the question in `question`? Judge only that candidate, on its own merits.",
  "criteria": [LEVEL 0, LEVEL 1, LEVEL 2, LEVEL 3]}, ...}}`: one score question per candidate.
- **The four graded levels** (shown by name in Level 5):
  0. Unrelated to the question.
  1. Same subject, but does not help answer the question.
  2. Contributes part of the answer: a supporting detail.
  3. Directly answers the question.
- **Answer:** `answers.c<i>.score` is the level position (0 to 3, may be fractional); divide by 3 for a 0-1 relevance;
  sort by it. `usage` holds the tokens billed (shown in the VAR box).
- **Candidates:** the hybrid top 20, each text capped at about 2,000 characters.
- **Failure:** time out after 60 s, retry up to 3 times with a short back-off, then fall back to the hybrid order and
  say so on screen (never silently).
