Written by: BA (team v45) · Reviewed by: BA

## Changes since the last run

- SQ-002 answered "not required" (scope.md OUT-006, OUT-007): in journey "Embed the chunks" I removed the step "Look at the 2-D scatter map ... (kept in scope pending SQ-002)" and renumbered the last step; the journey now ends with the power meter and 'LEVEL CLEARED'.
- Same answer: in journey "Read the answer" I removed the step "Use REPLAY THE RUN ... (kept in scope pending SQ-002)" and renumbered; the journey ends with the 'how it works' prompt view.
- No "pending SQ-002" note remains in the md or the json. Everything else is unchanged.

Inputs used: requirements = input/simple-rag-brief.md and input/simple-rag-design.md, data model = none, architecture = none

# Users of Simple RAG: personas

The brief names one user: "A developer learning RAG, alone on their own computer. One user, no sign-in, no sharing." So there is one persona. OpenAI and TypeSafe (Jev) are services the app calls, not users; the people who build the app are not users.

## UP-01 The learner (person)

**Who:** A developer who is learning how retrieval-augmented generation (RAG) works, alone on their own computer.

**Goal:** See how an answer came about, step by step, on my own documents, not just get the answer.

**Day:** Runs the app locally in Docker on an 8 GB laptop with no GPU. Loads a few of their own documents, plays through the six levels (LOAD, CHOP, EMBED, RACE, REFEREE, HIGH SCORE), changes chunk size and re-asks questions to compare. One user, no sign-in, no sharing. (How often and how long a session lasts is not in the documents.)

**Fears:**
- A file that fails to load with no reason given.
- A step that fails or is skipped silently (for example a reranker that cannot be reached and the order is quietly kept).
- An answer with no way to see which chunk it came from.
- Surprise cost from embeddings (so cost is shown).
- Text that is hard to read because of neon effects.

**Words:** document, chunk, overlap, embedding, BM25 (keyword search), vector search, hybrid (RRF), rerank, Jev, relevance level, level, tape (a loaded document), press start, top 5, source tag, how it works

**Can:**
- Upload PDF, .docx, .md and .txt files, up to 50 documents of 20 MB each.
- Adjust chunk size and overlap and see the chunks change.
- Ask a question and see BM25, vector and hybrid results side by side.
- See how Jev changed the hybrid order.
- Read the answer and open the chunk behind each statement.
- Open a short 'how it works' page for each step.
- Switch between dark and light theme; turn arcade sounds on (off by default).
- Visit levels in any order once their inputs exist.

**Cannot:**
- Create accounts, sign in or share anything (out of scope).
- Load scanned PDFs or other file types, or use other model providers (out of scope).
- See or enter the OpenAI or TypeSafe keys on screen (they come from the environment).
- Open a level whose inputs do not exist yet (it says what it waits for).

**Journeys (6):**

### Load documents
1. Open the app and see Level 1 LOAD; the 20 MB limit is shown before upload.
2. Drop a PDF and a .docx into the drop zone.
3. See a card per document with name, type badge, size, characters extracted and pages; the counter shows 'n / 50 TAPES'.
4. If a file cannot be read, see a red label with the reason (for example 'no text layer: this PDF is a scan').
5. Open the 'how it works' drawer for this step.
6. (missing in the documents) Remove a loaded document or start again with a clean set.

### Chop into chunks
1. Open Level 2 CHOP once a document is loaded.
2. Move the chunk size and overlap sliders; the chunks re-chop live and the new count shows.
3. Click a chunk to see its text, id, tokens and source (document, page or heading).
4. Open the 'how it works' drawer.

### Embed the chunks
1. Open Level 3 EMBED.
2. (missing in the documents) Start the embedding: the documents do not say whether the learner presses a button or it starts by itself.
3. Watch the power meter fill; see chunks embedded, tokens and cost.
4. See 'LEVEL CLEARED'.

### Ask and compare retrievers
1. Open Level 4 RACE; if no chunks are embedded, read what to do first.
2. Type a question and press start.
3. See the three lanes (BM25 pink, vector cyan, hybrid lime), top 10 each, with rank, id, first line and score bar.
4. Spot chunks found by more than one retriever by the shared marker; hover to highlight.
5. Read the note that the three score scales differ.

### See the rerank
1. Open Level 5 REFEREE.
2. (missing in the documents) Start the rerank: the documents do not say whether pressing start in Level 4 runs all the steps or the learner starts each one.
3. See the hybrid list on the left and the Jev list on the right, with lines, up/down arrows and places moved, and the four-level relevance bar.
4. Read the VAR box: candidates sent, time, tokens billed.
5. If Jev cannot be reached or there is no key, read a plain message, see the hybrid order unchanged, and go on to the next level.
6. (missing in the documents) Try the rerank again after a failure or after adding the key.

### Read the answer
1. Open Level 6 HIGH SCORE.
2. (missing in the documents) Start the answer: the documents do not say whether pressing start in Level 4 runs all the steps or the learner starts each one.
3. Read the answer in the reading panel with numbered source tags.
4. Click a source tag; the page scrolls to the chunk and it flashes.
5. See the top 5 winning chunks as cards (rank, source, Jev level).
6. Open 'how it works' to see the prompt that was sent to the model.

**Sources:**
- input/simple-rag-brief.md 'Who uses it', 'What it does' 1 to 7, 'Limits', 'Out of scope', 'Done means'
- input/simple-rag-design.md levels 1 to 6, accessibility, theme and motion sections, Jev call section 9
- docs/planning/scope.md WAY-001, WAY-002, WAY-005, WAY-010, IN-017, UC-001

**Assumed:**
- The words 'document' and 'level' are the learner's vocabulary; the design uses them on screen, but the brief's learner may say 'file'. (assumed)
- The fears are read from what the documents guard against (reason shown, never silent, cost shown); no document states the learner's fears in so many words. (assumed)

## Questions for the Product Owner

- Remove a document or start over: how does the learner do it? (journey Load documents)
- Embedding: does it start by itself after chopping, or does the learner start it? (journey Embed the chunks)
- After Jev fails or the key is added, can the learner rerank again without asking a new question? (journey See the rerank)
- Does pressing start on the question in Level 4 also run the rerank and the answer, or does the learner start each one separately? (journeys See the rerank, Read the answer)
