// The app's shared state: documents, chunks, embeddings and the current run (question → race → referee → answer).

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  api, type AnswerResult, type Chunk, type Chunking, type Doc, type EmbedResult, type RaceResult, type RefereeResult, type Status,
} from "./api";

export type LevelId = "load" | "chop" | "embed" | "race" | "referee" | "score";
// "guide" is the beginner's guide page; it is not a level, so it has no number and is never locked.
export type PageId = LevelId | "guide";

export const LEVELS: { id: LevelId; n: number; tab: string; title: string; explain: string }[] = [
  { id: "load", n: 1, tab: "LOAD", title: "Load", explain: "load" },
  { id: "chop", n: 2, tab: "CHOP", title: "Chop", explain: "chop" },
  { id: "embed", n: 3, tab: "EMBED", title: "Embed", explain: "embed" },
  { id: "race", n: 4, tab: "RACE", title: "Race", explain: "race" },
  { id: "referee", n: 5, tab: "REFEREE", title: "Referee", explain: "referee" },
  { id: "score", n: 6, tab: "HIGH SCORE", title: "High score", explain: "answer" },
];

export type Toast = { id: number; kind: "ok" | "error" | "info"; text: string };
export type Run = {
  question: string;
  race: RaceResult | null;
  referee: RefereeResult | null;
  answer: AnswerResult | null;
  answerError: string | null;
  busy: "race" | "referee" | "answer" | null;
};

function useStoreValue() {
  const [level, setLevelState] = useState<PageId>("guide");
  const [guideAnchor, setGuideAnchor] = useState<string | null>(null);
  const setLevel = useCallback((page: PageId) => { setLevelState(page); window.scrollTo({ top: 0 }); }, []);
  const openGuide = useCallback((anchor: string | null = null) => { setGuideAnchor(anchor); setLevelState("guide"); }, []);
  const [status, setStatus] = useState<Status | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [chunking, setChunking] = useState<Chunking>({ chunk_size: 500, overlap: 50 });
  const [lastEmbed, setLastEmbed] = useState<EmbedResult | null>(null);
  const [run, setRun] = useState<Run>({ question: "", race: null, referee: null, answer: null, answerError: null, busy: null });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sound, setSound] = useState(false);
  const toastId = useRef(0);

  const toast = useCallback((kind: Toast["kind"], text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-3), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 7000 : 3500);
    if (kind === "ok" && sound) chime();
  }, [sound]);

  const refresh = useCallback(async () => {
    const [s, d, c] = await Promise.all([api.status(), api.documents(), api.chunks()]);
    setStatus(s);
    setDocs(d);
    setChunks(c.chunks);
    setChunking(c.chunking);
  }, []);

  useEffect(() => {
    refresh().catch((e: Error) => toast("error", e.message));
  }, [refresh, toast]);

  const askQuestion = useCallback(async (question: string) => {
    setRun({ question, race: null, referee: null, answer: null, answerError: null, busy: "race" });
    try {
      const race = await api.race(question);
      setRun((r) => ({ ...r, race, busy: "referee" }));
      toast("ok", "LEVEL 4 CLEARED · the race is run");
      const ids = race.hybrid_candidates.map((h) => h.id);
      const referee = await api.referee(question, ids);
      setRun((r) => ({ ...r, referee, busy: "answer" }));
      if (referee.ok) toast("ok", "LEVEL 5 CLEARED · the referee has ruled");
      else toast("error", referee.message ?? "The referee could not play; the hybrid order is kept.");
      const top = referee.ranked.slice().sort((a, b) => a.new_rank - b.new_rank).slice(0, 5).map((r) => r.id);
      try {
        const answer = await api.answer(question, top);
        setRun((r) => ({ ...r, answer, busy: null }));
        toast("ok", "LEVEL 6 CLEARED · HIGH SCORE!");
      } catch (e) {
        setRun((r) => ({ ...r, answerError: (e as Error).message, busy: null }));
        toast("error", (e as Error).message);
      }
    } catch (e) {
      setRun((r) => ({ ...r, busy: null }));
      toast("error", (e as Error).message);
    }
  }, [toast]);

  const okDocs = docs.filter((d) => !d.error);
  const embeddedCount = status?.embedding.embedded ?? 0;
  const cleared: Record<LevelId, boolean> = {
    load: okDocs.length > 0,
    chop: chunks.length > 0,
    embed: chunks.length > 0 && embeddedCount === chunks.length,
    race: !!run.race,
    referee: !!run.referee,
    score: !!run.answer,
  };
  const waitingFor: Record<LevelId, string | null> = {
    load: null,
    chop: okDocs.length ? null : "a document from LEVEL 1",
    embed: chunks.length ? null : "chunks from LEVEL 2",
    race: chunks.length ? null : "chunks from LEVEL 2",
    referee: run.race ? null : "a race in LEVEL 4",
    score: run.referee ? null : "a question in LEVEL 4",
  };

  return {
    level, setLevel, guideAnchor, openGuide, status, setStatus, docs, setDocs, chunks, setChunks, chunking, setChunking,
    lastEmbed, setLastEmbed, run, askQuestion, toasts, toast, refresh, sound, setSound, cleared, waitingFor, okDocs,
  };
}

type Store = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

// A tiny coin chime for "LEVEL CLEARED" (only when arcade sounds are switched on).
function chime() {
  try {
    const ctx = new AudioContext();
    [988, 1319].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.05, ctx.currentTime + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.08);
      osc.stop(ctx.currentTime + i * 0.08 + 0.3);
    });
  } catch {
    /* no audio: fine */
  }
}

export const fmt = {
  bytes: (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`),
  int: (n: number) => n.toLocaleString("en-US"),
  usd: (n: number) => `$${n < 0.01 ? n.toFixed(5) : n.toFixed(4)}`,
  firstLine: (t: string) => t.split("\n").find((l) => l.trim())?.trim() ?? "",
};
