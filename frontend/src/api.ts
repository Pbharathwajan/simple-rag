// Every call to the backend. Errors arrive as {"error", "message"}; we throw the message for the screen.

export type Doc = {
  id: number; name: string; kind: string; size_bytes: number; chars: number; pages: number | null;
  error: string | null; warnings: string[]; chunk_count?: number;
};
export type Chunk = {
  id: number; doc_id: number; doc_name: string; seq: number; label: string; text: string; tokens: number;
  token_start: number; token_end: number; location: string; embedded?: boolean;
};
export type Chunking = { chunk_size: number; overlap: number };
export type Status = {
  openai_key: boolean; typesafe_key: boolean; fake_providers: boolean; can_embed: boolean; can_rerank: boolean;
  embedding_model: string; chat_model: string; jev_model: string;
  limits: { max_documents: number; max_file_mb: number }; chunking: Chunking; documents: number;
  embedding: { embedded: number; total: number; chunk_tokens: number; model: string };
};
export type EmbedResult = {
  embedded_now: number; embedded: number; total: number; tokens_billed: number; cost_usd: number; ms: number; model: string;
};
export type MapPoint = { id: number; doc_id: number; label: string; preview: string; x: number; y: number };
export type Hit = {
  id: number; label: string; doc_name: string; location: string; text: string; tokens: number; rank: number; score: number;
  ranks?: { bm25?: number; vector?: number };
};
export type RaceResult = {
  question: string; bm25: Hit[]; vector: Hit[]; hybrid: Hit[]; hybrid_candidates: Hit[]; rrf_k: number;
  query_tokens: number; vector_note: string | null;
};
export type Ranked = {
  id: number; label: string; doc_name: string; location: string; text: string; old_rank: number; new_rank: number;
  level: number | null; relevance: number | null; level_name: string | null;
};
export type RefereeResult = {
  ok: boolean; message: string | null; error?: string; sent: number; model: string; levels: string[];
  ms?: number; attempts?: number; input_tokens?: number; output_tokens?: number; fake?: boolean; ranked: Ranked[];
};
export type Source = { n: number; id: number; label: string; doc_name: string; location: string; text: string };
export type AnswerResult = {
  answer: string; sources: Source[]; cited: number[]; prompt: { system: string; user: string }; model: string;
  ms: number; input_tokens: number; output_tokens: number; cost_usd: number;
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch {
    throw new Error("The backend cannot be reached. Is the app running?");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.message ?? `The server answered HTTP ${response.status}.`);
  return body as T;
}

const json = (body: unknown): RequestInit => ({
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

export const api = {
  status: () => call<Status>("/status"),
  documents: () => call<Doc[]>("/documents"),
  upload: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return call<Doc>("/documents", { method: "POST", body: form });
  },
  remove: (id: number) => call<{ deleted: number }>(`/documents/${id}`, { method: "DELETE" }),
  chunks: () => call<{ chunking: Chunking; chunks: Chunk[] }>("/chunks"),
  chop: (c: Chunking) => call<{ chunking: Chunking; chunks: Chunk[] }>("/chop", json(c)),
  embed: () => call<EmbedResult>("/embed", { method: "POST" }),
  map: () => call<MapPoint[]>("/embed/map"),
  race: (question: string) => call<RaceResult>("/race", json({ question })),
  referee: (question: string, chunk_ids: number[]) => call<RefereeResult>("/referee", json({ question, chunk_ids })),
  answer: (question: string, chunk_ids: number[]) => call<AnswerResult>("/answer", json({ question, chunk_ids })),
  explain: (step: string) => call<{ markdown: string }>(`/explain/${step}`),
};
