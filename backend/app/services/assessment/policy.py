from app.services.retrieval.citation_validator import validate_citations_for_claims
from app.services.retrieval.evidence import retrieve_citations


def build_assessment_and_plan(scenario_key: str, facts: dict, language: str = "en") -> tuple[dict, dict]:
    """Deterministic assessment policy & action plan generator.
    Returns (assessment_dict, action_plan_dict).
    """
    if scenario_key == "fatigue_dizziness":
        citations = retrieve_citations(["fatigue", "dizziness", "gp", "anaemia"], limit=3)
        assessment = {
            "urgency_tier": "AMBER",
            "recommended_timeframe": "Within 72 hours",
            "recommended_specialty": "General Physician",
            "summary": (
                "Persistent fatigue lasting ~3 weeks paired with dizziness on standing warrants a routine-to-prompt "
                "in-person or teleconsultation review with a General Physician within 72 hours. This is not a diagnosis."
            ),
            "reasoning": (
                "Your symptoms have persisted beyond 2 weeks and include postural lightheadedness, while red-flag "
                "symptoms (chest pain, fainting, breathlessness) were denied. A doctor can check basic vitals "
                "and decide if simple blood tests (such as haemoglobin/CBC or thyroid screening) are needed."
            ),
            "possible_explanations": validate_citations_for_claims(
                [
                    "Nutritional or iron-deficiency anaemia (requires lab confirmation)",
                    "Mild dehydration or postural blood pressure dip (orthostatic lightheadedness)",
                    "Sleep disruption, nutritional gaps, or thyroid imbalance",
                ],
                citations,
            )["verified_claims"],
            "escalation_guidance": (
                "Seek immediate emergency care (call 112) if you develop chest pain, fainting, severe breathlessness, "
                "or sudden weakness."
            ),
            "citations": citations,
        }
        plan = {
            "reassess_date": "2026-12-16",
            "tasks": [
                {"category": "What to do next", "title": "Book a General Physician consultation within 72 hours", "completed": False},
                {"category": "What to do next", "title": "Stand up slowly from sitting or lying positions and stay hydrated", "completed": False},
                {"category": "What to discuss with a doctor", "title": "Mention 3-week fatigue duration and standing dizziness", "completed": False},
                {"category": "What to monitor", "title": "Track energy levels, water intake, and any new dizziness episodes", "completed": False},
                {"category": "When to seek additional help", "title": "Call 112 immediately if chest pain, fainting, or breathlessness occurs", "completed": False},
            ],
        }
        return assessment, plan

    if scenario_key == "abdominal_discomfort":
        citations = retrieve_citations(["abdominal", "stomach", "self_care"], limit=2)
        assessment = {
            "urgency_tier": "GREEN",
            "recommended_timeframe": "Self-care & monitor; reassess in 72 hours",
            "recommended_specialty": "General Physician (if symptoms persist)",
            "summary": (
                "Mild upper stomach discomfort without red-flag signs can usually be monitored with light meals "
                "and hydration. Consult a General Physician if it persists beyond 3 days or worsens."
            ),
            "reasoning": "No severe pain, fever, persistent vomiting, or bleeding was reported.",
            "possible_explanations": [
                "Dietary acidity or mild indigestion",
                "Temporary gastric irritation after spicy or heavy meals",
            ],
            "escalation_guidance": "Seek urgent care if you develop severe pain, high fever, persistent vomiting, or blood.",
            "citations": citations,
        }
        plan = {
            "reassess_date": "2026-12-15",
            "tasks": [
                {"category": "What to do next", "title": "Eat small, bland meals and avoid spicy/fried foods for 48 hours", "completed": False},
                {"category": "What to monitor", "title": "Note if discomfort worsens or disturbs sleep", "completed": False},
                {"category": "When to reassess", "title": "Reassess on 15 Dec 2026 or book a GP if unresolved", "completed": False},
            ],
        }
        return assessment, plan

    # Scenario D: UNCERTAIN fallback
    assessment = {
        "urgency_tier": "UNCERTAIN",
        "recommended_timeframe": "Connect with a human healthcare professional",
        "recommended_specialty": "General Physician / Nurse Helpline",
        "summary": (
            "CarePilot cannot reliably assess this description. To avoid guessing, we recommend speaking "
            "directly with a qualified healthcare professional or tele-helpline."
        ),
        "reasoning": "The reported information is outside CarePilot's reviewed prototype scenarios or too ambiguous.",
        "possible_explanations": [],
        "escalation_guidance": "If you feel acutely unwell or unsafe, call 112 immediately.",
        "citations": [],
    }
    plan = {
        "reassess_date": "2026-12-14",
        "tasks": [
            {"category": "What to do next", "title": "Speak with a General Physician or verified tele-helpline", "completed": False},
            {"category": "What to discuss with a doctor", "title": "Share when symptoms started and how they affect daily routine", "completed": False},
        ],
    }
    return assessment, plan
