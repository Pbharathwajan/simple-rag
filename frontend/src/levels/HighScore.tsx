// LEVEL 6 · HIGH SCORE: the answer with clickable source tags, the winning chunks, and the replay strip.

import { useState, type ReactNode } from "react";
import { LevelShell } from "../components/LevelShell";
import { Badge, Empty, LevelBar } from "../components/ui";
import { fmt, useStore, type LevelId } from "../store";

export function HighScore() {
  const { run, setLevel } = useStore();
  const [flash, setFlash] = useState<number | null>(null);
  const ans = run.answer;

  if (!ans) {
    return (
      <LevelShell id="score" player="p-answer" subtitle="The answer, built only from the winning chunks, with every statement tagged with its source.">
        {run.busy ? <div className="empty">The model is writing the answer…</div>
          : run.answerError ? <div className="notice p-danger" role="alert">{run.answerError}</div>
          : <Empty text="No answer yet: ask a question in LEVEL 4." goTo="race" />}
      </LevelShell>
    );
  }

  const levelOf = new Map(run.referee?.ranked.map((r) => [r.id, r]) ?? []);

  function jump(n: number) {
    const el = document.getElementById(`src-${n}`);
    el?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    setFlash(null);
    requestAnimationFrame(() => setFlash(n));
  }

  const race = run.race;
  const winner = [...(run.referee?.ranked ?? [])].sort((a, b) => a.new_rank - b.new_rank)[0];
  const steps: { cls: string; label: string; text: string; go: LevelId }[] = [
    { cls: "p-answer", label: "QUESTION", text: run.question, go: "race" },
    { cls: "p-bm25", label: "P1 BM25 #1", text: race?.bm25[0]?.label ?? "—", go: "race" },
    { cls: "p-vector", label: "P2 VECTOR #1", text: race?.vector[0]?.label ?? "—", go: "race" },
    { cls: "p-hybrid", label: "P3 HYBRID #1", text: race?.hybrid[0]?.label ?? "—", go: "race" },
    { cls: "p-referee", label: "REFEREE #1", text: winner ? `${winner.label} (L${winner.level?.toFixed(1) ?? "–"})` : "—", go: "referee" },
    { cls: "p-answer", label: "ANSWER", text: `${ans.cited.length} sources cited`, go: "score" },
  ];

  return (
    <LevelShell
      id="score"
      player="p-answer"
      subtitle="The answer, built only from the top 5 chunks, with every statement tagged with the chunk it came from."
      numbers={[
        ["Model", ans.model],
        ["Chunks sent", String(ans.sources.length)],
        ["Sources cited", ans.cited.length ? ans.cited.map((n) => `[${n}]`).join(" ") : "none"],
        ["Tokens in / out", `${fmt.int(ans.input_tokens)} / ${fmt.int(ans.output_tokens)}`],
        ["Cost", fmt.usd(ans.cost_usd)],
        ["Time", `${fmt.int(ans.ms)} ms`],
      ]}
    >
      <div className="panel p-answer">
        <div className="pixel" style={{ color: "var(--neon-violet)", marginBottom: 8 }}>★ HIGH SCORE ★</div>
        <p className="muted" style={{ margin: "0 0 10px", fontSize: 14 }}>Q: {run.question}</p>
        <div className="answer-panel">
          {ans.answer.split(/\n\s*\n/).map((para, i) => <p key={i}>{withTags(para, ans.sources.length, jump)}</p>)}
        </div>
      </div>

      <div>
        <h2 className="section-title">Replay the run</h2>
        <div className="replay">
          {steps.map((s, i) => (
            <div key={s.label} style={{ display: "contents" }}>
              {i > 0 && <span className="replay-arrow" aria-hidden="true">→</span>}
              <button className={`replay-step ${s.cls}`} onClick={() => setLevel(s.go)}>
                <span className="pixel">{s.label}</span>
                <div className={s.label === "QUESTION" ? "" : "mono"}>{s.text}</div>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="section-title">The winning chunks</h2>
        <div className="winners">
          {ans.sources.map((s) => {
            const r = levelOf.get(s.id);
            return (
              <article key={s.id} id={`src-${s.n}`} className={`winner ${flash === s.n ? "flash" : ""}`}
                onAnimationEnd={() => setFlash(null)}>
                <div className="winner-head">
                  <span className="src-tag" style={{ cursor: "default" }}>[{s.n}]</span>
                  <span className="mono">{s.label}</span>
                  <span className="muted" style={{ fontSize: 14 }}>{s.doc_name} · {s.location}</span>
                  {r && <LevelBar level={r.level} name={r.level_name} />}
                  {ans.cited.includes(s.n) ? <Badge cls="p-hybrid">CITED</Badge> : <Badge>NOT USED</Badge>}
                </div>
                <p>{s.text}</p>
              </article>
            );
          })}
        </div>
      </div>

      <details className="panel">
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>What the model was actually sent</summary>
        <p className="pixel muted">SYSTEM</p>
        <div className="prompt-box">{ans.prompt.system}</div>
        <p className="pixel muted">USER</p>
        <div className="prompt-box">{ans.prompt.user}</div>
      </details>
    </LevelShell>
  );
}

function withTags(text: string, count: number, jump: (n: number) => void): ReactNode[] {
  return text.split(/(\[\d+\])/g).map((part, i) => {
    const m = part.match(/^\[(\d+)\]$/);
    const n = m ? Number(m[1]) : 0;
    if (m && n >= 1 && n <= count) {
      return <button key={i} className="src-tag" onClick={() => jump(n)} aria-label={`Source ${n}`}>[{n}]</button>;
    }
    return part;
  });
}
