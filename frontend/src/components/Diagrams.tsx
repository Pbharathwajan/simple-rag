// One small diagram per step for the "how it works" drawer. Colours come from the theme tokens.

const T = { fill: "var(--muted)", fontFamily: "var(--font-mono)", fontSize: 10 } as const;
const box = (c: string) => ({ fill: "var(--panel-2)", stroke: c, strokeWidth: 1.5 });
const line = (c: string) => ({ stroke: c, strokeWidth: 1.5, fill: "none" });

function Arrow({ x1, y1, x2, y2, c = "var(--muted)" }: { x1: number; y1: number; x2: number; y2: number; c?: string }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} style={line(c)} markerEnd="url(#arrow)" />;
}

function Defs() {
  return (
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" style={{ fill: "var(--muted)" }} />
      </marker>
    </defs>
  );
}

export function Diagram({ step }: { step: string }) {
  const svg = (label: string, body: React.ReactNode) => (
    <svg className="diagram" viewBox="0 0 320 120" role="img" aria-label={label}>
      <Defs />
      {body}
    </svg>
  );
  switch (step) {
    case "load":
      return svg("A file becomes text with page labels", <>
        <rect x="10" y="25" width="70" height="70" rx="6" style={box("var(--badge-pdf)")} />
        <text x="45" y="64" textAnchor="middle" style={T}>file.pdf</text>
        <Arrow x1={88} y1={60} x2={140} y2={60} />
        {[0, 1, 2].map((i) => <g key={i}>
          <rect x="150" y={18 + i * 30} width="160" height="24" rx="4" style={box("var(--neon-cyan)")} />
          <text x="160" y={34 + i * 30} style={T}>page {i + 1}: "text text text…"</text>
        </g>)}
      </>);
    case "chop":
      return svg("Text cut into overlapping chunks", <>
        <rect x="10" y="20" width="300" height="16" rx="3" style={box("var(--muted)")} />
        <text x="160" y="14" textAnchor="middle" style={T}>document tokens</text>
        {[0, 1, 2].map((i) => <g key={i}>
          <rect x={10 + i * 95} y={52 + (i % 2) * 22} width="120" height="18" rx="3"
            style={box(["var(--neon-pink)", "var(--neon-cyan)", "var(--neon-lime)"][i])} />
          <text x={70 + i * 95} y={65 + (i % 2) * 22} textAnchor="middle" style={T}>chunk {i + 1}</text>
        </g>)}
        <text x="120" y="112" textAnchor="middle" style={T}>↑ overlap ↑</text>
      </>);
    case "embed":
      return svg("Words become numbers become a point", <>
        <rect x="8" y="45" width="70" height="30" rx="4" style={box("var(--neon-violet)")} />
        <text x="43" y="64" textAnchor="middle" style={T}>"cat sat"</text>
        <Arrow x1={82} y1={60} x2={112} y2={60} />
        <text x="116" y="64" style={T}>[0.12, −0.4, …]</text>
        <Arrow x1={204} y1={60} x2={228} y2={60} />
        <line x1="240" y1="105" x2="310" y2="105" style={line("var(--grid)")} />
        <line x1="240" y1="105" x2="240" y2="15" style={line("var(--grid)")} />
        <circle cx="270" cy="50" r="5" style={{ fill: "var(--neon-violet)" }} />
        <circle cx="282" cy="58" r="4" style={{ fill: "var(--neon-cyan)" }} />
        <circle cx="295" cy="92" r="4" style={{ fill: "var(--neon-pink)" }} />
        <text x="276" y="38" textAnchor="middle" style={T}>close = similar</text>
      </>);
    case "race":
      return svg("Two rankings merged by reciprocal rank fusion", <>
        <text x="40" y="16" textAnchor="middle" style={{ ...T, fill: "var(--neon-pink)" }}>P1 BM25</text>
        <text x="140" y="16" textAnchor="middle" style={{ ...T, fill: "var(--neon-cyan)" }}>P2 VECTOR</text>
        {["A", "B", "C"].map((c, i) => <g key={c}>
          <rect x="15" y={24 + i * 28} width="50" height="22" rx="4" style={box("var(--neon-pink)")} />
          <text x="40" y={39 + i * 28} textAnchor="middle" style={T}>{i + 1}. {c}</text>
        </g>)}
        {["C", "A", "D"].map((c, i) => <g key={c}>
          <rect x="115" y={24 + i * 28} width="50" height="22" rx="4" style={box("var(--neon-cyan)")} />
          <text x="140" y={39 + i * 28} textAnchor="middle" style={T}>{i + 1}. {c}</text>
        </g>)}
        <Arrow x1={172} y1={60} x2={208} y2={60} />
        <text x="265" y="16" textAnchor="middle" style={{ ...T, fill: "var(--neon-lime)" }}>P3 HYBRID</text>
        <rect x="215" y="24" width="100" height="22" rx="4" style={box("var(--neon-lime)")} />
        <text x="265" y="39" textAnchor="middle" style={T}>A 1/61+1/62</text>
        <rect x="215" y="52" width="100" height="22" rx="4" style={box("var(--neon-lime)")} />
        <text x="265" y="67" textAnchor="middle" style={T}>C 1/63+1/61</text>
        <text x="265" y="98" textAnchor="middle" style={T}>found by both → top</text>
      </>);
    case "referee":
      return svg("The reranker reads question and chunk together", <>
        <rect x="10" y="20" width="90" height="26" rx="4" style={box("var(--neon-violet)")} />
        <text x="55" y="37" textAnchor="middle" style={T}>question</text>
        <rect x="10" y="66" width="90" height="26" rx="4" style={box("var(--neon-lime)")} />
        <text x="55" y="83" textAnchor="middle" style={T}>chunk</text>
        <Arrow x1={104} y1={33} x2={142} y2={55} />
        <Arrow x1={104} y1={79} x2={142} y2={65} />
        <rect x="148" y="40" width="70" height="40" rx="8" style={box("var(--neon-amber)")} />
        <text x="183" y="64" textAnchor="middle" style={T}>🧑‍⚖️ Jev</text>
        <Arrow x1={222} y1={60} x2={244} y2={60} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={250 + i * 16} y="52" width="12" height="16" rx="2"
          style={{ fill: i <= 2 ? "var(--neon-amber)" : "var(--panel-2)", stroke: "var(--neon-amber)" }} />)}
        <text x="282" y="88" textAnchor="middle" style={T}>level 2 of 3</text>
      </>);
    default:
      return svg("Question plus top chunks go to the model, answer cites sources", <>
        <rect x="10" y="14" width="80" height="22" rx="4" style={box("var(--neon-violet)")} />
        <text x="50" y="29" textAnchor="middle" style={T}>question</text>
        {[1, 2, 3].map((n) => <g key={n}>
          <rect x="10" y={40 + (n - 1) * 24} width="80" height="20" rx="4" style={box("var(--neon-amber)")} />
          <text x="50" y={54 + (n - 1) * 24} textAnchor="middle" style={T}>[{n}] chunk</text>
        </g>)}
        <Arrow x1={96} y1={60} x2={130} y2={60} />
        <rect x="136" y="42" width="56" height="36" rx="8" style={box("var(--neon-cyan)")} />
        <text x="164" y="64" textAnchor="middle" style={T}>model</text>
        <Arrow x1={196} y1={60} x2={218} y2={60} />
        <rect x="222" y="30" width="92" height="60" rx="6" style={box("var(--neon-violet)")} />
        <text x="230" y="50" style={T}>The fee is</text>
        <text x="230" y="64" style={T}>$40 [2]. It is</text>
        <text x="230" y="78" style={T}>monthly [1].</text>
      </>);
  }
}
