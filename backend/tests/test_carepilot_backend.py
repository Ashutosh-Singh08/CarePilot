import json
import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import FIXTURES_DIR
from app.core.database import AsyncSessionLocal, Base, engine
from app.main import app
from app.repositories.seed import seed_initial_data
from app.services.followup.engine import evaluate_follow_up
from app.services.pricing.cost_estimator import estimate_clinic_cost
from app.services.ranking.clinic_ranker import bayesian_adjusted_rating, filter_and_rank_clinics
from app.services.retrieval.citation_validator import validate_citations_for_claims
from app.services.safety.safety_gate import run_safety_gate


def test_safety_gate_red_flags():
    res_en = run_safety_gate("I have sudden chest pain with sweating for 20 minutes")
    assert res_en.is_emergency is True
    assert res_en.helpline == "112"

    res_hi = run_safety_gate("Mujhe seene mein dard aur pasina aa raha hai")
    assert res_hi.is_emergency is True

    res_normal = run_safety_gate("I have been feeling tired for three weeks and dizzy when standing up")
    assert res_normal.is_emergency is False


def test_bayesian_rating_and_scenario_a_ranking():
    # Clinic with 4 reviews of 4.9 should be pulled toward 3.8 prior
    low_count = bayesian_adjusted_rating(4.9, 4)
    high_count = bayesian_adjusted_rating(4.6, 142)
    assert high_count > low_count

    with open(FIXTURES_DIR / "clinics" / "clinics.json", "r", encoding="utf-8") as f:
        clinics = json.load(f)

    prefs = {
        "max_budget_paise": 50000,
        "preferred_after_hour": 19,
        "max_distance_km": 3.0,
        "preferred_language": "en",
        "consultation_mode": "in_person",
    }
    ranked = filter_and_rank_clinics(clinics, prefs, "General Physician", sort_by="best")
    compatible_slugs = [c["slug"] for c in ranked["compatible_options"]]
    assert "aarogya-sandhya-clinic" in compatible_slugs
    # Jan Swasthya PHC is morning only -> must be ineligible
    ineligible_slugs = [c["slug"] for c in ranked["ineligible_options"]]
    assert "jan-swasthya-phc" in ineligible_slugs
    # CareConnect TeleHealth is online -> surfaced as alternative mode
    alt_slugs = [c["slug"] for c in ranked["alternative_options"]]
    assert "careconnect-telehealth" in alt_slugs


def test_cost_estimator_paise_and_unknowns():
    clinic = {
        "consultation_fee_paise": 30000,
        "registration_fee_paise": 0,
        "estimated_travel_paise": 4000,
        "excluded_expenses": ["Blood tests"],
        "consultation_mode": "in_person",
        "is_synthetic": True,
        "last_verified_date": "2026-12-05",
    }
    cost = estimate_clinic_cost(clinic)
    assert cost["known_total_paise"] == 34000
    assert cost["known_total_inr"] == 340.0
    assert "Blood tests" in cost["unknown_or_excluded_expenses"]


def test_follow_up_barrier_replanning():
    res = evaluate_follow_up("missed", "no_time")
    assert res["next_action"] == "search_different_hours"
    assert res["requires_resafety"] is False

    res_changed = evaluate_follow_up("symptoms_changed", None)
    assert res_changed["requires_resafety"] is True


@pytest.mark.asyncio
async def test_end_to_end_api_flows():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as db:
        await seed_initial_data(db)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Health
        h = await client.get("/api/v1/health")
        assert h.status_code == 200
        assert h.json()["status"] == "ok"

        # Scenario A: Create session & run intake + 4 adaptive questions
        s_res = await client.post("/api/v1/sessions", json={"language": "en"})
        assert s_res.status_code == 200
        session_id = s_res.json()["id"]

        t0 = await client.post(
            f"/api/v1/sessions/{session_id}/turns",
            json={"message": "I have been feeling extremely tired for the last three weeks and occasionally feel dizzy when I stand up."},
        )
        assert t0.status_code == 200
        assert t0.json()["is_emergency"] is False
        q = t0.json()["next_question"]
        assert q is not None

        answers = ["No, none of these", "When standing up quickly", "Poor sleep / high workload", "No regular medicines"]
        last_turn = None
        for ans in answers:
            resp = await client.post(
                f"/api/v1/sessions/{session_id}/turns",
                json={"message": ans, "question_id": q["id"]},
            )
            assert resp.status_code == 200
            last_turn = resp.json()
            q = last_turn.get("next_question")

        assert last_turn["assessment_ready"] is True
        assert last_turn["assessment"]["urgency_tier"] == "AMBER"
        assert len(last_turn["assessment"]["citations"]) >= 1

        # Set preferences & get ranked options
        pref_res = await client.put(
            f"/api/v1/sessions/{session_id}/preferences",
            json={
                "max_budget_paise": 50000,
                "preferred_after_hour": 19,
                "preferred_date": "2026-12-13",
                "max_distance_km": 3.0,
                "preferred_language": "en",
                "consultation_mode": "in_person",
                "location_label": "Indiranagar, Bengaluru",
            },
        )
        assert pref_res.status_code == 200

        opt_res = await client.get(f"/api/v1/sessions/{session_id}/options")
        assert opt_res.status_code == 200
        compatible = opt_res.json()["compatible_options"]
        assert len(compatible) >= 1
        top_clinic = compatible[0]

        # Plan visit & schedule reminder
        plan_res = await client.post(
            f"/api/v1/sessions/{session_id}/plans",
            json={
                "clinic_id": top_clinic["id"],
                "scheduled_date": "2026-12-13",
                "scheduled_time": top_clinic["next_available_slot"],
            },
        )
        assert plan_res.status_code == 200
        plan_id = plan_res.json()["id"]

        rem_res = await client.post(
            f"/api/v1/plans/{plan_id}/reminders",
            json={"channel": "in_app", "scheduled_for": "2026-12-13T17:30:00+05:30"},
        )
        assert rem_res.status_code == 200

        # Doctor handoff
        handoff_res = await client.get(f"/api/v1/sessions/{session_id}/handoff")
        assert handoff_res.status_code == 200
        assert "PATIENT-REPORTED" in handoff_res.json()["header_disclaimer"]

        # Scenario C: Missed visit -> cancels old reminder & reschedules
        out_res = await client.post(
            f"/api/v1/plans/{plan_id}/outcomes",
            json={"outcome_status": "missed", "barrier_reason": "no_time", "details": "Working hours changed"},
        )
        assert out_res.status_code == 200
        assert out_res.json()["visit_status"] == "Missed"

        plan_check = await client.get(f"/api/v1/plans/{plan_id}")
        assert plan_check.json()["reminders"][0]["status"] == "Cancelled"

        # Scenario B: Emergency blocks clinic recommendations
        em_session = (await client.post("/api/v1/sessions", json={"language": "en"})).json()["id"]
        em_turn = await client.post(
            f"/api/v1/sessions/{em_session}/turns",
            json={"message": "I have sudden chest pain with sweating"},
        )
        assert em_turn.json()["is_emergency"] is True
        assert em_turn.json()["helpline"] == "112"

        blocked = await client.get(f"/api/v1/sessions/{em_session}/options")
        assert blocked.status_code == 403

        # Idempotency-Key replay on POST /sessions
        idem_headers = {"Idempotency-Key": "test-idem-key-123"}
        r1 = await client.post("/api/v1/sessions", json={"language": "en"}, headers=idem_headers)
        r2 = await client.post("/api/v1/sessions", json={"language": "en"}, headers=idem_headers)
        assert r1.status_code == 200 and r2.status_code == 200
        assert r1.json()["id"] == r2.json()["id"]
        assert r2.headers.get("X-Idempotent-Replay") == "true"

        # Consent withdraw & grant
        cw = await client.post("/api/v1/consent/withdraw?purge_data=false")
        assert cw.status_code == 200 and cw.json()["consent_granted"] is False
        cg = await client.post("/api/v1/consent/grant")
        assert cg.status_code == 200 and cg.json()["consent_granted"] is True

        # Reminder worker dispatch via demo/advance-time
        adv = await client.post("/api/v1/demo/advance-time?hours=24")
        assert adv.status_code == 200
        assert "reminders_dispatched" in adv.json()


def test_weight_redistribution_and_citation_validator():
    clinic_no_reviews = [
        {
            "id": "c1",
            "slug": "no-reviews",
            "name": "New Clinic",
            "facility_type": "private_clinic",
            "professional_type": "GP",
            "specialties": ["General Physician"],
            "consultation_mode": "in_person",
            "consultation_fee_paise": 20000,
            "registration_fee_paise": 0,
            "estimated_travel_paise": 2000,
            "excluded_expenses": [],
            "distance_km": 1.0,
            "area": "Test",
            "address": "Test",
            "open_hour": 18,
            "close_hour": 22,
            "hours_label": "6-10 PM",
            "slots": [{"label": "7:00 PM", "hour": 19}],
            "languages": ["en"],
            "average_rating": None,
            "review_count": 0,
            "schemes_accepted": [],
            "is_synthetic": True,
            "last_verified_date": "2026-12-01",
        }
    ]
    prefs = {
        "max_budget_paise": 50000,
        "preferred_after_hour": 19,
        "max_distance_km": 3.0,
        "preferred_language": "en",
        "consultation_mode": "in_person",
    }
    res = filter_and_rank_clinics(clinic_no_reviews, prefs)
    weights = res["compatible_options"][0]["score_breakdown"]["weights_used"]
    assert weights["quality"] == 0.0
    assert abs(sum(weights.values()) - 1.0) < 0.01

    val = validate_citations_for_claims(
        ["Anaemia can cause persistent fatigue", "Unicorns cure everything"],
        [{"title": "Anaemia Guide", "passage_text": "Persistent fatigue is common in anaemia.", "topic_tags": ["fatigue", "anaemia"]}],
    )
    assert len(val["verified_claims"]) == 1
    assert val["suppressed_count"] == 1

