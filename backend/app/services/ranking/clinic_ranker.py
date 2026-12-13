from app.services.pricing.cost_estimator import estimate_clinic_cost


def bayesian_adjusted_rating(average_rating: float, review_count: int) -> float:
    """Bayesian-adjusted rating to prevent single-review clinics from dominating."""
    return (review_count * average_rating + 20 * 3.8) / (review_count + 20)


def _compatible_slots(clinic: dict, preferred_after_hour: int) -> list[dict]:
    return [s for s in clinic.get("slots", []) if int(s.get("hour", 0)) >= preferred_after_hour]


def _format_hour_12(hour: int) -> str:
    suffix = "PM" if hour >= 12 else "AM"
    h12 = hour % 12 or 12
    return f"{h12} {suffix}"


def filter_and_rank_clinics(
    clinics: list[dict],
    preferences: dict,
    required_specialty: str = "General Physician",
    sort_by: str = "best",
) -> dict:
    """Deterministic hard-filtering + explainable weighted ranking.
    Weights: 0.30 Cost + 0.25 Availability + 0.20 Proximity + 0.15 Quality + 0.10 Personal Fit.
    """
    max_budget_paise = int(preferences.get("max_budget_paise", 50000))
    preferred_after_hour = int(preferences.get("preferred_after_hour", 19))
    max_distance_km = float(preferences.get("max_distance_km", 3.0))
    preferred_lang = preferences.get("preferred_language", "en")
    preferred_mode = preferences.get("consultation_mode", "in_person")
    scheme_pref = preferences.get("scheme_preference")

    compatible: list[dict] = []
    ineligible: list[dict] = []
    blocking_counts: dict[str, int] = {
        "budget": 0,
        "hours": 0,
        "distance": 0,
        "language": 0,
        "mode": 0,
        "scheme": 0,
    }

    for clinic in clinics:
        cost = estimate_clinic_cost(clinic)
        reasons_blocked: list[str] = []

        # Specialty check
        specialties = clinic.get("specialties", [])
        if required_specialty and required_specialty not in specialties and "General Physician" not in specialties:
            reasons_blocked.append(f"Does not offer {required_specialty}")

        # Consultation mode check
        mode = clinic.get("consultation_mode", "in_person")
        if preferred_mode != "any" and mode != preferred_mode:
            reasons_blocked.append(f"Consultation mode is {mode} (requested {preferred_mode})")
            blocking_counts["mode"] += 1

        # Budget check (based on consultation + registration fee)
        clinic_direct_fee = cost["consultation_fee_paise"] + cost["registration_fee_paise"]
        if clinic_direct_fee > max_budget_paise:
            reasons_blocked.append(
                f"Fee ₹{clinic_direct_fee // 100} exceeds ₹{max_budget_paise // 100} budget"
            )
            blocking_counts["budget"] += 1

        # Distance check (online has 0 km)
        dist = float(clinic.get("distance_km", 0.0))
        if mode != "online" and dist > max_distance_km:
            reasons_blocked.append(f"{dist} km exceeds {max_distance_km} km limit")
            blocking_counts["distance"] += 1

        # Language check
        if preferred_lang not in clinic.get("languages", []):
            reasons_blocked.append(f"Language '{preferred_lang}' not listed")
            blocking_counts["language"] += 1

        # Preferred hours / slot availability check
        matching_slots = _compatible_slots(clinic, preferred_after_hour)
        if not matching_slots:
            reasons_blocked.append(
                f"Outside requested hours (no slots at/after {_format_hour_12(preferred_after_hour)})"
            )
            blocking_counts["hours"] += 1

        # Scheme check if requested
        if scheme_pref and scheme_pref not in clinic.get("schemes_accepted", []):
            reasons_blocked.append(f"Scheme '{scheme_pref}' not accepted")
            blocking_counts["scheme"] += 1

        if reasons_blocked:
            ineligible.append(
                {
                    **clinic,
                    "cost_breakdown": cost,
                    "status": "ineligible",
                    "blocking_reasons": reasons_blocked,
                }
            )
            continue

        # Compute normalized component scores [0, 1] with proportional weight redistribution
        cost_score = max(0.0, 1.0 - (clinic_direct_fee / max(max_budget_paise, 1)))
        earliest_slot = min(matching_slots, key=lambda s: int(s["hour"]))
        avail_score = max(0.0, 1.0 - ((int(earliest_slot["hour"]) - preferred_after_hour) / 6.0))
        avail_score = min(1.0, avail_score)
        prox_score = 1.0 if mode == "online" else max(0.0, 1.0 - (dist / max(max_distance_km, 0.1)))
        fit_score = 1.0 if preferred_lang in clinic.get("languages", []) else 0.5

        base_weights = {
            "cost": 0.30,
            "availability": 0.25,
            "proximity": 0.20,
            "quality": 0.15,
            "personal_fit": 0.10,
        }
        review_count = int(clinic.get("review_count", 0))
        avg_rating = clinic.get("average_rating")
        has_quality = review_count > 0 and avg_rating is not None

        if has_quality:
            adj_rating = bayesian_adjusted_rating(float(avg_rating), review_count)
            quality_score: float | None = min(1.0, max(0.0, (adj_rating - 1.0) / 4.0))
            active_weights = base_weights
        else:
            adj_rating = None
            quality_score = None
            remaining_sum = sum(v for k, v in base_weights.items() if k != "quality")
            active_weights = {
                k: (v / remaining_sum if k != "quality" else 0.0)
                for k, v in base_weights.items()
            }

        total_score = (
            active_weights["cost"] * cost_score
            + active_weights["availability"] * avail_score
            + active_weights["proximity"] * prox_score
            + (active_weights["quality"] * quality_score if quality_score is not None else 0.0)
            + active_weights["personal_fit"] * fit_score
        )

        # Human-readable recommendation reason
        reason_parts = []
        if clinic_direct_fee == 0:
            reason_parts.append("free consultation")
        else:
            reason_parts.append(f"₹{clinic_direct_fee // 100} fee is within your ₹{max_budget_paise // 100} budget")
        reason_parts.append(f"available at {earliest_slot['label']}")
        if mode == "online":
            reason_parts.append("online from home")
        else:
            reason_parts.append(f"only {dist} km away")

        compatible.append(
            {
                **clinic,
                "cost_breakdown": cost,
                "status": "compatible",
                "matching_slots": matching_slots,
                "next_available_slot": earliest_slot["label"],
                "earliest_slot_hour": int(earliest_slot["hour"]),
                "adjusted_rating": round(adj_rating, 2) if adj_rating is not None else None,
                "score": round(total_score, 4),
                "score_breakdown": {
                    "cost": round(cost_score, 2),
                    "availability": round(avail_score, 2),
                    "proximity": round(prox_score, 2),
                    "quality": round(quality_score, 2) if quality_score is not None else None,
                    "personal_fit": round(fit_score, 2),
                    "weights_used": {k: round(v, 3) for k, v in active_weights.items()},
                },
                "recommendation_reason": "Recommended because " + ", ".join(reason_parts) + ".",
            }
        )

    # Sorting
    if sort_by == "lowest_cost":
        compatible.sort(key=lambda c: (c["cost_breakdown"]["known_total_paise"], -c["score"]))
    elif sort_by == "nearest":
        compatible.sort(key=lambda c: (c["distance_km"], -c["score"]))
    elif sort_by == "earliest":
        compatible.sort(key=lambda c: (c["earliest_slot_hour"], -c["score"]))
    else:
        compatible.sort(key=lambda c: c["score"], reverse=True)

    # Also surface alternative mode options (e.g. online teleconsultation when user asked in_person)
    alternatives = [
        c for c in ineligible
        if len(c["blocking_reasons"]) == 1 and "Consultation mode" in c["blocking_reasons"][0]
        and (c["cost_breakdown"]["consultation_fee_paise"] <= max_budget_paise)
        and len(_compatible_slots(c, preferred_after_hour)) > 0
    ]

    blocking_summary = None
    if not compatible:
        top_blocker = max(blocking_counts.items(), key=lambda x: x[1])
        blocking_summary = (
            f"No clinics matched all constraints. Primary blocker: {top_blocker[0]}. "
            "You can relax your budget, timing, distance, or try an online teleconsultation."
        )

    return {
        "compatible_options": compatible,
        "alternative_options": alternatives,
        "ineligible_options": ineligible,
        "blocking_summary": blocking_summary,
    }
