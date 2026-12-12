import re
from app.schemas.api_schemas import StructuredFacts


def extract_facts_from_text(text: str, existing: dict | None = None, question_id: str | None = None) -> dict:
    """Deterministic + pattern-based structured symptom extractor.
    Never treats missing information as a negative finding.
    Supports English, Hindi, and Hinglish inputs.
    """
    facts = StructuredFacts(**(existing or {}))
    lower = (text or "").lower().strip()

    # Symptom detection
    symptom_map = {
        "Fatigue / extreme tiredness": ("tired", "fatigue", "exhausted", "weakness", "thakan", "कमजोरी", "थकान"),
        "Dizziness on standing": ("dizzy", "dizziness", "lightheaded", "chakkar", "चक्कर"),
        "Chest pain / tightness": ("chest pain", "chest tightness", "seene mein dard", "सीने में दर्द"),
        "Sweating": ("sweating", "cold sweat", "pasina", "पसीना"),
        "Upper abdominal burning / bloating": ("stomach", "abdominal", "acidity", "bloating", "pet", "पेट"),
    }
    for label, keywords in symptom_map.items():
        if any(k in lower for k in keywords) and label not in facts.symptoms:
            facts.symptoms.append(label)

    # Duration detection
    duration_match = re.search(r"(\d+|one|two|three|four|teen|do)\s+(day|days|week|weeks|hafte|din|month|months|minute|minutes)", lower)
    if duration_match and not facts.duration:
        facts.duration = duration_match.group(0)
    elif ("three weeks" in lower or "3 weeks" in lower or "3 hafte" in lower) and not facts.duration:
        facts.duration = "3 weeks"
    elif "yesterday" in lower and not facts.duration:
        facts.duration = "Since yesterday"

    # Onset & frequency
    if "stand up" in lower or "standing" in lower or "khade hone" in lower:
        if "Triggered when standing up" not in facts.modifiers:
            facts.modifiers.append("Triggered when standing up")
        if not facts.onset:
            facts.onset = "Gradual (noticed over recent weeks)"
    if "occasionally" in lower or "sometimes" in lower or "kabhi kabhi" in lower:
        facts.frequency = "Intermittent / occasional"
    elif "constant" in lower or "extremely" in lower or "bahut" in lower:
        facts.frequency = facts.frequency or "Persistent daily"

    if "extremely" in lower or "severe" in lower or "bahut" in lower:
        facts.severity = facts.severity or "Moderate to high impact on daily energy"
    elif "mild" in lower:
        facts.severity = facts.severity or "Mild"

    # Question-specific structured updates
    if question_id == "q_red_flags":
        if "no" in lower or "none" in lower or "nahi" in lower:
            for neg in ["Chest pain", "Shortness of breath", "Fainting", "Black/tarry stools"]:
                if neg not in facts.explicit_negatives:
                    facts.explicit_negatives.append(neg)
    elif question_id == "q_abdo_red":
        if "no" in lower or "none" in lower:
            for neg in ["Severe sharp pain", "High fever", "Persistent vomiting", "GI bleeding"]:
                if neg not in facts.explicit_negatives:
                    facts.explicit_negatives.append(neg)
    elif question_id == "q_hydration_meals":
        if "not sure" in lower:
            if "Trigger pattern (meals/hydration)" not in facts.unknowns:
                facts.unknowns.append("Trigger pattern (meals/hydration)")
        elif text not in facts.modifiers:
            facts.modifiers.append(text)
    elif question_id == "q_sleep_stress":
        if "not sure" in lower:
            if "Associated sleep/skin changes" not in facts.unknowns:
                facts.unknowns.append("Associated sleep/skin changes")
        elif "none" in lower:
            if "Weight loss / heavy bleeding" not in facts.explicit_negatives:
                facts.explicit_negatives.append("Weight loss / heavy bleeding")
        elif text not in facts.associated_symptoms:
            facts.associated_symptoms.append(text)
    elif question_id == "q_meds":
        if "not sure" in lower:
            if "Current medications" not in facts.unknowns:
                facts.unknowns.append("Current medications")
        elif "no regular" in lower:
            facts.medications = ["None reported"]
        elif text not in facts.medications:
            facts.medications.append(text)
    elif question_id == "q_abdo_trigger":
        if "not sure" not in lower and text not in facts.modifiers:
            facts.modifiers.append(text)

    return facts.model_dump()
