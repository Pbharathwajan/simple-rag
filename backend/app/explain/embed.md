## Embedding: meaning as numbers

An **embedding** is a list of numbers (here 1,536 of them, from `text-embedding-3-small`) that captures what a
piece of text *means*. Texts about the same idea get lists that point in nearly the same direction, even when
they use different words ("car" and "automobile").

Words → numbers → a point in space. The map shows the points squashed to two dimensions: chunks that sit close
together talk about similar things.

Each embedding is stored next to its chunk in PostgreSQL (`pgvector`) and cached by the chunk's text, so
re-chopping never pays twice for the same text.
