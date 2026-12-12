import json
from app.core.config import FIXTURES_DIR


def _load_cases() -> dict:
    with open(FIXTURES_DIR / "synthetic_cases" / "cases.json", "r", encoding="utf-8") as f:
        return json.load(f)


def detect_scenario_key(text: str, current_key: str | None = None) -> str:
    if current_key:
        return current_key
    lower = (text or "").lower()
    if any(k in lower for k in ("chest", "sweat", "seene", "सीने")):
        return "chest_pain_emergency"
    if any(k in lower for k in ("tired", "fatigue", "dizzy", "thakan", "chakkar", "थकान", "चक्कर")):
        return "fatigue_dizziness"
    if any(k in lower for k in ("stomach", "abdominal", "acidity", "bloating", "pet", "पेट")):
        return "abdominal_discomfort"
    return "unsupported_ambiguous"


def get_next_question(scenario_key: str, asked_count: int, language: str = "en") -> dict | None:
    """Returns the next adaptive question (max 6-8), or None when intake is ready for assessment."""
    if scenario_key in ("chest_pain_emergency", "unsupported_ambiguous"):
        return None

    data = _load_cases()
    for sc in data.get("scenarios", []):
        if sc["key"] == scenario_key:
            questions = sc.get("questions", [])
            if asked_count < len(questions) and asked_count < 7:
                q = questions[asked_count]
                return {
                    "id": q["id"],
                    "text": q["question_hi"] if language == "hi" else q["question_en"],
                    "quick_replies": q.get("quick_replies", ["Not sure"]),
                }
    return None
