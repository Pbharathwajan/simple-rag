## The high score: a grounded answer

The model is sent **only** the question and the top 5 chunks, each with a number. It is told to answer from
those sources alone and to put the source number after every sentence, like `[2]`.

That is what "grounded" means: every statement can be checked against the chunk it came from. If the chunks
do not hold the answer, the model should say so instead of guessing.
