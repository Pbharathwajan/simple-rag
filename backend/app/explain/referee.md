## The referee: reranking

Retrievers are fast because they judge the question and each chunk **separately**. A **reranker** is slower
but sharper: it reads the question **and** the chunk **together**, the way a person would, and grades how well
the chunk answers it.

**Jev** gives each candidate a **graded relevance** on four levels:

0. Unrelated to the question.
1. Same subject, but does not help answer it.
2. A supporting detail: part of the answer.
3. Directly answers the question.

We send the hybrid top 20 and keep the reranked top 5 for the answer. If Jev cannot be reached, the hybrid
order is kept, and the screen says so.
