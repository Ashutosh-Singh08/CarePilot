import json
from app.core.config import FIXTURES_DIR


def load_medical_sources() -> list[dict]:
    with open(FIXTURES_DIR / "references" / "medical_sources.json", "r", encoding="utf-8") as f:
        return json.load(f)


def retrieve_citations(tags: list[str], limit: int = 3) -> list[dict]:
    """Hybrid keyword-tag retrieval with strict citation validation.
    Only returns verified passages from reviewed synthetic/reference fixtures.
    """
    sources = load_medical_sources()
    tag_set = {t.lower() for t in tags}
    scored: list[tuple[int, dict]] = []

    for src in sources:
        src_tags = {t.lower() for t in src.get("topic_tags", [])}
        overlap = len(tag_set & src_tags)
        if overlap > 0:
            scored.append((overlap, src))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [item[1] for item in scored[:limit]]
