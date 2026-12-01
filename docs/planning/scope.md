Written by: Product Owner (team v45) · Reviewed by: Product Owner

# Scope of Simple RAG (read by the Product Owner, run 2026-12-01-3)

Inputs used: requirements = input/simple-rag-brief.md and input/simple-rag-design.md, data model = none, architecture = none.

This is the first scope read for this project (run 2026-12-01 failed), so there is no earlier baseline. Scope comes from the two scope documents only; no reference documents were supplied and there are no standing notes.

## Changes since the last run

- SQ-001 (chat model): fixed. Answer "4.1" applied: IN-006 now names gpt-4.1 and new WAY-014 records it. The question is kept with its answer.
- SQ-002 (scatter map, REPLAY THE RUN): fixed. Answer "not required" applied: both removed from IN-020 and IN-024, listed as OUT-006 and OUT-007 (source: the person's decision), DN-003 marked no longer needed. The question is kept with its answer.
- CF-001 (top 10 or 20): fixed. Answer "go ahead with default" applied as the documents read: lanes show top 10 (IN-004), hybrid top 20 go to Jev (IN-030), Level 5 shows the 20 sent against the 20 reranked (IN-022), the top 5 for the answer are the top 5 of all 20 reranked (IN-006); recorded as WAY-015. The conflict is kept with its answer.
- Everything else is unchanged.

## Documents

- `input/simple-rag-brief.md` (scope, requirements): The client's brief: purpose, the seven things the app does, limits, done means, out of scope.
- `input/simple-rag-design.md` (scope, design-system): The 'RAG Arcade' UI design: colours, type, layout, the six levels, components, motion, accessibility, and the Jev reranker call. The brief says the UI follows it.

## Questions for the person

- **SQ-001** The brief says the chat model is 'an OpenAI chat model' without naming it; the design gives none either. Which model should be used, or should it be a setting? (source: input/simple-rag-brief.md)
  - **Answer: "4.1"** (the person). Applied: gpt-4.1 is the chat model (IN-006, WAY-014).
- **SQ-002** Design Level 3 adds a 2-D scatter map and Level 6 a REPLAY THE RUN strip, which the brief's seven steps do not list. They are kept in scope because the brief says the UI follows the design. Please confirm. (source: input/simple-rag-design.md)
  - **Answer: "not required"** (the person). Applied: both are out (OUT-006, OUT-007); removed from IN-020 and IN-024.

## Conflicts

- **CF-001** (simple-rag-brief.md vs simple-rag-design.md) Brief step 4 shows the top 10 of each retriever and step 5 reranks 'the hybrid list'. Design section 9 sends the hybrid top 20 to Jev, and Level 5 shows the hybrid list on the left. It is unclear whether the screen shows 10 or 20 hybrid rows, and whether the top 5 for the answer come from all 20 reranked. Brief: 'Each list shows the top 10 chunks with their scores'; design: 'the hybrid top 20, each text capped at about 2,000 characters'.
  - **Answer: "go ahead with default"** (the person). Applied as the documents read: each retriever lane shows the top 10; the hybrid top 20 go to Jev; Level 5 shows the 20 sent against the 20 reranked; the top 5 for the answer are the top 5 of all 20 reranked (WAY-015).

## In scope

- **IN-001** Upload documents: PDF, .docx, .md, .txt; show name, type, size, characters extracted; unreadable file says why. Source: input/simple-rag-brief.md. Quote: "1. **Upload documents.** PDF, Word (.docx), Markdown (.md) and plain text (.txt). Show each document's name, type, size and how many characters of text were extracted. A file that cannot be read says why."
- **IN-002** Split into chunks (default about 500 tokens, 50 overlap, both adjustable); show chunks, sizes and origin (document, page or heading). Source: input/simple-rag-brief.md. Quote: "Cut each document's text into chunks (default about 500 tokens with 50 tokens of overlap; both adjustable). Show the chunks, their sizes and where each came from (document, page or heading)."
- **IN-003** Embed every chunk with OpenAI text-embedding-3-small, store with the chunk; show chunks embedded and cost. Source: input/simple-rag-brief.md. Quote: "Make an embedding ... for every chunk with OpenAI `text-embedding-3-small`, and store it with the chunk. Show how many chunks were embedded and what it cost."
- **IN-004** Ask a question; retrieve three ways side by side: BM25, vector (cosine), hybrid (RRF); top 10 each with scores (CF-001: lanes show top 10). Source: input/simple-rag-brief.md. Quote: "Each list shows the top 10 chunks with their scores, so the learner sees where the methods agree and differ."
- **IN-005** Rerank the hybrid list with Jev (TypeSafe); show old rank, new rank, relevance level. Source: input/simple-rag-brief.md. Quote: "Re-score the hybrid list with **Jev**, TypeSafe's hosted reranker ... and show how the order changed: old rank, new rank, relevance level."
- **IN-006** Answer: question plus top 5 reranked chunks to the OpenAI chat model gpt-4.1 (SQ-001 answer "4.1"; top 5 of all 20 reranked, CF-001); answer with each statement linked to its source chunk. Source: input/simple-rag-brief.md. Quote: "Send the question and the top 5 reranked chunks to an OpenAI chat model and show the answer, with each statement linked to the chunk it came from."
- **IN-007** Explain: a short 'how it works' page per step (upload, chunk, embed, retrieve, rerank, answer), plain words, small diagram, linked from the step's screen. Source: input/simple-rag-brief.md. Quote: "A short "how it works" page for each step (upload, chunk, embed, retrieve, rerank, answer), in plain words with a small diagram, linked from that step's screen."
- **IN-008** Limits: up to 50 documents, 20 MB each. Source: input/simple-rag-brief.md. Quote: "**Small:** up to 50 documents, 20 MB each."
- **IN-009** Runs on an 8 GB laptop, no GPU. Source: input/simple-rag-brief.md. Quote: "**Laptop-sized:** runs on a computer with 8 GB of memory, no GPU."
- **IN-010** Python backend, simple web page, one local database for chunks and embeddings, runs in Docker. Source: input/simple-rag-brief.md. Quote: "**Simple stack:** a Python backend, a simple web page, one local database (SQLite or Postgres with pgvector) for chunks and embeddings. Runs in Docker."
- **IN-011** OpenAI and TypeSafe API keys from the environment only; without the TypeSafe key rerank says so and keeps the hybrid order. Source: input/simple-rag-brief.md. Quote: "Without the TypeSafe key the rerank step says so and keeps the hybrid order."
- **IN-012** UI follows the RAG Arcade design. Source: input/simple-rag-brief.md. Quote: "**Look:** the UI follows `simple-rag-design.md` ("RAG Arcade")."
- **IN-013** Done means: one screen shows chunks, each retriever's hits and scores, the reranked list with order change, and the answer with its chunks. Source: input/simple-rag-brief.md. Quote: "A learner uploads a PDF and a .docx, asks a question about them, and sees on one screen:"
- **IN-014** Design, theme: dark default, light theme, toggle in top bar following the computer's setting. Source: input/simple-rag-design.md. Quote: "A light theme ("arcade by daylight") is provided for people who need it; the toggle sits in the top bar and follows the computer's setting by default."
- **IN-015** Design, colour and type system: tokens, fixed colour per retriever (pink BM25, cyan vector, lime hybrid, amber referee, violet answer), fonts and sizes. Source: input/simple-rag-design.md. Quote: "Each retriever keeps **its colour everywhere** (pink BM25, cyan vector, lime hybrid)"
- **IN-016** Design, layout: top bar (logo, six level tabs, document counter, theme toggle); each level has header strip, play area, collapsible HOW IT WORKS drawer; phone layout from 400px. Source: input/simple-rag-design.md. Quote: "Every level screen** has the same three parts:"
- **IN-017** Design, level tabs 1 LOAD to 6 HIGH SCORE; done levels checked; levels open in any order once inputs exist; a locked level says what it waits for. Source: input/simple-rag-design.md. Quote: "Levels can be visited in any order once their inputs exist; a locked level says what it is waiting for."
- **IN-018** Design, Level 1 LOAD: cassette-slot drop zone, cassette cards with type badge, size, characters, pages; red reason label; counter 'n / 50 TAPES'; 20 MB limit shown before upload. Source: input/simple-rag-design.md. Quote: "Counter "7 / 50 TAPES", the 20 MB limit shown before upload, not after."
- **IN-019** Design, Level 2 CHOP: chunk size and overlap sliders re-chop live with new count; strip of chunk blocks with overlap band; click opens chunk (text, id, tokens, source). Source: input/simple-rag-design.md. Quote: "Changing them re-chops live (debounced) and shows the new chunk count."
- **IN-020** Design, Level 3 EMBED: power-meter progress with chunks, tokens and cost. The 2-D scatter map is not required (SQ-002 "not required"; OUT-006). Source: input/simple-rag-design.md. Quote: "A small **2-D scatter map** of the chunk embeddings (reduced to two dimensions), dots coloured by document"
- **IN-021** Design, Level 4 RACE: name-entry question box with PRESS START; three player lanes top 10 with rank, id, first line, score bar; shared-chunk star marker with hover highlight; note that score scales differ. Source: input/simple-rag-design.md. Quote: "The same chunk found by more than one player gets a **shared marker**"
- **IN-022** Design, Level 5 REFEREE: hybrid list left, Jev list right, lines joining old and new position, green up / red down arrows with places moved, four-level graded relevance bar, VAR box (candidates sent, time, tokens billed); shows the 20 sent against the 20 reranked (CF-001). Source: input/simple-rag-design.md. Quote: "A "VAR" box (the referee's notes): how many candidates were sent, the time Jev took, the tokens billed."
- **IN-023** Design, Level 5 failure state: when Jev cannot be reached, say so plainly, show hybrid order unchanged, next level still works. Source: input/simple-rag-design.md. Quote: "When Jev cannot be reached (no key, offline): the level says so plainly, shows the hybrid order unchanged, and the next level still works."
- **IN-024** Design, Level 6 HIGH SCORE: answer in a calm reading panel with numbered source tags that scroll to and flash the chunk; the top 5 winning chunks as cards (rank, source, Jev level). The REPLAY THE RUN strip is not required (SQ-002 "not required"; OUT-007). Source: input/simple-rag-design.md. Quote: "A **"REPLAY THE RUN" strip**: the whole path of this question in one line"
- **IN-025** Design, per-level HOW IT WORKS content including the prompt sent to the model shown in mono. Source: input/simple-rag-design.md. Quote: "what the model was actually sent (the prompt, shown in mono), and why the answer is grounded."
- **IN-026** Design, components: buttons, cards, score bars, badges, toasts ('LEVEL CLEARED'), empty states naming what to do first. Source: input/simple-rag-design.md. Quote: "**Empty states:** every level says what to do first, in one sentence with an arrow to the level that unlocks it"
- **IN-027** Design, motion: only level-cleared toast, rerank lines, power meter, chunk blocks; static grid and glows; optional 'arcade sounds' switch, off by default. Source: input/simple-rag-design.md. Quote: "an optional "arcade sounds" switch in the top bar (off), for a coin chime on "LEVEL CLEARED"."
- **IN-028** Design, accessibility: label plus icon for every player colour, keyboard reach with visible focus ring, body text 16px minimum, contrast ratios. Source: input/simple-rag-design.md. Quote: "Keyboard: the level tabs, sliders, lanes and source tags all reachable with Tab, with a visible 2px violet focus ring."
- **IN-029** Design, Jev call: one POST to https://api.typesafe.ai/v1/systemone per question, model jev-latest, one score question per candidate, four graded levels, score/3 for 0-1 relevance, usage shown. Source: input/simple-rag-design.md. Quote: "one `POST https://api.typesafe.ai/v1/systemone` per question"
- **IN-030** Design, Jev candidates: hybrid top 20, each text capped at about 2,000 characters; all 20 are reranked (CF-001 "go ahead with default"). Source: input/simple-rag-design.md. Quote: "the hybrid top 20, each text capped at about 2,000 characters."
- **IN-031** Design, Jev failure: time out after 60 s, retry up to 3 times with short back-off, then fall back to hybrid order and say so on screen, never silently. Source: input/simple-rag-design.md. Quote: "time out after 60 s, retry up to 3 times with a short back-off, then fall back to the hybrid order and say so on screen (never silently)."

## Out of scope (only what a document says is out)

- **OUT-001** User accounts. Source: input/simple-rag-brief.md. Quote: "User accounts, sharing, scanned PDFs (images without a text layer), other file types, other model providers."
- **OUT-002** Sharing. Source: input/simple-rag-brief.md. Quote: "User accounts, sharing, scanned PDFs (images without a text layer), other file types, other model providers."
- **OUT-003** Scanned PDFs (images without a text layer). Source: input/simple-rag-brief.md. Quote: "User accounts, sharing, scanned PDFs (images without a text layer), other file types, other model providers."
- **OUT-004** File types other than PDF, .docx, .md, .txt. Source: input/simple-rag-brief.md. Quote: "User accounts, sharing, scanned PDFs (images without a text layer), other file types, other model providers."
- **OUT-005** Other model providers (beyond OpenAI and TypeSafe Jev). Source: input/simple-rag-brief.md. Quote: "User accounts, sharing, scanned PDFs (images without a text layer), other file types, other model providers."

- **OUT-006** Scatter map of chunk embeddings (design Level 3). Source: the person's decision on SQ-002 (design text in input/simple-rag-design.md). Quote: Answer to SQ-002: "not required"
- **OUT-007** REPLAY THE RUN strip (design Level 6). Source: the person's decision on SQ-002 (design text in input/simple-rag-design.md). Quote: Answer to SQ-002: "not required"

## The client's way

- **WAY-001** Who uses it: One user, alone on their own computer: no sign-in, no sharing. Source: input/simple-rag-brief.md. Quote: "A developer learning RAG, alone on their own computer. One user, no sign-in, no sharing."
- **WAY-002** Teaching purpose: Every step shows what it did and why; the learner sees how an answer came about, not just the answer. Source: input/simple-rag-brief.md. Quote: "Every step in the app shows what it did and why, so a learner sees how an answer came about, not just the answer."
- **WAY-003** API keys: OpenAI and TypeSafe keys come from the environment, never from code or the screen. Source: input/simple-rag-brief.md. Quote: "come from the environment, never from the code or the screen."
- **WAY-004** TypeSafe key missing: Rerank says so and keeps the hybrid order. Source: input/simple-rag-brief.md. Quote: "Without the TypeSafe key the rerank step says so and keeps the hybrid order."
- **WAY-005** File cannot be read: The app says why (e.g. 'no text layer: this PDF is a scan'). Source: input/simple-rag-design.md. Quote: "A file that could not be read shows a red label with the reason"
- **WAY-006** Heavy local models: None: no PyTorch, no sentence-transformers, no large local models; the reranker is hosted. Source: input/simple-rag-brief.md. Quote: "No PyTorch, no sentence-transformers, no large local models."
- **WAY-007** Neon vs content: Text a learner must read sits on calm panels with normal contrast; glow only for headings, borders, scores, buttons. Source: input/simple-rag-design.md. Quote: "**the neon is the frame, never the content.**"
- **WAY-008** Colour never the only signal: Each player colour also has a label and an icon. Source: input/simple-rag-design.md. Quote: "colour is never the only signal (each also has a label and an icon)."
- **WAY-009** Scores shown as they are: BM25 raw, cosine 0 to 1, RRF, with a note that the scales differ. Source: input/simple-rag-design.md. Quote: "Scores are shown as they really are (BM25 raw, cosine 0 to 1, RRF), with a note that the three scales differ."
- **WAY-010** Jev failure: Never silent: fall back to hybrid order and say so on screen. Source: input/simple-rag-design.md. Quote: "say so on screen (never silently)."
- **WAY-011** Reranker output: Sort by graded relevance (score 0 to 3, divide by 3 for 0-1). Source: input/simple-rag-design.md. Quote: "divide by 3 for a 0-1 relevance;"
- **WAY-012** Reduced motion: prefers-reduced-motion turns all movement into instant changes. Source: input/simple-rag-design.md. Quote: "`prefers-reduced-motion: reduce` turns all movement into instant changes."
- **WAY-013** Sound: No sound by default. Source: input/simple-rag-design.md. Quote: "No sound by default"
- **WAY-014** Chat model for the answer: the OpenAI chat model gpt-4.1. Source: the person's decision on SQ-001. Quote: Answer to SQ-001: "4.1"
- **WAY-015** How many chunks at each step: each retriever lane shows its top 10; the hybrid top 20 go to Jev; the top 5 of all 20 reranked go to the answer. Source: the person's decision on CF-001, with input/simple-rag-brief.md and input/simple-rag-design.md. Quote: Answer to CF-001: "go ahead with default"

## Use cases

- **UC-001** Learner uploads a PDF and a .docx, asks a question about them, and sees chunks, each retriever's hits with scores (BM25, vector, hybrid), the reranked list with order change, and the answer with its chunks, on one screen (source: input/simple-rag-brief.md)

## Design notes (how to build, never scope)

- **DN-001** Database choice left open: SQLite or Postgres with pgvector (source: input/simple-rag-brief.md)
- **DN-002** Python backend; simple web page; runs in Docker (source: input/simple-rag-brief.md)
- **DN-003** Embeddings reduced to two dimensions for the scatter map (method not named) - no longer needed: the scatter map is not required (SQ-002) (source: input/simple-rag-design.md)
- **DN-004** Chunk size measured in tokens; debounced live re-chop (source: input/simple-rag-design.md)
- **DN-005** Jev request body shape (state, candidates, one 'score' question per candidate with four criteria) and response fields answers.c<i>.score and usage (source: input/simple-rag-design.md)
- **DN-006** Fonts from Google Fonts with system fallbacks (source: input/simple-rag-design.md)

## Not scope

- The design's rationale (section 1, the arcade idea) is background for the designer; the look itself is in scope through IN-012 and IN-014.
- The brief's definitions of RAG, embedding and reranker are explanation, not requirements.
