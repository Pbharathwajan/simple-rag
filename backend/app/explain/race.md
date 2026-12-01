## The race: three ways to retrieve

**P1 · BM25 (keywords).** Counts the question's words in each chunk. Rare words count more than common ones,
and a word repeated many times stops adding much. Great for exact names and codes; blind to synonyms.

**P2 · Vector (meaning).** Embeds the question and finds the chunks whose embeddings point the same way
(**cosine similarity**: 1 = same direction, 0 = unrelated). Finds paraphrases; can miss exact terms.

**P3 · Hybrid (RRF).** Reciprocal rank fusion ignores the raw scores (their scales differ) and uses only ranks:

`score = 1/(60 + rank in BM25) + 1/(60 + rank in vector)`

A chunk ranked well by *both* players rises to the top.
