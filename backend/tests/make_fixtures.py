"""Write the test fixtures: a 2-page PDF, a DOCX, an MD and a TXT about one invented subject,
the Lumen Bay Lighthouse Cooperative. Run: python -m tests.make_fixtures
"""

from pathlib import Path

from docx import Document

HERE = Path(__file__).parent / "fixtures"

PDF_PAGES = [
    [
        "Lumen Bay Lighthouse Cooperative - Visitor Guide",
        "The Lumen Bay lighthouse was built in 1887 from granite quarried on Gull Island.",
        "The tower is 42 metres tall and has 219 steps to the lantern room.",
        "Guided climbs start every hour from 10:00 to 16:00, April to October.",
    ],
    [
        "Tickets and membership",
        "A climb ticket costs 12 euros for adults and 6 euros for children under 14.",
        "Cooperative members climb for free. Annual membership costs 40 euros.",
        "The lantern uses a second-order Fresnel lens, visible for 22 nautical miles.",
    ],
]


def _pdf(pages: list[list[str]]) -> bytes:
    """A minimal PDF with a real text layer, written by hand (no PDF library needed)."""
    objects: list[bytes] = []
    kids = " ".join(f"{3 + i * 2} 0 R" for i in range(len(pages)))
    objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    objects.append(f"<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>".encode())
    font_id = 3 + len(pages) * 2
    for i, lines in enumerate(pages):
        content_id = 4 + i * 2
        objects.append(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents {content_id} 0 R "
            f"/Resources << /Font << /F1 {font_id} 0 R >> >> >>".encode()
        )
        ops = ["BT", "/F1 12 Tf", "16 TL", "72 720 Td"]
        for line in lines:
            safe = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
            ops.append(f"({safe}) Tj T*")
        ops.append("ET")
        stream = "\n".join(ops).encode()
        objects.append(b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream")
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")

    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += f"{number} 0 obj\n".encode() + body + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode()
    for off in offsets:
        out += f"{off:010d} 00000 n \n".encode()
    out += f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    return bytes(out)


def main() -> None:
    HERE.mkdir(exist_ok=True)
    (HERE / "lighthouse-guide.pdf").write_bytes(_pdf(PDF_PAGES))

    doc = Document()
    doc.add_heading("Keeper's Handbook", level=1)
    doc.add_heading("Daily duties", level=2)
    doc.add_paragraph("The keeper lights the lamp thirty minutes before sunset and logs the weather every four hours.")
    doc.add_paragraph("The Fresnel lens is cleaned each morning with a soft linen cloth and alcohol.")
    doc.add_heading("Storm procedure", level=2)
    doc.add_paragraph("When wind exceeds 60 knots, the keeper closes the gallery door and sounds the fog horn every 30 seconds.")
    doc.add_paragraph("Visitors are never allowed on the gallery during a storm.")
    doc.save(HERE / "keepers-handbook.docx")

    (HERE / "history.md").write_text(
        "# History of Lumen Bay\n\n## The wreck of the Marigold\n\n"
        "In 1884 the cargo ship Marigold sank on the Lumen Bay reef with the loss of 31 sailors. "
        "The disaster led the harbour board to fund the lighthouse.\n\n"
        "## Automation\n\nThe light was automated in 1979, and the last keeper, Ada Brennan, retired in 1981.\n"
    )
    (HERE / "faq.txt").write_text(
        "Is the lighthouse accessible by wheelchair? The ground-floor museum is, but the tower stairs are not.\n"
        "Can I bring my dog? Dogs are welcome in the grounds but not inside the tower.\n"
        "Where do I park? The car park on Harbour Road is free for cooperative members.\n"
    )
    print("fixtures written to", HERE)


if __name__ == "__main__":
    main()
