## Chopping: why chunks?

A whole document is too big and too mixed to hand to a model for one question. We cut it into **chunks**,
small pieces of about the same size, so retrieval can pick only the pieces that matter.

- **Size** is measured in **tokens** (word pieces, counted with `tiktoken`). Small chunks are precise but can lose context; big chunks keep context but bring noise and cost more.
- **Overlap** repeats the last few tokens of a chunk at the start of the next one, so a sentence cut at a border still appears whole in one of them.

The window slides forward by `size − overlap` tokens each time. Same text, same settings → same chunks, every time.
