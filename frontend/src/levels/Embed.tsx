// LEVEL 3 · EMBED: the power meter and the 2-D map of chunk embeddings.

import { useEffect, useState } from "react";
import { api, type MapPoint } from "../api";
import { LevelShell } from "../components/LevelShell";
import { Empty, Spinner } from "../components/ui";
import { fmt, useStore } from "../store";

const DOC_COLOURS = ["var(--neon-pink)", "var(--neon-cyan)", "var(--neon-lime)", "var(--neon-amber)", "var(--neon-violet)", "var(--badge-docx)", "var(--danger)"];

export function Embed() {
  const { chunks, status, lastEmbed, setLastEmbed, toast, refresh, okDocs } = useStore();
  const [busy, setBusy] = useState(false);
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [hover, setHover] = useState<MapPoint | null>(null);
  const embedded = status?.embedding.embedded ?? 0;
  const total = chunks.length;
  const chunkTokens = status?.embedding.chunk_tokens ?? 0;
  const price = 0.02 / 1_000_000;

  useEffect(() => {
    if (embedded > 0) api.map().then(setPoints).catch(() => setPoints([]));
  }, [embedded]);

  async function run() {
    setBusy(true);
    try {
      const r = await api.embed();
      setLastEmbed(r);
      toast("ok", `LEVEL CLEARED · ${r.embedded} / ${r.total} chunks embedded`);
      await refresh();
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!total) {
    return (
      <LevelShell id="embed" player="p-answer" subtitle="Turn every chunk into a list of numbers that captures its meaning.">
        <Empty text="No chunks yet: load a document, and it is chopped automatically." goTo={okDocs.length ? "chop" : "load"} />
      </LevelShell>
    );
  }

  const pct = total ? (embedded / total) * 100 : 0;
  const docColour = new Map<number, string>();
  okDocs.forEach((d, i) => docColour.set(d.id, DOC_COLOURS[i % DOC_COLOURS.length]));

  return (
    <LevelShell
      id="embed"
      player="p-answer"
      subtitle="Turn every chunk into 1,536 numbers that capture its meaning, and store them next to the chunk."
      numbers={[
        ["Model", status?.embedding_model ?? "—"],
        ["Embedded", `${embedded} / ${total}`],
        ["Tokens in chunks", fmt.int(chunkTokens)],
        ["Full cost estimate", fmt.usd(chunkTokens * price)],
        ...(lastEmbed ? [
          ["Billed last run", `${fmt.int(lastEmbed.tokens_billed)} tokens`] as [string, string],
          ["Cost last run", fmt.usd(lastEmbed.cost_usd)] as [string, string],
          ["Time", `${lastEmbed.ms} ms`] as [string, string],
        ] : []),
      ]}
    >
      <div className="panel p-hybrid">
        <div className="row spread" style={{ marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Power meter</h3>
          <button className="btn" onClick={run} disabled={busy || !status?.can_embed || embedded === total}>
            {busy ? <><Spinner /> Embedding…</> : embedded === total ? "All charged ✔" : `Embed ${total - embedded} chunks`}
          </button>
        </div>
        <div className={`meter ${busy ? "working" : ""}`} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={embedded}>
          <div className="meter-fill" style={{ width: `${busy ? Math.max(pct, 100) : pct}%` }} />
        </div>
        <div className="meter-read">
          {embedded} / {total} chunks · {fmt.int(chunkTokens)} tokens · {fmt.usd(chunkTokens * price)}
          {lastEmbed && <span className="muted"> · last run billed {fmt.int(lastEmbed.tokens_billed)} tokens ({fmt.usd(lastEmbed.cost_usd)})</span>}
        </div>
        {!status?.can_embed && (
          <div className="notice p-danger" style={{ marginTop: 12 }}>
            OPENAI_API_KEY is not set, so chunks cannot be embedded. Add it to <code>.env</code> and restart the backend.
          </div>
        )}
        <p className="muted" style={{ fontSize: 14, marginBottom: 0 }}>
          Chunks whose text was embedded before are filled from the cache, so changing the chop settings only pays for new text.
        </p>
      </div>

      <div className="panel">
        <h3>The meaning map</h3>
        {points.length === 0 ? (
          <p className="muted">Embed the chunks to see them as points.</p>
        ) : (
          <>
            <svg className="scatter" viewBox="0 0 600 340" role="img" aria-label="Chunk embeddings reduced to two dimensions">
              {points.map((p) => (
                <circle
                  key={p.id}
                  cx={20 + p.x * 560}
                  cy={20 + (1 - p.y) * 300}
                  r={hover?.id === p.id ? 8 : 6}
                  tabIndex={0}
                  style={{ fill: docColour.get(p.doc_id) ?? "var(--muted)" }}
                  onMouseEnter={() => setHover(p)}
                  onFocus={() => setHover(p)}
                >
                  <title>{p.label}</title>
                </circle>
              ))}
            </svg>
            <div className="tip">
              {hover ? <><span className="mono">{hover.label}</span> · {fmt.firstLine(hover.preview)}</> : <span className="muted">Hover a dot to read its chunk. Dots close together talk about similar things.</span>}
            </div>
            <div className="legend">
              {okDocs.map((d) => <span key={d.id}><i style={{ background: docColour.get(d.id) }} />D{d.id} · {d.name}</span>)}
            </div>
          </>
        )}
      </div>
    </LevelShell>
  );
}
