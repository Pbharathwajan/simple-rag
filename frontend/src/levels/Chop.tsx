// LEVEL 2 · CHOP: size and overlap sliders, a strip of chunk blocks per document, and the chunk viewer.

import { useEffect, useMemo, useRef, useState } from "react";
import { api, type Chunk } from "../api";
import { LevelShell } from "../components/LevelShell";
import { Empty, Spinner } from "../components/ui";
import { fmt, useStore } from "../store";

const BLOCK_COLOURS = ["var(--neon-pink)", "var(--neon-cyan)", "var(--neon-lime)", "var(--neon-amber)", "var(--neon-violet)"];

export function Chop() {
  const { chunks, setChunks, chunking, setChunking, okDocs, toast, refresh } = useStore();
  const [size, setSize] = useState(chunking.chunk_size);
  const [overlap, setOverlap] = useState(chunking.overlap);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Chunk | null>(null);
  const first = useRef(true);

  useEffect(() => { setSize(chunking.chunk_size); setOverlap(chunking.overlap); }, [chunking]);

  // Re-chop live, debounced, when a slider moves.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (size === chunking.chunk_size && overlap === chunking.overlap) return;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await api.chop({ chunk_size: size, overlap: Math.min(overlap, size - 10) });
        setChunks(r.chunks);
        setChunking(r.chunking);
        setOpen(null);
        refresh();
      } catch (e) {
        toast("error", (e as Error).message);
      } finally {
        setBusy(false);
      }
    }, 450);
    return () => clearTimeout(t);
  }, [size, overlap]); // eslint-disable-line react-hooks/exhaustive-deps

  const byDoc = useMemo(() => {
    const m = new Map<number, Chunk[]>();
    chunks.forEach((c) => m.set(c.doc_id, [...(m.get(c.doc_id) ?? []), c]));
    return m;
  }, [chunks]);

  if (!okDocs.length) {
    return (
      <LevelShell id="chop" player="p-bm25" subtitle="Cut each document into small, overlapping chunks.">
        <Empty text="No tapes yet: load a document first." goTo="load" />
      </LevelShell>
    );
  }

  const avg = chunks.length ? Math.round(chunks.reduce((s, c) => s + c.tokens, 0) / chunks.length) : 0;

  return (
    <LevelShell
      id="chop"
      player="p-bm25"
      subtitle="Cut each document into small, overlapping chunks, so retrieval can pick just the pieces that matter."
      numbers={[
        ["Chunk size", `${size} tokens`],
        ["Overlap", `${overlap} tokens`],
        ["Step", `${size - overlap} tokens`],
        ["Chunks", fmt.int(chunks.length)],
        ["Average size", `${avg} tokens`],
      ]}
    >
      <div className="panel">
        <div className="sliders">
          <div className="slider">
            <label htmlFor="size">Chunk size <span className="mono">{size} tokens</span></label>
            <input id="size" type="range" min={100} max={1500} step={50} value={size} onChange={(e) => {
              const v = Number(e.target.value);
              setSize(v);
              if (overlap >= v) setOverlap(Math.floor(v / 2));
            }} />
          </div>
          <div className="slider">
            <label htmlFor="overlap">Overlap <span className="mono">{overlap} tokens</span></label>
            <input id="overlap" type="range" min={0} max={Math.min(300, size - 50)} step={10} value={overlap}
              onChange={(e) => setOverlap(Number(e.target.value))} />
          </div>
        </div>
        <p className="mono" style={{ margin: "12px 0 0" }}>
          {busy ? <><Spinner /> re-chopping…</> : <>{fmt.int(chunks.length)} chunks · average {avg} tokens</>}
        </p>
      </div>

      <div className="panel">
        <h3>The chop strip</h3>
        <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
          One block per chunk, width by size. Striped bands are the overlap shared by neighbours. Click a block to open it.
        </p>
        {okDocs.map((d) => {
          const list = byDoc.get(d.id) ?? [];
          const total = list.length ? list[list.length - 1].token_end : 1;
          return (
            <div key={d.id} className="strip-doc">
              <div className="strip-head">
                <strong>D{d.id} · {d.name}</strong>
                <span className="mono muted">{list.length} chunks · {fmt.int(total)} tokens</span>
              </div>
              <div className="strip">
                {list.map((c, i) => (
                  <button
                    key={c.id}
                    className="block"
                    aria-pressed={open?.id === c.id}
                    aria-label={`${c.label}, ${c.tokens} tokens, ${c.location}`}
                    title={`${c.label} · ${c.tokens} tokens`}
                    onClick={() => setOpen(c)}
                    style={{
                      left: `${(c.token_start / total) * 100}%`,
                      width: `${((c.token_end - c.token_start) / total) * 100}%`,
                      background: BLOCK_COLOURS[i % BLOCK_COLOURS.length],
                      animationDelay: `${Math.min(i * 25, 600)}ms`,
                    }}
                  />
                ))}
                {list.slice(1).map((c, i) => {
                  const prev = list[i];
                  if (prev.token_end <= c.token_start) return null;
                  return (
                    <span key={`o${c.id}`} className="overlap" style={{
                      left: `${(c.token_start / total) * 100}%`,
                      width: `${((prev.token_end - c.token_start) / total) * 100}%`,
                    }} />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {open && (
        <div className="panel chunk-detail p-answer" aria-live="polite">
          <div className="row spread">
            <h3 style={{ margin: 0 }} className="mono">{open.label}</h3>
            <button className="icon-btn" onClick={() => setOpen(null)} aria-label="Close chunk">✕</button>
          </div>
          <div className="meta-row" style={{ marginTop: 6 }}>
            <span>doc <strong>{open.doc_name}</strong></span>
            <span>from <strong>{open.location}</strong></span>
            <span>tokens <strong>{open.tokens}</strong></span>
            <span>range <strong>{open.token_start}–{open.token_end}</strong></span>
          </div>
          <pre>{open.text}</pre>
        </div>
      )}

      <div className="panel">
        <h3>All chunks</h3>
        <div style={{ maxHeight: 360, overflow: "auto" }}>
          <table className="chunk-table">
            <thead><tr><th>Id</th><th>Tokens</th><th>From</th><th>First line</th></tr></thead>
            <tbody>
              {chunks.map((c) => (
                <tr key={c.id} onClick={() => setOpen(c)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setOpen(c)}>
                  <td className="mono">{c.label}</td>
                  <td className="mono">{c.tokens}</td>
                  <td>{c.location}</td>
                  <td className="first">{fmt.firstLine(c.text)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </LevelShell>
  );
}
