// The top bar: logo, six cartridge-shaped level tabs, tape counter, sounds and theme switches.

import { useEffect, useState } from "react";
import { LEVELS, useStore } from "../store";

type Theme = "system" | "dark" | "light";

export function TopBar() {
  const { level, setLevel, cleared, waitingFor, okDocs, status, sound, setSound } = useStore();
  const [theme, setTheme] = useState<Theme>(() => {
    try { return (localStorage.getItem("rag-theme") as Theme) || "system"; } catch { return "system"; }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    try { localStorage.setItem("rag-theme", theme); } catch { /* private mode */ }
  }, [theme]);

  const nextTheme: Record<Theme, Theme> = { system: "dark", dark: "light", light: "system" };
  const themeIcon: Record<Theme, string> = { system: "🖥️ auto", dark: "🌙 night", light: "☀️ day" };
  const max = status?.limits.max_documents ?? 50;

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <p className="logo">RAG Arcade</p>
        <nav className="tabs" aria-label="Levels">
          <button className="tab tab-guide" aria-current={level === "guide" ? "page" : undefined} onClick={() => setLevel("guide")}>
            📖 START HERE
          </button>
          {LEVELS.map((l) => (
            <button
              key={l.id}
              className="tab"
              aria-current={level === l.id ? "page" : undefined}
              title={waitingFor[l.id] ? `Waiting for ${waitingFor[l.id]}` : undefined}
              onClick={() => setLevel(l.id)}
            >
              {l.n} {l.tab}
              {cleared[l.id] && <span className="check" aria-label="cleared">✔</span>}
              {!cleared[l.id] && waitingFor[l.id] && <span className="lock" aria-label="locked">🔒</span>}
            </button>
          ))}
        </nav>
        <span className="tape-count">📼 {okDocs.length} / {max} tapes</span>
        <div className="top-controls">
          <button className="icon-btn" aria-pressed={sound} onClick={() => setSound(!sound)} title="Arcade sounds">
            {sound ? "🔊" : "🔇"}<span className="sr-only">Arcade sounds</span>
          </button>
          <button className="icon-btn" onClick={() => setTheme(nextTheme[theme])} title="Theme">
            {themeIcon[theme]}
          </button>
        </div>
      </div>
    </header>
  );
}
