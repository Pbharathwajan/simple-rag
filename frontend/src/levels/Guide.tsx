// START HERE: a beginner's guide to RAG and to this website, written for someone who has never coded.

import { useEffect } from "react";
import { LEVELS, useStore, type LevelId } from "../store";

type LevelGuide = {
  id: LevelId;
  cls: string;
  icon: string;
  oneLine: string;
  analogy: string;
  why: string;
  youDo: string[];
  behind: string[];
  lookFor: string[];
  words: [string, string][];
  code: [string, string][];
};

const GUIDE: LevelGuide[] = [
  {
    id: "load", cls: "p-vector", icon: "📼",
    oneLine: "Give the machine your documents, and it pulls the plain text out of them.",
    analogy: "Like feeding cassette tapes into an arcade machine. The machine can't play a tape until it's inside.",
    why: "A computer can't \"read\" a PDF or a Word file the way you do. A PDF is really a list of drawing instructions (\"put the letter A here, a line there\"). Before we can search anything, we need the plain letters and words, and we need to remember where each part came from (page 2, or the heading \"Storm procedure\") so the final answer can point back to it.",
    youDo: ["Drag a file onto the cassette slot, or click it and pick a file.", "Each file appears as a cassette card with its size and how many characters of text were found."],
    behind: [
      "Your browser sends the file to the backend (the Python program running in Docker).",
      "The backend looks at the file ending (.pdf, .docx, .md, .txt) and picks the right reader for it.",
      "It pulls out the text page by page (PDF) or heading by heading (Word, Markdown).",
      "The text is saved in the database, and the document is automatically cut into chunks (Level 2).",
    ],
    lookFor: [
      "The character count: that's how much text was found.",
      "A red label means the file couldn't be read, with the reason. A scanned PDF (just pictures of pages) has no text to pull out.",
      "Sample files to try are in backend/tests/fixtures/: load lighthouse-guide.pdf and keepers-handbook.docx.",
    ],
    words: [["Text extraction", "Pulling the plain words out of a file."], ["Upload", "Sending a file from your computer to a program."]],
    code: [["backend/app/pipeline/load.py", "reads each file type"], ["frontend/src/levels/Load.tsx", "the screen you see"]],
  },
  {
    id: "chop", cls: "p-bm25", icon: "🔪",
    oneLine: "Cut each document into small pieces called chunks.",
    analogy: "Like slicing a long cake so you can serve just the slice someone asked for, not the whole cake.",
    why: "A question usually needs only one or two paragraphs, not a whole 50-page document. Sending everything would be slow, cost more, and bury the answer in noise. So we cut documents into chunks and later pick only the chunks that matter.",
    youDo: ["Move the \"chunk size\" slider: how big each piece is.", "Move the \"overlap\" slider: how much each piece repeats from the end of the one before it.", "Click any coloured block to read that chunk."],
    behind: [
      "The text is counted in tokens (word pieces) with a tool called tiktoken.",
      "A window of, say, 500 tokens slides along the text. Each stop is one chunk.",
      "With an overlap of 50, each window starts 450 tokens after the last one, so neighbours share 50 tokens.",
      "Each chunk gets a name like D2-C014 (document 2, chunk 14) and remembers its page or heading.",
    ],
    lookFor: [
      "Drag chunk size down to 100: you get many small chunks. Drag it up: fewer, bigger ones.",
      "The striped bands are the overlap. Set overlap to 0 and they disappear.",
      "Why overlap? If a sentence gets cut in half at a border, it still appears whole in one of the two chunks.",
    ],
    words: [
      ["Token", "A piece of a word the AI counts in. About ¾ of a word on average: \"lighthouse\" might be 2 tokens. 500 tokens ≈ 375 words."],
      ["Chunk", "One slice of a document."],
      ["Overlap", "Text shared by two neighbouring chunks."],
    ],
    code: [["backend/app/pipeline/chop.py", "the slicing, about 40 lines"], ["frontend/src/levels/Chop.tsx", "the sliders and the strip"]],
  },
  {
    id: "embed", cls: "p-answer", icon: "🧭",
    oneLine: "Turn each chunk into a list of numbers that captures what it means.",
    analogy: "Like giving every chunk a GPS location on a \"map of meaning\". Chunks about ticket prices end up in one neighbourhood, chunks about storms in another.",
    why: "Computers are great with numbers but don't understand words. An embedding is a list of numbers (here 1,536 of them) that an AI model makes from a piece of text. Texts that mean similar things get similar numbers, even when they use different words, like \"price\" and \"costs\". That lets us later find chunks by meaning, not only by exact words.",
    youDo: ["Press the Embed button and watch the power meter fill.", "Hover the dots on the map to see which chunk each one is."],
    behind: [
      "The backend sends the text of each chunk to OpenAI's embedding model (text-embedding-3-small).",
      "OpenAI sends back 1,536 numbers per chunk.",
      "The numbers are stored in the database next to the chunk (the pgvector add-on lets Postgres store and compare them).",
      "For the map, the 1,536 numbers are squashed down to 2 (x and y) with a maths trick called PCA, so they can be drawn on a flat screen.",
    ],
    lookFor: [
      "The cost: usually a tiny fraction of a cent.",
      "Dots close together on the map talk about similar things.",
      "Change the chunk size and embed again: chunks whose text didn't change are reused from a cache, so you don't pay twice.",
    ],
    words: [
      ["Embedding / vector", "A list of numbers that stands for the meaning of a text."],
      ["API", "A way for one program to ask another for something over the internet, here our backend asking OpenAI."],
      ["Cache", "A stored copy of something already computed, so it isn't done (or paid for) again."],
    ],
    code: [["backend/app/pipeline/embed.py", "embedding and the map"], ["backend/app/providers/openai_client.py", "the only code that talks to OpenAI"]],
  },
  {
    id: "race", cls: "p-hybrid", icon: "🏁",
    oneLine: "Ask a question. Three search methods race to find the best chunks.",
    analogy: "Three detectives hunt for clues. P1 looks for the exact words. P2 looks for the same meaning. P3, the team captain, trusts the clues both of them liked.",
    why: "This is the R in RAG: Retrieval, finding the right pieces. Each search method has strengths and blind spots, so we run all three side by side and you can see where they agree.",
    youDo: ["Type a question and press PRESS START.", "Compare the three lanes. Hover a ★ chunk to light it up in every lane it appears in."],
    behind: [
      "P1 BM25 (keywords): counts how often your question's words appear in each chunk. Rare words (\"Fresnel\") count more than common ones (\"the\"). Fast and exact, but it doesn't know \"price\" and \"cost\" mean the same.",
      "P2 VECTOR (meaning): turns your question into numbers too (Level 3), then finds the chunks whose numbers are closest. The closeness score is called cosine similarity: 1 means the same direction, 0 means unrelated.",
      "P3 HYBRID: merges the two lists using only positions, not scores. A chunk gets 1/(60 + its place) from each list, and the points are added up. Ranking high in both lists wins. This is called reciprocal rank fusion (RRF).",
      "PRESS START then carries on by itself: the top 20 hybrid chunks go to the referee (Level 5), then the answer is written (Level 6).",
    ],
    lookFor: [
      "The scores in each lane are on different scales, so compare positions, not the raw numbers.",
      "Try a question that uses the document's exact words (\"climb ticket cost\"), then one that doesn't (\"How much to go up the tower?\"). P1 struggles with the second; P2 still finds it.",
      "The ★ chunks are where keywords and meaning agree.",
    ],
    words: [
      ["Retrieval", "Finding the pieces of your documents that are relevant to a question."],
      ["BM25", "A classic keyword-scoring formula, used by search engines for decades."],
      ["Cosine similarity", "How closely two lists of numbers point the same way: 1 = same meaning, 0 = unrelated."],
      ["RRF", "Reciprocal rank fusion: a simple way to merge ranked lists by adding 1/(60 + position)."],
    ],
    code: [["backend/app/pipeline/race.py", "all three players, about 100 lines"], ["frontend/src/levels/Race.tsx", "the lanes"]],
  },
  {
    id: "referee", cls: "p-referee", icon: "🧑‍⚖️",
    oneLine: "A careful AI judge re-reads the top 20 chunks and reorders them.",
    analogy: "The detectives were quick skimmers. The referee is the slow, careful reader who checks each clue against the actual question before ranking them.",
    why: "The search methods judged the question and each chunk separately, which is fast but rough. A reranker reads the question and a chunk together, like a person would, and grades how well that chunk answers it. It is slower, so it only judges the top 20.",
    youDo: ["Nothing to press: it ran after PRESS START. Just look at how the order changed."],
    behind: [
      "The backend sends the question plus the top 20 hybrid chunks to Jev, a hosted reranking model from TypeSafe.",
      "Jev grades each chunk on four levels: 0 unrelated, 1 same subject but no help, 2 a supporting detail, 3 directly answers it.",
      "Chunks are re-sorted by grade. The top 5 go on to the answer.",
      "If Jev can't be reached (no key, no internet), the hybrid order is kept and the screen says so, so the next level still works.",
    ],
    lookFor: [
      "The amber lines connect each chunk's old place (left) to its new place (right).",
      "▲ green = climbed, ▼ red = fell. The 4-step bar is the grade.",
      "The VAR box shows how long Jev took and how many tokens it used.",
    ],
    words: [["Reranker", "A model that re-scores a short list of results more carefully."], ["Graded relevance", "A score on fixed levels (0 to 3) instead of a bare number."]],
    code: [["backend/app/pipeline/referee.py", "the reordering"], ["backend/app/providers/jev_client.py", "the only code that talks to Jev"]],
  },
  {
    id: "score", cls: "p-answer", icon: "🏆",
    oneLine: "An AI model writes the answer using only the 5 winning chunks, and says which chunk each sentence came from.",
    analogy: "An open-book exam. The student (the AI) may only use the 5 pages you hand over, and must write the page number after every sentence.",
    why: "This is the G in RAG: Generation. On its own, a chat AI answers from memory, can make things up, and has never seen your documents. Giving it the right chunks and telling it to answer only from them makes the answer grounded: every sentence can be checked against its source.",
    youDo: ["Read the answer. Click a [1] tag to jump to the chunk it came from.", "Open \"What the model was actually sent\" to see the exact message the AI received."],
    behind: [
      "The backend builds a message (the prompt): rules for the AI, then the 5 chunks numbered [1] to [5], then your question.",
      "It sends that to OpenAI's chat model (gpt-4.1-mini).",
      "The answer comes back with [n] tags, which the website turns into clickable buttons.",
    ],
    lookFor: [
      "CITED vs NOT USED badges: which winning chunks the answer actually relied on.",
      "The Replay strip: the top chunk at every stage, from question to answer.",
      "Ask something your documents don't cover (\"Who won the 2022 World Cup?\"). A grounded answer should say the sources don't contain it.",
    ],
    words: [
      ["Prompt", "The full message sent to an AI model."],
      ["Grounded", "Based only on given sources, so it can be checked."],
      ["Hallucination", "When an AI states something confidently that isn't true or isn't in its sources."],
    ],
    code: [["backend/app/pipeline/answer.py", "the prompt and the call"], ["frontend/src/levels/HighScore.tsx", "the answer screen"]],
  },
];

const GLOSSARY: [string, string][] = [
  ["RAG", "Retrieval-Augmented Generation: first find the relevant pieces of your documents, then have an AI write an answer from only those pieces."],
  ["Frontend", "The part you see and click, running in your browser. Here: React, in frontend/src/."],
  ["Backend", "The program that does the work behind the scenes. Here: Python with FastAPI, in backend/app/."],
  ["Database", "Where data is stored permanently. Here: PostgreSQL, holding documents, chunks and their numbers."],
  ["API", "A set of web addresses a program answers, like /api/race. The frontend calls the backend's API, and the backend calls OpenAI's and TypeSafe's."],
  ["API key", "A secret password that lets our backend use OpenAI or Jev and bills your account. It lives in the .env file, never on screen."],
  ["Docker", "Runs each part (website, backend, database) in its own sealed box on your computer, so it works the same everywhere."],
  ["Model", "A trained AI program. We use three: one for embeddings, one reranker (Jev) and one chat model for answers."],
  ["Token", "A word piece. AI services count and charge by tokens."],
];

export function Guide() {
  const { guideAnchor, setLevel, cleared } = useStore();

  useEffect(() => {
    if (!guideAnchor) return;
    const el = document.getElementById(guideAnchor);
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  }, [guideAnchor]);

  return (
    <section className="guide p-answer" aria-labelledby="guide-title">
      <header className="level-header">
        <div className="pixel">START HERE</div>
        <h1 id="guide-title" className="level-title">How it works</h1>
        <p className="level-sub">
          A guide for complete beginners: what RAG is, how this website is put together, and what each of the six levels does.
          No coding knowledge needed.
        </p>
      </header>

      <nav className="guide-toc panel" aria-label="Guide contents">
        <span className="pixel muted">JUMP TO</span>
        <a href="#guide-idea">The big idea</a>
        <a href="#guide-site">How the website is built</a>
        {GUIDE.map((g) => {
          const lvl = LEVELS.find((l) => l.id === g.id)!;
          return <a key={g.id} href={`#guide-${g.id}`}>{lvl.n} · {lvl.tab}</a>;
        })}
        <a href="#guide-quest">5-minute quest</a>
        <a href="#guide-words">Word list</a>
      </nav>

      {/* ---------- The big idea ---------- */}
      <article id="guide-idea" className="panel guide-section">
        <h2 className="section-title">The big idea in 60 seconds</h2>
        <div className="guide-two">
          <div>
            <p><strong>The problem.</strong> Chat AIs like ChatGPT know a lot about the world, but they have never seen <em>your</em> documents:
              your company handbook, your notes, a PDF you downloaded. And you can't paste 500 pages into a chat every time you have a question.</p>
            <p><strong>The fix: RAG</strong> (Retrieval-Augmented Generation). Before the AI answers:</p>
            <ol className="guide-steps">
              <li><strong>Retrieve:</strong> find the few paragraphs in your documents that are about the question.</li>
              <li><strong>Augment:</strong> hand only those paragraphs to the AI, along with the question.</li>
              <li><strong>Generate:</strong> the AI writes an answer from those paragraphs, and says which one each sentence came from.</li>
            </ol>
          </div>
          <div className="analogy">
            <div className="pixel">THINK OF IT LIKE…</div>
            <p>A <strong>librarian and an expert</strong>. You ask a question. The librarian (retrieval) runs to the shelves and brings back the 5 most useful pages.
              The expert (the AI) reads only those 5 pages and answers, quoting the page numbers. The expert never answers from guesswork.</p>
          </div>
        </div>
        <h3 className="guide-h3">The six levels are the six steps of that journey</h3>
        <PipelineDiagram />
        <p className="muted" style={{ fontSize: 14 }}>
          Levels 1 to 3 <strong>prepare</strong> your documents once. Levels 4 to 6 happen <strong>every time</strong> you ask a question.
        </p>
      </article>

      {/* ---------- How the website is built ---------- */}
      <article id="guide-site" className="panel guide-section">
        <h2 className="section-title">How this website is built</h2>
        <p>
          This isn't one program but <strong>three</strong>, each running in its own Docker box on your computer, plus <strong>two outside services</strong> on the internet.
          A restaurant is a good comparison:
        </p>
        <SiteDiagram />
        <div className="guide-roles">
          <div><span className="badge p-vector">FRONTEND</span><p><strong>The dining room and menu.</strong> The page you're looking at, built with React. It shows things and sends your clicks to the kitchen. Code: <code>frontend/src/</code></p></div>
          <div><span className="badge p-bm25">BACKEND</span><p><strong>The kitchen.</strong> A Python program (FastAPI) that does all the real work: reading files, chopping, searching. One file per level in <code>backend/app/pipeline/</code></p></div>
          <div><span className="badge p-hybrid">DATABASE</span><p><strong>The pantry.</strong> PostgreSQL stores your documents, chunks and their embedding numbers, so nothing is lost when you close the browser.</p></div>
          <div><span className="badge p-referee">OUTSIDE SERVICES</span><p><strong>The suppliers.</strong> OpenAI (embeddings and answers) and TypeSafe Jev (the referee). They're reached over the internet using the secret API keys in <code>.env</code></p></div>
        </div>
        <h3 className="guide-h3">What happens when you press PRESS START</h3>
        <ol className="guide-steps">
          <li>Your browser sends your question to <code>/api/race</code>. That's an address on the backend, like ordering a dish by name.</li>
          <li>The backend searches the chunks three ways (asking OpenAI to turn your question into numbers along the way) and sends the three lists back.</li>
          <li>The browser then calls <code>/api/referee</code> with the top 20, and the backend asks Jev to grade them.</li>
          <li>Finally the browser calls <code>/api/answer</code> with the top 5, and the backend asks OpenAI to write the answer.</li>
          <li>Each reply is shown on its level's screen as it arrives. That's why the level tabs get a ✔ one after another.</li>
        </ol>
      </article>

      {/* ---------- Each level ---------- */}
      {GUIDE.map((g) => {
        const lvl = LEVELS.find((l) => l.id === g.id)!;
        return (
          <article key={g.id} id={`guide-${g.id}`} className={`panel guide-section guide-level ${g.cls}`}>
            <div className="row spread">
              <div>
                <div className="pixel" style={{ color: "var(--c)" }}>LEVEL {lvl.n} {cleared[g.id] ? "· CLEARED ✔" : ""}</div>
                <h2 className="guide-level-title">{g.icon} {lvl.tab}</h2>
              </div>
              <button className="btn secondary small" onClick={() => setLevel(g.id)}>Go to level {lvl.n} →</button>
            </div>
            <p className="guide-oneline">{g.oneLine}</p>
            <div className="analogy"><div className="pixel">THINK OF IT LIKE…</div><p>{g.analogy}</p></div>
            <h3 className="guide-h3">Why this step exists</h3>
            <p>{g.why}</p>
            <div className="guide-two">
              <div>
                <h3 className="guide-h3">👆 What you do</h3>
                <ul>{g.youDo.map((t) => <li key={t}>{t}</li>)}</ul>
                <h3 className="guide-h3">👀 What to look for</h3>
                <ul>{g.lookFor.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
              <div>
                <h3 className="guide-h3">⚙️ What happens behind the scenes</h3>
                <ol className="guide-steps">{g.behind.map((t) => <li key={t}>{t}</li>)}</ol>
              </div>
            </div>
            <div className="guide-two">
              <div>
                <h3 className="guide-h3">📖 Words to know</h3>
                <dl className="glossary">{g.words.map(([w, d]) => <div key={w}><dt>{w}</dt><dd>{d}</dd></div>)}</dl>
              </div>
              <div>
                <h3 className="guide-h3">💻 Where the code lives</h3>
                <ul className="code-list">{g.code.map(([f, d]) => <li key={f}><code>{f}</code> <span className="muted">{d}</span></li>)}</ul>
              </div>
            </div>
          </article>
        );
      })}

      {/* ---------- Quest ---------- */}
      <article id="guide-quest" className="panel guide-section p-hybrid">
        <h2 className="section-title">🎮 Your 5-minute quest</h2>
        <ol className="guide-steps">
          <li><strong>LEVEL 1:</strong> load <code>lighthouse-guide.pdf</code> and <code>keepers-handbook.docx</code> from the folder <code>backend/tests/fixtures/</code>.</li>
          <li><strong>LEVEL 2:</strong> set chunk size to 100 so these small files make a few chunks. Click a block to read one.</li>
          <li><strong>LEVEL 3:</strong> press Embed. Hover the dots.</li>
          <li><strong>LEVEL 4:</strong> ask <em>"How much does a climb ticket cost?"</em> and press START. Then try <em>"What happens during a storm?"</em></li>
          <li><strong>LEVEL 5:</strong> see whether the referee changed the order.</li>
          <li><strong>LEVEL 6:</strong> read the answer and click its [1] tag.</li>
        </ol>
        <button className="btn" onClick={() => setLevel("load")}>Start the quest at LEVEL 1 →</button>
      </article>

      {/* ---------- Glossary ---------- */}
      <article id="guide-words" className="panel guide-section">
        <h2 className="section-title">Word list</h2>
        <dl className="glossary">{GLOSSARY.map(([w, d]) => <div key={w}><dt>{w}</dt><dd>{d}</dd></div>)}</dl>
        <p className="muted" style={{ fontSize: 14, marginBottom: 0 }}>
          Every level also has a ❓ HOW IT WORKS drawer on the right with a short technical explanation and the real numbers from your run.
        </p>
      </article>
    </section>
  );
}

function PipelineDiagram() {
  const steps = [
    { n: 1, t: "LOAD", s: "files → text", c: "var(--neon-cyan)" },
    { n: 2, t: "CHOP", s: "text → chunks", c: "var(--neon-pink)" },
    { n: 3, t: "EMBED", s: "chunks → numbers", c: "var(--neon-violet)" },
    { n: 4, t: "RACE", s: "find the best", c: "var(--neon-lime)" },
    { n: 5, t: "REFEREE", s: "re-order them", c: "var(--neon-amber)" },
    { n: 6, t: "SCORE", s: "write the answer", c: "var(--neon-violet)" },
  ];
  return (
    <svg className="guide-diagram" viewBox="0 0 960 150" role="img" aria-label="The six levels in order: load, chop, embed, race, referee, high score">
      <defs>
        <marker id="g-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" style={{ fill: "var(--muted)" }} />
        </marker>
      </defs>
      <text x="230" y="18" textAnchor="middle" style={{ fill: "var(--muted)", fontFamily: "var(--font-pixel)", fontSize: 10 }}>ONCE, TO PREPARE</text>
      <text x="725" y="18" textAnchor="middle" style={{ fill: "var(--muted)", fontFamily: "var(--font-pixel)", fontSize: 10 }}>EVERY QUESTION</text>
      <line x1="482" y1="28" x2="482" y2="140" style={{ stroke: "var(--grid)", strokeDasharray: "4 4" }} />
      {steps.map((st, i) => {
        const x = 10 + i * 160 + (i >= 3 ? 10 : 0);
        return (
          <g key={st.n}>
            <rect x={x} y="40" width="130" height="80" rx="12" style={{ fill: "var(--panel-2)", stroke: st.c, strokeWidth: 2 }} />
            <text x={x + 65} y="66" textAnchor="middle" style={{ fill: st.c, fontFamily: "var(--font-pixel)", fontSize: 10 }}>LEVEL {st.n}</text>
            <text x={x + 65} y="88" textAnchor="middle" style={{ fill: "var(--text)", fontFamily: "var(--font-title)", fontSize: 15 }}>{st.t}</text>
            <text x={x + 65} y="108" textAnchor="middle" style={{ fill: "var(--muted)", fontFamily: "var(--font-body)", fontSize: 12 }}>{st.s}</text>
            {i < steps.length - 1 && <line x1={x + 133} y1="80" x2={x + 157 + (i === 2 ? 10 : 0)} y2="80" style={{ stroke: "var(--muted)", strokeWidth: 2 }} markerEnd="url(#g-arrow)" />}
          </g>
        );
      })}
    </svg>
  );
}

function SiteDiagram() {
  const box = (x: number, y: number, w: number, c: string, title: string, sub: string, icon: string) => (
    <g>
      <rect x={x} y={y} width={w} height="70" rx="12" style={{ fill: "var(--panel-2)", stroke: c, strokeWidth: 2 }} />
      <text x={x + w / 2} y={y + 30} textAnchor="middle" style={{ fill: "var(--text)", fontFamily: "var(--font-head)", fontWeight: 700, fontSize: 15 }}>{icon} {title}</text>
      <text x={x + w / 2} y={y + 52} textAnchor="middle" style={{ fill: "var(--muted)", fontFamily: "var(--font-body)", fontSize: 12 }}>{sub}</text>
    </g>
  );
  const arrow = (x1: number, y1: number, x2: number, y2: number, label: string, lx: number, ly: number) => (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: "var(--muted)", strokeWidth: 2 }} markerEnd="url(#s-arrow)" markerStart="url(#s-arrow)" />
      <text x={lx} y={ly} textAnchor="middle" style={{ fill: "var(--muted)", fontFamily: "var(--font-mono)", fontSize: 11 }}>{label}</text>
    </g>
  );
  return (
    <svg className="guide-diagram" viewBox="0 0 960 260" role="img"
      aria-label="Your browser talks to the backend, which talks to the database and to the outside services OpenAI and Jev">
      <defs>
        <marker id="s-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" style={{ fill: "var(--muted)" }} />
        </marker>
      </defs>
      <rect x="250" y="8" width="460" height="176" rx="16" style={{ fill: "none", stroke: "var(--grid)", strokeDasharray: "6 6" }} />
      <text x="480" y="28" textAnchor="middle" style={{ fill: "var(--muted)", fontFamily: "var(--font-pixel)", fontSize: 9 }}>YOUR COMPUTER · DOCKER</text>
      {box(10, 75, 200, "var(--neon-cyan)", "Your browser", "the page you see (React)", "🖥️")}
      {box(270, 75, 190, "var(--neon-pink)", "Backend", "Python · does the work", "⚙️")}
      {box(500, 75, 190, "var(--neon-lime)", "Database", "Postgres · stores chunks", "🗄️")}
      {box(750, 20, 200, "var(--neon-violet)", "OpenAI", "embeddings + answers", "☁️")}
      {box(750, 130, 200, "var(--neon-amber)", "TypeSafe Jev", "the referee", "☁️")}
      {arrow(212, 110, 268, 110, "/api/…", 240, 100)}
      {arrow(462, 110, 498, 110, "SQL", 480, 100)}
      <path d="M365,75 C365,40 600,55 748,55" style={{ fill: "none", stroke: "var(--muted)", strokeWidth: 2 }} markerEnd="url(#s-arrow)" />
      <path d="M365,145 C365,200 600,170 748,165" style={{ fill: "none", stroke: "var(--muted)", strokeWidth: 2 }} markerEnd="url(#s-arrow)" />
      <text x="600" y="215" textAnchor="middle" style={{ fill: "var(--muted)", fontFamily: "var(--font-mono)", fontSize: 11 }}>over the internet, with API keys from .env</text>
      <text x="110" y="175" textAnchor="middle" style={{ fill: "var(--muted)", fontFamily: "var(--font-body)", fontSize: 12 }}>127.0.0.1:4410</text>
    </svg>
  );
}
