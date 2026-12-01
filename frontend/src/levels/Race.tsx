// LEVEL 4 · RACE: the name-entry question box and three player lanes (BM25, vector, hybrid).

import { useState } from "react";
import type { Hit } from "../api";
import { LevelShell } from "../components/LevelShell";
import { Empty, PLAYERS, ScoreBar, Spinner, type PlayerKey } from "../components/ui";
import { fmt, useStore } from "../store";

export function Race() {
  const { chunks, run, askQuestion, okDocs, status, setLevel } = useStore();
  const [q, setQ] = useState(run.question);
  const [hl, setHl] = useState<number | null>(null);
  const race = run.race;

  if (!chunks.length) {
    return (
      <LevelShell id="race" player="p-hybrid" subtitle="Three players race to find the chunks that answer your question.">
        <Empty text="No chunks yet: load a document in LEVEL 1." goTo={okDocs.length ? "chop" : "load"} />
      </LevelShell>
    );
  }

  const counts = new Map<number, number>();
  if (race) [race.bm25, race.vector, race.hybrid].forEach((lane) => lane.forEach((h) => counts.set(h.id, (counts.get(h.id) ?? 0) + 1)));
  const shared = [...counts.values()].filter((n) => n > 1).length;
  const top = race?.hybrid[0];

  const examples = chunks.length ? suggestions(chunks.map((c) => c.text).join(" ")) : [];

  return (
    <LevelShell
      id="race"
      player="p-hybrid"
      subtitle="Ask a question. Three players race to find the chunks that answer it: by keywords, by meaning, and both merged."
      numbers={race ? [
        ["Chunks searched", fmt.int(chunks.length)],
        ["Found by 2+ players", String(shared)],
        ["RRF k", String(race.rrf_k)],
        ...(top ? [[`Hybrid #1 (${top.label})`, rrfSum(top, race.rrf_k)] as [string, string]] : []),
        ["Question tokens", String(race.query_tokens)],
      ] : undefined}
    >
      <form
        className="panel p-vector"
        onSubmit={(e) => { e.preventDefault(); if (q.trim().length > 1 && !run.busy) askQuestion(q.trim()); }}
      >
        <label htmlFor="question" className="pixel" style={{ color: "var(--neon-cyan)" }}>ENTER YOUR QUESTION</label>
        <div className="name-entry" style={{ marginTop: 10 }}>
          <div className="name-field">
            <input id="question" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What does the document say about…" autoComplete="off" />
            {!q && <span className="cursor" aria-hidden="true" />}
          </div>
          <button className="btn" type="submit" disabled={!!run.busy || q.trim().length < 2}>
            {run.busy ? <><Spinner /> {run.busy === "race" ? "RACING" : run.busy === "referee" ? "REFEREE" : "ANSWERING"}…</> : "PRESS START"}
          </button>
        </div>
        {examples.length > 0 && !race && (
          <div className="examples">
            <span className="muted" style={{ fontSize: 14 }}>Try:</span>
            {examples.map((e) => <button type="button" key={e} className="chip" onClick={() => setQ(e)}>{e}</button>)}
          </div>
        )}
        <p className="muted" style={{ fontSize: 14, margin: "10px 0 0" }}>
          PRESS START runs the whole round: the race, then the referee (LEVEL 5), then the answer (LEVEL 6).
          {status && status.embedding.embedded < chunks.length && " Some chunks are not embedded yet, so the vector player only sees part of them."}
        </p>
      </form>

      {!race ? (
        <div className="empty">The lanes are empty: enter a question and press start.</div>
      ) : (
        <>
          {race.vector_note && <div className="notice p-vector">{race.vector_note}</div>}
          <div className="notice p-referee" style={{ fontSize: 14 }}>
            ★ marks a chunk found by more than one player; hover it to light it up in every lane.
            The three score scales differ, so compare <em>ranks</em> across lanes, not raw numbers.
          </div>
          <div className="lanes">
            {(["bm25", "vector", "hybrid"] as PlayerKey[]).map((key) => (
              <Lane key={key} player={key} hits={race[key]} counts={counts} hl={hl} setHl={setHl} />
            ))}
          </div>
          {run.referee && (
            <div className="row">
              <button className="btn secondary p-referee" onClick={() => setLevel("referee")}>Next: see the referee →</button>
              {run.answer && <button className="btn secondary p-answer" onClick={() => setLevel("score")}>Skip to HIGH SCORE →</button>}
            </div>
          )}
        </>
      )}
    </LevelShell>
  );
}

function Lane({ player, hits, counts, hl, setHl }: {
  player: PlayerKey; hits: Hit[]; counts: Map<number, number>; hl: number | null; setHl: (n: number | null) => void;
}) {
  const p = PLAYERS[player];
  const max = hits.length ? Math.max(...hits.map((h) => h.score)) : 1;
  const digits = player === "bm25" ? 2 : player === "vector" ? 3 : 4;
  return (
    <section className={`lane ${p.cls}`} aria-label={`${p.tag} ${p.name}`}>
      <div className="lane-head">
        <span className="lane-name">{p.icon} {p.name}</span>
        <span className="badge">{p.tag}</span>
      </div>
      <div className="lane-scale">{p.scale}</div>
      {hits.length === 0 ? (
        <p className="muted" style={{ fontSize: 14 }}>No hits.</p>
      ) : (
        <ol>
          {hits.map((h) => {
            const isShared = (counts.get(h.id) ?? 0) > 1;
            return (
              <li
                key={h.id}
                className={`hit ${hl === h.id ? "hl" : ""}`}
                tabIndex={0}
                onMouseEnter={() => setHl(h.id)}
                onMouseLeave={() => setHl(null)}
                onFocus={() => setHl(h.id)}
                onBlur={() => setHl(null)}
                title={h.text.slice(0, 400)}
              >
                <span className="rank">{h.rank}</span>
                <div className="body">
                  <div className="id-line">
                    <span>{h.label}</span>
                    {isShared && <span className="star" aria-label="found by more than one player">★</span>}
                    {h.ranks && <span>B{h.ranks.bm25 ?? "–"} · V{h.ranks.vector ?? "–"}</span>}
                  </div>
                  <div className="first">{fmt.firstLine(h.text)}</div>
                  <ScoreBar value={h.score} max={max} digits={digits} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function rrfSum(h: Hit, k: number): string {
  const parts = [h.ranks?.bm25, h.ranks?.vector].filter((r): r is number => !!r).map((r) => `1/(${k}+${r})`);
  return `${parts.join(" + ")} = ${h.score.toFixed(4)}`;
}

// A few starter questions from the most frequent capitalised words in the chunks.
function suggestions(text: string): string[] {
  const freq = new Map<string, number>();
  for (const m of text.matchAll(/\b([A-Z][a-z]{3,}(?:\s[A-Z][a-z]{3,})?)\b/g)) freq.set(m[1], (freq.get(m[1]) ?? 0) + 1);
  const common = new Set(["This", "That", "There", "These", "When", "What", "Which", "With", "From", "Each", "They", "Page", "Chapter", "Section"]);
  return [...freq.entries()].filter(([w]) => !common.has(w)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => `What is ${w}?`);
}
