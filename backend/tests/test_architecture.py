"""Architecture tests: the rules in simple-rag-architecture.md, section 5."""

import ast
import re
from pathlib import Path

APP = Path(__file__).resolve().parent.parent / "app"
FRONTEND = Path(__file__).resolve().parent.parent.parent / "frontend" / "src"


def _imports(path: Path) -> set[str]:
    names = set()
    for node in ast.walk(ast.parse(path.read_text())):
        if isinstance(node, ast.Import):
            names.update(a.name.split(".")[0] for a in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            names.add(node.module.split(".")[0])
    return names


def _modules():
    return [p for p in APP.rglob("*.py") if "__pycache__" not in p.parts]


def test_rule1_only_providers_call_outside():
    for path in _modules():
        if "providers" in path.parts:
            continue
        bad = _imports(path) & {"httpx", "requests", "openai", "urllib3", "aiohttp"}
        assert not bad, f"{path.name} imports {bad}; only providers/ may call outside services"


def test_rule2_only_config_reads_environment():
    for path in _modules():
        if path.name == "config.py":
            continue
        text = path.read_text()
        assert "os.environ" not in text and "getenv" not in text, f"{path.name} reads the environment"


def test_rule3_only_store_talks_to_database():
    for path in _modules():
        if "store" in path.parts:
            continue
        bad = _imports(path) & {"psycopg", "pgvector", "sqlalchemy"}
        assert not bad, f"{path.name} imports {bad}; only store/ may talk to the database"


def test_no_forbidden_frameworks():
    forbidden = {"torch", "sentence_transformers", "transformers", "langchain", "llama_index"}
    for path in _modules():
        assert not (_imports(path) & forbidden), path.name
    reqs = (APP.parent / "requirements.txt").read_text().lower()
    for name in ("torch", "sentence-transformers", "transformers", "langchain", "llama-index"):
        assert name not in reqs


def test_rule9_frontend_uses_tokens_only():
    if not FRONTEND.exists():
        return
    colour = re.compile(r"#[0-9a-fA-F]{3,8}\b|rgba?\(")
    for path in list(FRONTEND.rglob("*.tsx")) + [p for p in FRONTEND.rglob("*.css") if p.name != "tokens.css"]:
        for line in path.read_text().splitlines():
            if colour.search(line) and "&#" not in line:
                raise AssertionError(f"{path.name} hard-codes a colour: {line.strip()}")
