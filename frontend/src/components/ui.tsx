// The design's small components: score bars, the 4-step relevance bar, player badges, toasts, empty states.

import type { ReactNode } from "react";
import { LEVELS, useStore, type LevelId } from "../store";

export const PLAYERS = {
  bm25: { cls: "p-bm25", tag: "P1", name: "BM25", icon: "🔤", scale: "raw BM25 score (no upper limit)" },
  vector: { cls: "p-vector", tag: "P2", name: "VECTOR", icon: "🧭", scale: "cosine similarity, 0 to 1" },
  hybrid: { cls: "p-hybrid", tag: "P3", name: "HYBRID", icon: "🔀", scale: "RRF score: Σ 1/(60 + rank)" },
} as const;
export type PlayerKey = keyof typeof PLAYERS;

export function ScoreBar({ value, max, digits = 3 }: { value: number; max: number; digits?: number }) {
  const pct = max > 0 ? Math.max(2, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="scorebar">
      <div className="track" aria-hidden="true"><div className="fill" style={{ width: `${pct}%` }} /></div>
      <span className="num">{value.toFixed(digits)}</span>
    </div>
  );
}

export function LevelBar({ level, name }: { level: number | null; name: string | null }) {
  if (level === null) return <span className="muted mono">no grade</span>;
  const on = Math.round(level);
  return (
    <div className="levelbar" role="img" aria-label={`Relevance level ${level.toFixed(2)} of 3: ${name}`}>
      {[0, 1, 2, 3].map((i) => <span key={i} className={i <= on ? "on" : ""} />)}
      <span className="lv">L{level.toFixed(level % 1 ? 1 : 0)} · {name}</span>
    </div>
  );
}

export function Badge({ cls, children }: { cls?: string; children: ReactNode }) {
  return <span className={`badge ${cls ?? ""}`}>{children}</span>;
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind === "ok" ? "p-hybrid" : t.kind === "error" ? "p-danger" : "p-referee"}`}>
          <span className="pixel">{t.kind === "ok" ? "★" : t.kind === "error" ? "✖" : "i"}</span>
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function Empty({ text, goTo }: { text: string; goTo?: LevelId }) {
  const { setLevel } = useStore();
  const target = LEVELS.find((l) => l.id === goTo);
  return (
    <div className="empty">
      <p style={{ margin: 0 }}>{text}</p>
      {target && (
        <button className="link-btn" onClick={() => setLevel(target.id)}>
          → go to LEVEL {target.n} · {target.tab}
        </button>
      )}
    </div>
  );
}

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}
