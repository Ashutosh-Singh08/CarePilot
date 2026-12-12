def estimate_clinic_cost(clinic: dict) -> dict:
    """Deterministic paise-based cost breakdown.
    Never fabricates lab or medicine prices; explicitly labels excluded/unknown expenses.
    """
    consultation_paise = int(clinic.get("consultation_fee_paise", 0))
    registration_paise = int(clinic.get("registration_fee_paise", 0))
    travel_paise = clinic.get("estimated_travel_paise")
    known_travel_paise = int(travel_paise) if travel_paise is not None else 0

    known_total_paise = consultation_paise + registration_paise + known_travel_paise
    unknown_expenses = list(clinic.get("excluded_expenses", []))
    if travel_paise is None and clinic.get("consultation_mode") != "online":
        unknown_expenses.append("Estimated transportation cost (unknown)")

    return {
        "consultation_fee_paise": consultation_paise,
        "registration_fee_paise": registration_paise,
        "estimated_travel_paise": travel_paise,
        "known_total_paise": known_total_paise,
        "known_total_inr": round(known_total_paise / 100, 2),
        "unknown_or_excluded_expenses": unknown_expenses,
        "last_verified_date": clinic.get("last_verified_date", "2026-12-01"),
        "is_synthetic_estimate": clinic.get("is_synthetic", True),
    }
