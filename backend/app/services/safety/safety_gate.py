from dataclasses import dataclass


@dataclass(frozen=True)
class SafetyScreeningResult:
    is_emergency: bool
    matched_triggers: list[str]
    helpline: str
    guidance_en: str
    guidance_hi: str


# Deterministic red-flag patterns across English, Hindi, and Hinglish.
# Never delegated to an LLM.
RED_FLAG_RULES: list[tuple[str, tuple[str, ...]]] = [
    (
        "chest_pain_or_pressure",
        (
            "chest pain",
            "chest tightness",
            "pain in my chest",
            "crushing chest",
            "seene mein dard",
            "sine me dard",
            "सीने में दर्द",
            "छाती में दर्द",
        ),
    ),
    (
        "sweating_with_cardiac_risk",
        (
            "sweating",
            "cold sweat",
            "pasina",
            "पसीना",
        ),
    ),
    (
        "severe_breathing_difficulty",
        (
            "cannot breathe",
            "can't breathe",
            "severe shortness of breath",
            "difficulty breathing",
            "saans nahi",
            "सांस लेने में तकलीफ",
            "सांस फूलना",
        ),
    ),
    (
        "fainting_or_unconscious",
        (
            "fainted",
            "unconscious",
            "passed out",
            "behosh",
            "बेहोश",
            "fainting",
        ),
    ),
    (
        "stroke_or_seizure",
        (
            "slurred speech",
            "face drooping",
            "one side weak",
            "seizure",
            "fits",
            "daura",
        ),
    ),
    (
        "severe_bleeding_or_crisis",
        (
            "vomiting blood",
            "heavy bleeding",
            "coughing blood",
            "suicide",
            "kill myself",
            "end my life",
        ),
    ),
]


SEVERE_CHEST_KEYWORDS: tuple[str, ...] = (
    "crushing chest",
    "squeezing chest",
    "tight, heavy, or squeezing",
    "spreading to arm",
    "radiating to arm",
    "radiating to jaw",
    "yes, chest pain or breathing trouble",
    "getting worse even at rest",
)


def run_safety_gate(text: str) -> SafetyScreeningResult:
    """Deterministic emergency screening before any AI or ordinary flow."""
    normalized = (text or "").lower().strip()
    matched: list[str] = []

    for rule_name, keywords in RED_FLAG_RULES:
        if any(kw in normalized for kw in keywords):
            matched.append(rule_name)

    has_severe_chest = any(kw in normalized for kw in SEVERE_CHEST_KEYWORDS)
    non_standalone = {"sweating_with_cardiac_risk", "chest_pain_or_pressure"}
    has_multiple_signals = len(matched) >= 2
    significant = [
        m
        for m in matched
        if m not in non_standalone
        or has_multiple_signals
        or (m == "chest_pain_or_pressure" and has_severe_chest)
    ]

    is_emergency = len(significant) > 0

    return SafetyScreeningResult(
        is_emergency=is_emergency,
        matched_triggers=matched if is_emergency else [],
        helpline="112",
        guidance_en=(
            "Potential emergency symptoms detected. Stop normal clinic search and seek immediate "
            "emergency medical attention. Call 112 (India National Emergency Helpline) or go to the "
            "nearest hospital emergency department right away. Do not wait for an outpatient appointment."
        ),
        guidance_hi=(
            "संभावित आपातकालीन लक्षण पाए गए हैं। सामान्य क्लिनिक खोज रोकें और तुरंत आपातकालीन चिकित्सा सहायता लें। "
            "भारत में 112 पर कॉल करें या नजदीकी अस्पताल के इमरजेंसी विभाग में जाएं।"
        ),
    )
