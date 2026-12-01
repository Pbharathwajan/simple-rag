# Simple RAG: a teaching tool

## Purpose

A small app that teaches how retrieval-augmented generation (RAG) works, step by step, on the learner's own
documents. RAG means: find the parts of your documents that answer a question, then give only those parts to a
language model so its answer is grounded in them. Every step in the app shows what it did and why, so a learner sees
how an answer came about, not just the answer.

## Who uses it

A developer learning RAG, alone on their own computer. One user, no sign-in, no sharing.

## What it does

1. **Upload documents.** PDF, Word (.docx), Markdown (.md) and plain text (.txt). Show each document's name, type,
   size and how many characters of text were extracted. A file that cannot be read says why.
2. **Split into chunks.** Cut each document's text into chunks (default about 500 tokens with 50 tokens of overlap;
   both adjustable). Show the chunks, their sizes and where each came from (document, page or heading).
3. **Embed.** Make an embedding (a list of numbers that captures meaning) for every chunk with OpenAI
   `text-embedding-3-small`, and store it with the chunk. Show how many chunks were embedded and what it cost.
4. **Ask a question and retrieve, three ways side by side:**
   - **Keyword search (BM25):** ranks chunks by the words they share with the question.
   - **Vector search:** ranks chunks by how close their embedding is to the question's (cosine similarity).
   - **Hybrid:** merges the two lists by reciprocal rank fusion (RRF).
   Each list shows the top 10 chunks with their scores, so the learner sees where the methods agree and differ.
5. **Rerank.** Re-score the hybrid list with **Jev**, TypeSafe's hosted reranker (a model that reads the question and
   each chunk together and grades how well the chunk answers it, on four levels), and show how the order changed: old
   rank, new rank, relevance level. The exact call is in `simple-rag-design.md`, section 9.
6. **Answer.** Send the question and the top 5 reranked chunks to an OpenAI chat model and show the answer, with
   each statement linked to the chunk it came from.
7. **Explain.** A short "how it works" page for each step (upload, chunk, embed, retrieve, rerank, answer), in
   plain words with a small diagram, linked from that step's screen.

## Limits

- **Small:** up to 50 documents, 20 MB each.
- **Laptop-sized:** runs on a computer with 8 GB of memory, no GPU. The reranker is hosted (Jev), so nothing heavy
  runs locally. No PyTorch, no sentence-transformers, no large local models.
- **Simple stack:** a Python backend, a simple web page, one local database (SQLite or Postgres with pgvector) for
  chunks and embeddings. Runs in Docker.
- **Keys:** the OpenAI API key and the TypeSafe API key (for Jev) come from the environment, never from the code or
  the screen. Without the TypeSafe key the rerank step says so and keeps the hybrid order.
- **Look:** the UI follows `simple-rag-design.md` ("RAG Arcade").

## Done means

A learner uploads a PDF and a .docx, asks a question about them, and sees on one screen:

- the chunks that were made,
- each retriever's hits with their scores (BM25, vector, hybrid),
- the reranked list and how the order changed,
- the answer, with the chunks it used.

## Out of scope

User accounts, sharing, scanned PDFs (images without a text layer), other file types, other model providers.
