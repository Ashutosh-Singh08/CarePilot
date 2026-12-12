def evaluate_follow_up(outcome_status: str, barrier_reason: str | None) -> dict:
    """Closed-loop barrier diagnosis & replanning recommendation."""
    if outcome_status == "attended":
        return {
            "next_action": "record_outcome",
            "message": "Glad you visited the doctor! Your outcome has been recorded in your Symptom Timeline.",
            "suggested_preference_updates": {},
            "requires_resafety": False,
        }

    if outcome_status == "symptoms_changed":
        return {
            "next_action": "return_to_safety_screening",
            "message": "Because your symptoms changed, CarePilot will run a fresh safety screening first.",
            "suggested_preference_updates": {},
            "requires_resafety": True,
        }

    # Missed or reschedule
    barrier_map = {
        "too_expensive": {
            "next_action": "search_lower_cost",
            "message": "We understand cost was a barrier. Let's filter for ₹0 government clinics or subsidised options.",
            "suggested_preference_updates": {"max_budget_paise": 20000},
        },
        "no_time": {
            "next_action": "search_different_hours",
            "message": "Work hours changed? Let's update your preferred availability or show evening/online options.",
            "suggested_preference_updates": {"preferred_after_hour": 20, "consultation_mode": "any"},
        },
        "transportation": {
            "next_action": "search_closer_or_online",
            "message": "Let's find clinics within 1.5 km or switch to an online teleconsultation from home.",
            "suggested_preference_updates": {"max_distance_km": 1.5, "consultation_mode": "any"},
        },
        "clinic_unavailable": {
            "next_action": "search_alternative_clinic",
            "message": "Let's show the next highest-ranked compatible clinic with open slots.",
            "suggested_preference_updates": {},
        },
        "fear_anxiety": {
            "next_action": "offer_teleconsult_or_handoff",
            "message": "It's normal to feel anxious. You can start with a private online consultation and bring your Doctor Handoff PDF.",
            "suggested_preference_updates": {"consultation_mode": "online"},
        },
        "forgot": {
            "next_action": "reschedule_with_earlier_reminder",
            "message": "No problem—let's pick a new slot and add a calendar + 2-hour advance reminder.",
            "suggested_preference_updates": {},
        },
    }

    plan = barrier_map.get(
        barrier_reason or "other",
        {
            "next_action": "reschedule",
            "message": "Let's adjust your preferences and find a convenient new time.",
            "suggested_preference_updates": {},
        },
    )
    return {**plan, "requires_resafety": False}
