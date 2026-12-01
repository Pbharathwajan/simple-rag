// A very small Markdown renderer for the "how it works" texts: headings, paragraphs, lists, **bold**, *italic*, `code`.

import type { ReactNode } from "react";

function inline(text: string, keyBase: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|_[^_]+_)/g);
  return parts.map((p, i) => {
    const key = `${keyBase}-${i}`;
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={key}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`")) return <code key={key}>{p.slice(1, -1)}</code>;
    if ((p.startsWith("*") && p.endsWith("*")) || (p.startsWith("_") && p.endsWith("_"))) return <em key={key}>{p.slice(1, -1)}</em>;
    return p;
  });
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.trim().split(/\n\s*\n/);
  return (
    <>
      {blocks.map((block, b) => {
        const lines = block.split("\n");
        if (/^#{1,6}\s/.test(lines[0])) return <h2 key={b}>{inline(lines[0].replace(/^#+\s/, ""), `h${b}`)}</h2>;
        if (lines.every((l) => /^\s*[-*]\s/.test(l)))
          return <ul key={b}>{lines.map((l, i) => <li key={i}>{inline(l.replace(/^\s*[-*]\s/, ""), `u${b}${i}`)}</li>)}</ul>;
        if (lines.every((l) => /^\s*\d+\.\s/.test(l)))
          return <ol key={b} start={Number(lines[0].match(/\d+/)![0])}>{lines.map((l, i) => <li key={i}>{inline(l.replace(/^\s*\d+\.\s/, ""), `o${b}${i}`)}</li>)}</ol>;
        return <p key={b}>{inline(lines.join(" "), `p${b}`)}</p>;
      })}
    </>
  );
}
