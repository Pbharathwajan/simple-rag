## Loading: from file to text

A language model cannot read a PDF or a Word file directly. It reads **text**. So the first step pulls the
plain text out of each file and remembers **where** each part came from:

- **PDF**: text page by page, with `pypdf`. A page that is only a picture (a scan) has no text layer, so we say so instead of guessing.
- **DOCX**: paragraphs with `python-docx`, grouped under their headings.
- **Markdown**: grouped under `#` headings.
- **TXT**: read as it is.

That "where" (page 2, § Pricing) travels with every chunk, so the final answer can point back to its source.
