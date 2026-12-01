// LEVEL 5 · REFEREE: hybrid order on the left, Jev's order on the right, amber lines from old to new place.

import type { Ranked } from "../api";
import { LevelShell } from "../components/LevelShell";
import { Empty, LevelBar } from "../components/ui";
import { fmt, useStore } from "../store";

const ROW = 52;
const GAP = 8;
const centre = (rank: number) => (rank - 1) * (ROW + GAP) + ROW / 2;

export function Referee() {
  const { run, setLevel, status } = useStore();
  const ref = run.referee;

  if (!ref) {
    return (
      <LevelShell id="referee" player="p-referee" subtitle="Jev, the referee, reads the question and each chunk together and reshuffles the leaderboard.">
        {run.busy ? <div className="empty">The referee is judging…</div> : <Empty text="No race yet: ask a question in LEVEL 4." goTo="race" />}
      </LevelShell>
    );
  }

  const oldOrder = [...ref.ranked].sort((a, b) => a.old_rank - b.old_rank);
  const newOrder = [...ref.ranked].sort((a, b) => a.new_rank - b.new_rank);
  const height = ref.ranked.length * (ROW + GAP);
  const climbed = ref.ranked.filter((r) => r.new_rank < r.old_rank).length;

  return (
    <LevelShell
      id="referee"
      player="p-referee"
      subtitle="Jev, the referee, reads the question and each chunk together, grades it on four levels, and reshuffles the leaderboard."
      numbers={[
        ["Candidates sent", String(ref.sent)],
        ["Model", ref.fake ? "fake" : ref.model],
        ["Chunks that climbed", ref.ok ? String(climbed) : "—"],
        ["Kept for the answer", "top 5"],
      ]}
    >
      {!ref.ok && (
        <div className="notice p-danger" role="alert">
          <strong>The referee could not play.</strong> {ref.message} The hybrid order is kept, and the answer still works.
        </div>
      )}

      <div className="panel p-referee">
        <h3>🧑‍⚖️ VAR box · the referee's notes</h3>
        <div className="var-box">
          <div><span className="muted">candidates sent</span><strong>{ref.sent}</strong></div>
          <div><span className="muted">time taken</span><strong>{ref.ms !== undefined ? `${fmt.int(ref.ms)} ms` : "—"}</strong></div>
          <div><span className="muted">tokens billed</span><strong>{ref.ok ? fmt.int((ref.input_tokens ?? 0) + (ref.output_tokens ?? 0)) : "—"}</strong></div>
          <div><span className="muted">attempts</span><strong>{ref.attempts ?? "—"}</strong></div>
        </div>
        {status && !status.typesafe_key && !status.fake_providers && (
          <p className="muted" style={{ fontSize: 14, marginBottom: 0 }}>Set TYPESAFE_API_KEY in <code>.env</code> to let Jev play.</p>
        )}
      </div>

      <div className="panel">
        <div className="ref-board">
          <div className="ref-col p-hybrid">
            <h3>🔀 Hybrid order</h3>
            <ol>{oldOrder.map((r) => <Row key={r.id} r={r} rank={r.old_rank} side="old" />)}</ol>
          </div>
          <svg className="ref-lines" height={height} viewBox={`0 0 90 ${height}`} aria-hidden="true">
            {ref.ranked.map((r, i) => {
              const y1 = centre(r.old_rank);
              const y2 = centre(r.new_rank);
              return <path key={r.id} d={`M0,${y1} C45,${y1} 45,${y2} 90,${y2}`} style={{ animationDelay: `${i * 20}ms` }} />;
            })}
          </svg>
          <div className="ref-col p-referee">
            <h3>🧑‍⚖️ {ref.ok ? "Jev's order" : "Unchanged"}</h3>
            <ol>{newOrder.map((r) => <Row key={r.id} r={r} rank={r.new_rank} side="new" />)}</ol>
          </div>
        </div>
      </div>

      <div className="row">
        <button className="btn secondary p-answer" onClick={() => setLevel("score")}>Next: HIGH SCORE →</button>
      </div>
    </LevelShell>
  );
}

function Row({ r, rank, side }: { r: Ranked; rank: number; side: "old" | "new" }) {
  const move = r.old_rank - r.new_rank;
  return (
    <li className={`ref-row ${side === "new" && rank <= 5 ? "top5" : ""}`} title={r.text.slice(0, 400)}>
      <span className="mono" style={{ color: "var(--c)" }}>{rank}</span>
      <div className="txt">
        <div className="mono muted" style={{ fontSize: 12 }}>{r.label} · {r.location}</div>
        <div>{fmt.firstLine(r.text)}</div>
      </div>
      {side === "new" ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
          {move > 0 ? <span className="move-up">▲{move}</span> : move < 0 ? <span className="move-down">▼{-move}</span> : <span className="move-same">=</span>}
          <LevelBar level={r.level} name={r.level_name} />
        </div>
      ) : <span />}
    </li>
  );
}
