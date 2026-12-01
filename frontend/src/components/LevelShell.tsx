// Every level screen: header strip, play area, and the "HOW IT WORKS" drawer with diagram and this run's numbers.

import { useEffect, useState, type ReactNode } from "react";
import { api } from "../api";
import { LEVELS, useStore, type LevelId } from "../store";
import { Diagram } from "./Diagrams";
import { Markdown } from "./Markdown";

const cache: Record<string, string> = {};

export function LevelShell({
  id, player, subtitle, numbers, children,
}: {
  id: LevelId;
  player: string;
  subtitle: string;
  numbers?: [string, ReactNode][];
  children: ReactNode;
}) {
  const level = LEVELS.find((l) => l.id === id)!;
  const { openGuide } = useStore();
  const [open, setOpen] = useState(() => window.innerWidth > 960);
  const [md, setMd] = useState(cache[level.explain] ?? "");

  useEffect(() => {
    if (cache[level.explain]) return setMd(cache[level.explain]);
    api.explain(level.explain)
      .then((r) => { cache[level.explain] = r.markdown; setMd(r.markdown); })
      .catch(() => setMd("_The explanation could not be loaded._"));
  }, [level.explain]);

  return (
    <section className={player} aria-labelledby={`title-${id}`}>
      <header className="level-header">
        <div className="pixel">LEVEL {level.n}</div>
        <h1 id={`title-${id}`} className="level-title">{level.tab}</h1>
        <p className="level-sub">{subtitle}</p>
        <button className="beginner-link" onClick={() => openGuide(`guide-${id}`)}>
          📖 New to this? Read the beginner's guide to this level
        </button>
      </header>
      <div className="level-body">
        <div className="play">{children}</div>
        <aside className={`drawer ${open ? "" : "closed"}`} aria-label="How it works">
          <button className="drawer-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span>❓ HOW IT WORKS</span>
            <span aria-hidden="true">{open ? "▸" : "◂"}</span>
          </button>
          {open && (
            <div className="drawer-content">
              <Diagram step={level.explain} />
              <Markdown text={md} />
              {numbers && numbers.length > 0 && (
                <div className="run-numbers">
                  <div className="pixel">THIS RUN</div>
                  <dl>
                    {numbers.map(([k, v]) => (
                      <div key={k} style={{ display: "contents" }}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
