// LEVEL 1 · LOAD: the cassette slot and one cassette card per document.

import { useRef, useState } from "react";
import { api } from "../api";
import { LevelShell } from "../components/LevelShell";
import { Badge, Spinner } from "../components/ui";
import { fmt, useStore } from "../store";

const ACCEPT = ".pdf,.docx,.md,.markdown,.txt";

export function Load() {
  const { docs, status, toast, refresh, okDocs } = useStore();
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const maxMb = status?.limits.max_file_mb ?? 20;
  const maxDocs = status?.limits.max_documents ?? 50;

  async function upload(files: FileList | File[]) {
    for (const file of Array.from(files)) {
      if (file.size > maxMb * 1024 * 1024) {
        toast("error", `${file.name} is over the ${maxMb} MB limit.`);
        continue;
      }
      setBusy(file.name);
      try {
        const doc = await api.upload(file);
        if (doc.error) toast("error", `${doc.name}: ${doc.error}`);
        else toast("ok", `LEVEL CLEARED · ${doc.name} loaded`);
      } catch (e) {
        toast("error", (e as Error).message);
      }
    }
    setBusy(null);
    await refresh();
  }

  async function remove(id: number, name: string) {
    try {
      await api.remove(id);
      toast("info", `${name} ejected`);
      await refresh();
    } catch (e) {
      toast("error", (e as Error).message);
    }
  }

  const totalChars = okDocs.reduce((s, d) => s + d.chars, 0);

  return (
    <LevelShell
      id="load"
      player="p-vector"
      subtitle="Insert your documents. Each one is read into plain text, keeping the page or heading every part came from."
      numbers={[
        ["Tapes loaded", `${okDocs.length} / ${maxDocs}`],
        ["Could not read", String(docs.length - okDocs.length)],
        ["Characters", fmt.int(totalChars)],
      ]}
    >
      <div
        className={`slot ${drag ? "drag" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Upload documents: PDF, DOCX, MD or TXT"
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
      >
        <div className="slot-mouth" aria-hidden="true" />
        <div className="slot-title">INSERT TAPE</div>
        <div className="pixel muted">PDF · DOCX · MD · TXT</div>
        <div className="muted" style={{ fontSize: 14 }}>
          Drop files here or click. Up to {maxMb} MB each, {maxDocs} documents in all. Scanned PDFs (images only) have no text to read.
        </div>
        {busy && <div><Spinner /> reading {busy}…</div>}
        <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>

      <div className="row spread">
        <h2 className="section-title" style={{ margin: 0 }}>Your tapes</h2>
        <span className="pixel muted">{okDocs.length} / {maxDocs} TAPES</span>
      </div>

      {docs.length === 0 ? (
        <div className="empty">No tapes yet: drop a PDF and a Word file in the slot above to start.</div>
      ) : (
        <div className="tapes">
          {docs.map((d) => (
            <article key={d.id} className={`cassette kind-${d.error ? "" : d.kind} ${d.error ? "p-danger" : ""}`}>
              <Badge cls={`kind-${d.kind}`}>{d.kind}</Badge>
              <button className="icon-btn remove" onClick={() => remove(d.id, d.name)} aria-label={`Remove ${d.name}`}>⏏</button>
              <div className="cassette-window">
                <span className="reel" aria-hidden="true" />
                <span className="cassette-name">{d.name}</span>
                <span className="reel" aria-hidden="true" />
              </div>
              {d.error ? (
                <div className="error-label">✖ {d.error}</div>
              ) : (
                <div className="cassette-stats">
                  <span>{fmt.bytes(d.size_bytes)}</span>
                  <span>{fmt.int(d.chars)} chars</span>
                  {d.pages !== null && <span>{d.pages} pages</span>}
                  <span>{d.chunk_count ?? 0} chunks</span>
                </div>
              )}
              {d.warnings.map((w) => <div key={w} className="warn-label">⚠ {w}</div>)}
            </article>
          ))}
        </div>
      )}
    </LevelShell>
  );
}
