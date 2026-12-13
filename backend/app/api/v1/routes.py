from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import PlainTextResponse
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.db_models import (
    ActionPlan,
    ActionPlanTask,
    Assessment,
    AuditEvent,
    Clinic,
    ConsentRecord,
    ConversationTurn,
    DemoState,
    FollowUpResponse,
    NavigationSession,
    ReminderJob,
    User,
    UserPreference,
    VisitPlan,
)
from app.repositories.seed import DEMO_USER_ID, seed_initial_data
from app.schemas.api_schemas import (
    FactsPatchRequest,
    FollowUpOutcomeRequest,
    PreferencesPutRequest,
    ReminderCreateRequest,
    RescheduleRequest,
    SessionCreateRequest,
    StructuredFacts,
    TaskPatchRequest,
    TurnCreateRequest,
    VisitPlanCreateRequest,
    VisitPlanPatchRequest,
)
from app.integrations.llm_adapter import llm_adapter
from app.services.appointments.manager import cancel_pending_reminders, generate_ics_event
from app.services.assessment.policy import build_assessment_and_plan
from app.services.followup.engine import evaluate_follow_up
from app.services.places.live_places import (
    fetch_nearby_hospitals,
    geocode_location,
    reverse_geocode,
)
from app.services.pricing.cost_estimator import estimate_clinic_cost
from app.services.questioning.question_engine import detect_scenario_key, get_next_question
from app.services.ranking.clinic_ranker import filter_and_rank_clinics
from app.services.safety.safety_gate import run_safety_gate
from app.workers.reminder_worker import process_due_reminders

router = APIRouter()


def _clinic_to_dict(c: Clinic) -> dict:
    return {
        "id": c.id,
        "slug": c.slug,
        "name": c.name,
        "facility_type": c.facility_type,
        "professional_type": c.professional_type,
        "specialties": c.specialties,
        "consultation_mode": c.consultation_mode,
        "consultation_fee_paise": c.consultation_fee_paise,
        "registration_fee_paise": c.registration_fee_paise,
        "estimated_travel_paise": c.estimated_travel_paise,
        "excluded_expenses": c.excluded_expenses,
        "distance_km": c.distance_km,
        "area": c.area,
        "address": c.address,
        "open_hour": c.open_hour,
        "close_hour": c.close_hour,
        "hours_label": c.hours_label,
        "slots": c.slots,
        "languages": c.languages,
        "average_rating": c.average_rating,
        "review_count": c.review_count,
        "schemes_accepted": c.schemes_accepted,
        "is_synthetic": c.is_synthetic,
        "last_verified_date": c.last_verified_date,
    }


async def _log_audit(db: AsyncSession, event_type: str, session_id: str | None = None, meta: dict | None = None) -> None:
    db.add(AuditEvent(event_type=event_type, session_id=session_id, metadata_redacted=meta or {}))


@router.get("/health")
async def health_check():
    return {"status": "ok", "service": "CarePilot API", "demo_mode": True}


# -------------------- SESSION MANAGEMENT --------------------

@router.post("/sessions")
async def create_session(payload: SessionCreateRequest, db: AsyncSession = Depends(get_db)):
    session = NavigationSession(
        user_id=DEMO_USER_ID,
        language=payload.language,
        scenario_key=payload.scenario_key,
        state="INTAKE",
        extracted_facts=StructuredFacts().model_dump(),
    )
    db.add(session)
    await db.flush()
    await _log_audit(db, "session_created", session.id, {"language": payload.language})
    await db.commit()
    await db.refresh(session)
    return {
        "id": session.id,
        "language": session.language,
        "scenario_key": session.scenario_key,
        "state": session.state,
        "extracted_facts": session.extracted_facts,
        "is_emergency": session.is_emergency,
        "created_at": session.created_at,
    }


@router.get("/sessions/{session_id}")
async def get_session(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await db.get(NavigationSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return {
        "id": session.id,
        "language": session.language,
        "scenario_key": session.scenario_key,
        "state": session.state,
        "extracted_facts": session.extracted_facts,
        "questions_asked": session.questions_asked,
        "is_emergency": session.is_emergency,
        "emergency_triggers": session.emergency_triggers,
        "created_at": session.created_at,
    }


@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await db.get(NavigationSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    await db.delete(session)
    await _log_audit(db, "session_deleted", session_id)
    await db.commit()
    return {"deleted": True, "session_id": session_id}


# -------------------- CONVERSATION & SYMPTOM INTAKE --------------------

@router.post("/sessions/{session_id}/turns")
async def post_turn(session_id: str, payload: TurnCreateRequest, db: AsyncSession = Depends(get_db)):
    session = await db.get(NavigationSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # 1. Deterministic Safety Gate runs FIRST before any other processing
    safety = run_safety_gate(payload.message)
    user_turn = ConversationTurn(
        session_id=session_id,
        role="user",
        content=payload.message,
        question_id=payload.question_id,
        safety_flagged=safety.is_emergency,
    )
    db.add(user_turn)

    updated_facts = await llm_adapter.extract_structured_facts(
        payload.message, session.extracted_facts, payload.question_id
    )
    session.extracted_facts = updated_facts

    if safety.is_emergency:
        session.is_emergency = True
        session.emergency_triggers = safety.matched_triggers
        session.state = "EMERGENCY"
        session.scenario_key = "chest_pain_emergency"

        existing_assessment = (
            await db.execute(select(Assessment).where(Assessment.session_id == session_id))
        ).scalar_one_or_none()
        if not existing_assessment:
            db.add(
                Assessment(
                    session_id=session_id,
                    urgency_tier="RED",
                    recommended_timeframe="Immediate Emergency Care",
                    recommended_specialty="Emergency Department",
                    summary=safety.guidance_hi if session.language == "hi" else safety.guidance_en,
                    reasoning=f"Deterministic safety gate triggered: {', '.join(safety.matched_triggers)}",
                    possible_explanations=[],
                    escalation_guidance="Call 112 immediately.",
                    citations=[],
                )
            )
        assistant_msg = safety.guidance_hi if session.language == "hi" else safety.guidance_en
        db.add(ConversationTurn(session_id=session_id, role="assistant", content=assistant_msg, safety_flagged=True))
        await _log_audit(db, "emergency_triggered", session_id, {"triggers": safety.matched_triggers})
        await db.commit()
        return {
            "session_state": "EMERGENCY",
            "is_emergency": True,
            "helpline": safety.helpline,
            "emergency_guidance": assistant_msg,
            "matched_triggers": safety.matched_triggers,
            "extracted_facts": updated_facts,
            "next_question": None,
            "assessment_ready": False,
        }

    # 2. Normal adaptive questioning flow
    session.scenario_key = detect_scenario_key(payload.message, session.scenario_key)
    if payload.question_id:
        session.questions_asked += 1

    next_q = get_next_question(session.scenario_key, session.questions_asked, session.language)
    if next_q:
        session.state = "CLARIFYING"
        db.add(
            ConversationTurn(
                session_id=session_id,
                role="assistant",
                content=next_q["text"],
                quick_replies=next_q["quick_replies"],
                question_id=next_q["id"],
            )
        )
        await db.commit()
        return {
            "session_state": session.state,
            "is_emergency": False,
            "extracted_facts": updated_facts,
            "next_question": next_q,
            "assessment_ready": False,
        }

    # 3. Ready for assessment & action plan
    assessment_data, plan_data = build_assessment_and_plan(session.scenario_key, updated_facts, session.language)
    session.state = "ASSESSED"

    existing_assessment = (
        await db.execute(select(Assessment).where(Assessment.session_id == session_id))
    ).scalar_one_or_none()
    if not existing_assessment:
        db.add(Assessment(session_id=session_id, **assessment_data))

    existing_plan = (
        await db.execute(select(ActionPlan).where(ActionPlan.session_id == session_id))
    ).scalar_one_or_none()
    if not existing_plan:
        ap = ActionPlan(session_id=session_id, reassess_date=plan_data["reassess_date"])
        db.add(ap)
        await db.flush()
        for t in plan_data["tasks"]:
            db.add(ActionPlanTask(action_plan_id=ap.id, **t))

    summary_msg = f"Assessment ready ({assessment_data['urgency_tier']}): {assessment_data['summary']}"
    db.add(ConversationTurn(session_id=session_id, role="assistant", content=summary_msg))
    await _log_audit(db, "assessment_completed", session_id, {"tier": assessment_data["urgency_tier"]})
    await db.commit()

    return {
        "session_state": "ASSESSED",
        "is_emergency": False,
        "extracted_facts": updated_facts,
        "next_question": None,
        "assessment_ready": True,
        "assessment": assessment_data,
    }


@router.get("/sessions/{session_id}/messages")
async def get_messages(session_id: str, db: AsyncSession = Depends(get_db)):
    turns = (
        await db.execute(
            select(ConversationTurn).where(ConversationTurn.session_id == session_id).order_by(ConversationTurn.created_at)
        )
    ).scalars().all()
    return [
        {
            "id": t.id,
            "role": t.role,
            "content": t.content,
            "quick_replies": t.quick_replies,
            "question_id": t.question_id,
            "safety_flagged": t.safety_flagged,
            "created_at": t.created_at,
        }
        for t in turns
    ]


@router.patch("/sessions/{session_id}/facts")
async def patch_facts(session_id: str, payload: FactsPatchRequest, db: AsyncSession = Depends(get_db)):
    session = await db.get(NavigationSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session.extracted_facts = payload.facts.model_dump()
    await db.commit()
    return {"session_id": session_id, "extracted_facts": session.extracted_facts}


# -------------------- ASSESSMENT & ACTION PLAN --------------------

@router.get("/sessions/{session_id}/assessment")
async def get_assessment(session_id: str, db: AsyncSession = Depends(get_db)):
    assessment = (
        await db.execute(select(Assessment).where(Assessment.session_id == session_id))
    ).scalar_one_or_none()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not yet generated")
    return {
        "id": assessment.id,
        "session_id": assessment.session_id,
        "urgency_tier": assessment.urgency_tier,
        "recommended_timeframe": assessment.recommended_timeframe,
        "recommended_specialty": assessment.recommended_specialty,
        "summary": assessment.summary,
        "reasoning": assessment.reasoning,
        "possible_explanations": assessment.possible_explanations,
        "escalation_guidance": assessment.escalation_guidance,
        "citations": assessment.citations,
        "created_at": assessment.created_at,
    }


@router.get("/sessions/{session_id}/sources")
async def get_sources(session_id: str, db: AsyncSession = Depends(get_db)):
    assessment = (
        await db.execute(select(Assessment).where(Assessment.session_id == session_id))
    ).scalar_one_or_none()
    return {"citations": assessment.citations if assessment else []}


@router.post("/sessions/{session_id}/reassess")
async def reassess_session(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await db.get(NavigationSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session.state = "INTAKE"
    session.questions_asked = 0
    session.is_emergency = False
    await db.execute(delete(Assessment).where(Assessment.session_id == session_id))
    await db.execute(delete(ActionPlan).where(ActionPlan.session_id == session_id))
    await db.commit()
    return {"restarted": True, "session_id": session_id}


@router.get("/sessions/{session_id}/action-plan")
async def get_action_plan(session_id: str, db: AsyncSession = Depends(get_db)):
    plan = (
        await db.execute(
            select(ActionPlan).where(ActionPlan.session_id == session_id).options(selectinload(ActionPlan.tasks))
        )
    ).scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=404, detail="Action plan not found")
    return {
        "id": plan.id,
        "session_id": plan.session_id,
        "reassess_date": plan.reassess_date,
        "tasks": [
            {"id": t.id, "category": t.category, "title": t.title, "completed": t.completed}
            for t in plan.tasks
        ],
    }


@router.patch("/action-plan/tasks/{task_id}")
async def toggle_task(task_id: str, payload: TaskPatchRequest, db: AsyncSession = Depends(get_db)):
    task = await db.get(ActionPlanTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.completed = payload.completed
    await db.commit()
    return {"id": task.id, "completed": task.completed}


# -------------------- HEALTHCARE NAVIGATION & RANKING --------------------

@router.put("/sessions/{session_id}/preferences")
async def put_preferences(session_id: str, payload: PreferencesPutRequest, db: AsyncSession = Depends(get_db)):
    pref = (
        await db.execute(select(UserPreference).where(UserPreference.session_id == session_id))
    ).scalar_one_or_none()
    if not pref:
        pref = UserPreference(user_id=DEMO_USER_ID, session_id=session_id, **payload.model_dump())
        db.add(pref)
    else:
        for k, v in payload.model_dump().items():
            setattr(pref, k, v)
    await db.commit()
    return {"session_id": session_id, **payload.model_dump()}


@router.get("/sessions/{session_id}/options")
async def get_clinic_options(
    session_id: str,
    sort_by: str = Query("best", pattern="^(best|lowest_cost|nearest|earliest)$"),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(NavigationSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.is_emergency:
        raise HTTPException(status_code=403, detail="Clinic recommendations disabled during emergency state")

    pref = (
        await db.execute(select(UserPreference).where(UserPreference.session_id == session_id))
    ).scalar_one_or_none()
    if not pref:
        pref = (
            await db.execute(select(UserPreference).where(UserPreference.user_id == DEMO_USER_ID))
        ).scalar_one_or_none()

    pref_dict = {
        "max_budget_paise": pref.max_budget_paise if pref else 50000,
        "preferred_after_hour": pref.preferred_after_hour if pref else 19,
        "max_distance_km": pref.max_distance_km if pref else 3.0,
        "preferred_language": pref.preferred_language if pref else "en",
        "consultation_mode": pref.consultation_mode if pref else "in_person",
        "scheme_preference": pref.scheme_preference if pref else None,
    }

    assessment = (
        await db.execute(select(Assessment).where(Assessment.session_id == session_id))
    ).scalar_one_or_none()
    specialty = assessment.recommended_specialty if assessment else "General Physician"

    clinics = (await db.execute(select(Clinic))).scalars().all()
    ranked = filter_and_rank_clinics([_clinic_to_dict(c) for c in clinics], pref_dict, specialty, sort_by=sort_by)
    return {"preferences": pref_dict, **ranked}


@router.get("/clinics/{clinic_id}")
async def get_clinic_detail(clinic_id: str, db: AsyncSession = Depends(get_db)):
    clinic = await db.get(Clinic, clinic_id)
    if not clinic:
        raise HTTPException(status_code=404, detail="Clinic not found")
    c_dict = _clinic_to_dict(clinic)
    c_dict["cost_breakdown"] = estimate_clinic_cost(c_dict)
    return c_dict


@router.get("/clinics/{clinic_id}/availability")
async def get_clinic_availability(clinic_id: str, db: AsyncSession = Depends(get_db)):
    clinic = await db.get(Clinic, clinic_id)
    if not clinic:
        raise HTTPException(status_code=404, detail="Clinic not found")
    return {"clinic_id": clinic.id, "hours_label": clinic.hours_label, "slots": clinic.slots}


# -------------------- APPOINTMENTS & REMINDERS --------------------

@router.post("/sessions/{session_id}/plans")
async def create_visit_plan(session_id: str, payload: VisitPlanCreateRequest, db: AsyncSession = Depends(get_db)):
    session = await db.get(NavigationSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.is_emergency:
        raise HTTPException(status_code=403, detail="Appointment planning disabled during emergency")

    clinic = await db.get(Clinic, payload.clinic_id)
    if not clinic:
        raise HTTPException(status_code=404, detail="Clinic not found")

    cost = estimate_clinic_cost(_clinic_to_dict(clinic))
    plan = VisitPlan(
        session_id=session_id,
        clinic_id=clinic.id,
        clinic_name=clinic.name,
        scheduled_date=payload.scheduled_date,
        scheduled_time=payload.scheduled_time,
        status="Planned",
        estimated_total_paise=cost["known_total_paise"],
        notes=payload.notes,
    )
    db.add(plan)
    session.state = "PLANNED"
    await db.flush()
    await _log_audit(db, "visit_planned", session_id, {"clinic_id": clinic.id})
    await db.commit()
    await db.refresh(plan)
    return {
        "id": plan.id,
        "session_id": plan.session_id,
        "clinic_id": plan.clinic_id,
        "clinic_name": plan.clinic_name,
        "scheduled_date": plan.scheduled_date,
        "scheduled_time": plan.scheduled_time,
        "status": plan.status,
        "estimated_total_paise": plan.estimated_total_paise,
    }


@router.get("/plans/{plan_id}")
async def get_visit_plan(plan_id: str, db: AsyncSession = Depends(get_db)):
    plan = await db.get(VisitPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Visit plan not found")
    reminders = (await db.execute(select(ReminderJob).where(ReminderJob.visit_plan_id == plan_id))).scalars().all()
    return {
        "id": plan.id,
        "session_id": plan.session_id,
        "clinic_id": plan.clinic_id,
        "clinic_name": plan.clinic_name,
        "scheduled_date": plan.scheduled_date,
        "scheduled_time": plan.scheduled_time,
        "status": plan.status,
        "estimated_total_paise": plan.estimated_total_paise,
        "reminders": [
            {"id": r.id, "channel": r.channel, "scheduled_for": r.scheduled_for, "status": r.status}
            for r in reminders
        ],
    }


@router.get("/plans/{plan_id}/ics")
async def download_ics(plan_id: str, db: AsyncSession = Depends(get_db)):
    plan = await db.get(VisitPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Visit plan not found")
    clinic = await db.get(Clinic, plan.clinic_id)
    ics_text = generate_ics_event(plan, clinic.address if clinic else "Sample Clinic")
    return PlainTextResponse(
        content=ics_text,
        media_type="text/calendar",
        headers={"Content-Disposition": f'attachment; filename="carepilot-visit-{plan.id[:8]}.ics"'},
    )


@router.patch("/plans/{plan_id}")
async def patch_visit_plan(plan_id: str, payload: VisitPlanPatchRequest, db: AsyncSession = Depends(get_db)):
    plan = await db.get(VisitPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Visit plan not found")
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(plan, k, v)
    await db.commit()
    return {"id": plan.id, "status": plan.status, "scheduled_date": plan.scheduled_date, "scheduled_time": plan.scheduled_time}


@router.post("/plans/{plan_id}/cancel")
async def cancel_visit_plan(plan_id: str, db: AsyncSession = Depends(get_db)):
    plan = await db.get(VisitPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Visit plan not found")
    plan.status = "Cancelled"
    cancelled_reminders = await cancel_pending_reminders(db, plan_id)
    await db.commit()
    return {"id": plan.id, "status": "Cancelled", "cancelled_reminders": cancelled_reminders}


@router.post("/plans/{plan_id}/reschedule")
async def reschedule_visit_plan(plan_id: str, payload: RescheduleRequest, db: AsyncSession = Depends(get_db)):
    plan = await db.get(VisitPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Visit plan not found")
    if payload.clinic_id:
        clinic = await db.get(Clinic, payload.clinic_id)
        if not clinic:
            raise HTTPException(status_code=404, detail="Clinic not found")
        plan.clinic_id = clinic.id
        plan.clinic_name = clinic.name
        plan.estimated_total_paise = estimate_clinic_cost(_clinic_to_dict(clinic))["known_total_paise"]
    plan.scheduled_date = payload.scheduled_date
    plan.scheduled_time = payload.scheduled_time
    plan.status = "Rescheduled"
    cancelled_old = await cancel_pending_reminders(db, plan_id)
    await db.commit()
    return {
        "id": plan.id,
        "status": plan.status,
        "clinic_name": plan.clinic_name,
        "scheduled_date": plan.scheduled_date,
        "scheduled_time": plan.scheduled_time,
        "cancelled_obsolete_reminders": cancelled_old,
    }


@router.post("/plans/{plan_id}/reminders")
async def create_reminder(plan_id: str, payload: ReminderCreateRequest, db: AsyncSession = Depends(get_db)):
    plan = await db.get(VisitPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Visit plan not found")
    job = ReminderJob(visit_plan_id=plan_id, channel=payload.channel, scheduled_for=payload.scheduled_for, status="Scheduled")
    db.add(job)
    await db.commit()
    await db.refresh(job)
    return {"id": job.id, "visit_plan_id": plan_id, "channel": job.channel, "scheduled_for": job.scheduled_for, "status": job.status}


# -------------------- CLOSED-LOOP FOLLOW-UP --------------------

@router.post("/plans/{plan_id}/outcomes")
async def submit_follow_up_outcome(plan_id: str, payload: FollowUpOutcomeRequest, db: AsyncSession = Depends(get_db)):
    plan = await db.get(VisitPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Visit plan not found")

    if payload.outcome_status == "attended":
        plan.status = "Attended"
    elif payload.outcome_status == "missed":
        plan.status = "Missed"
        await cancel_pending_reminders(db, plan_id)

    guidance = evaluate_follow_up(payload.outcome_status, payload.barrier_reason)

    # Apply suggested preference updates automatically for smooth closed-loop replanning
    if guidance.get("suggested_preference_updates"):
        pref = (
            await db.execute(select(UserPreference).where(UserPreference.session_id == plan.session_id))
        ).scalar_one_or_none()
        if pref:
            for k, v in guidance["suggested_preference_updates"].items():
                setattr(pref, k, v)

    db.add(
        FollowUpResponse(
            visit_plan_id=plan_id,
            outcome_status=payload.outcome_status,
            barrier_reason=payload.barrier_reason,
            details=payload.details,
            next_action=guidance["next_action"],
        )
    )
    await db.commit()
    return {"visit_plan_id": plan_id, "visit_status": plan.status, **guidance}


@router.get("/plans/{plan_id}/follow-up")
async def get_follow_up_history(plan_id: str, db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(select(FollowUpResponse).where(FollowUpResponse.visit_plan_id == plan_id))
    ).scalars().all()
    return [
        {
            "id": r.id,
            "outcome_status": r.outcome_status,
            "barrier_reason": r.barrier_reason,
            "details": r.details,
            "next_action": r.next_action,
            "created_at": r.created_at,
        }
        for r in rows
    ]


# -------------------- DOCTOR HANDOFF, TIMELINE & DPDP --------------------

@router.get("/sessions/{session_id}/handoff")
async def get_doctor_handoff(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await db.get(NavigationSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    assessment = (await db.execute(select(Assessment).where(Assessment.session_id == session_id))).scalar_one_or_none()
    plan = (
        await db.execute(select(ActionPlan).where(ActionPlan.session_id == session_id).options(selectinload(ActionPlan.tasks)))
    ).scalar_one_or_none()

    return {
        "header_disclaimer": "PATIENT-REPORTED INFORMATION ONLY — Non-clinical prototype summary, not a medical diagnosis.",
        "session_id": session.id,
        "assessment_date": str(session.created_at.date()) if session.created_at else "2026-12-12",
        "reported_facts": session.extracted_facts,
        "urgency_tier": assessment.urgency_tier if assessment else "PENDING",
        "recommended_timeframe": assessment.recommended_timeframe if assessment else "",
        "questions_to_discuss": [
            t.title for t in (plan.tasks if plan else []) if "discuss" in t.category.lower()
        ],
    }


@router.get("/timeline")
async def get_timeline(db: AsyncSession = Depends(get_db)):
    sessions = (await db.execute(select(NavigationSession).order_by(NavigationSession.created_at.desc()))).scalars().all()
    visits = (await db.execute(select(VisitPlan).order_by(VisitPlan.created_at.desc()))).scalars().all()
    return {
        "sessions": [
            {
                "id": s.id,
                "scenario_key": s.scenario_key,
                "state": s.state,
                "is_emergency": s.is_emergency,
                "extracted_facts": s.extracted_facts,
                "created_at": s.created_at,
            }
            for s in sessions
        ],
        "appointments": [
            {
                "id": v.id,
                "session_id": v.session_id,
                "clinic_id": v.clinic_id,
                "clinic_name": v.clinic_name,
                "scheduled_date": v.scheduled_date,
                "scheduled_time": v.scheduled_time,
                "status": v.status,
                "estimated_total_paise": v.estimated_total_paise,
            }
            for v in visits
        ],
    }


@router.get("/appointments")
async def list_appointments(db: AsyncSession = Depends(get_db)):
    visits = (await db.execute(select(VisitPlan).order_by(VisitPlan.created_at.desc()))).scalars().all()
    return [
        {
            "id": v.id,
            "session_id": v.session_id,
            "clinic_id": v.clinic_id,
            "clinic_name": v.clinic_name,
            "scheduled_date": v.scheduled_date,
            "scheduled_time": v.scheduled_time,
            "status": v.status,
            "estimated_total_paise": v.estimated_total_paise,
        }
        for v in visits
    ]


@router.get("/data-export")
async def export_user_data(db: AsyncSession = Depends(get_db)):
    timeline = await get_timeline(db)
    consent = (await db.execute(select(ConsentRecord))).scalars().all()
    return {
        "retention_policy_days": 90,
        "consent_records": [{"purpose": c.purpose, "granted": c.granted, "retention_days": c.retention_days} for c in consent],
        **timeline,
    }


@router.post("/consent/withdraw")
async def withdraw_consent(purge_data: bool = False, db: AsyncSession = Depends(get_db)):
    records = (
        await db.execute(select(ConsentRecord).where(ConsentRecord.user_id == DEMO_USER_ID))
    ).scalars().all()
    now = datetime.now(timezone.utc)
    for rec in records:
        rec.granted = False
        rec.withdrawn_at = now
    if purge_data:
        await db.execute(delete(FollowUpResponse))
        await db.execute(delete(ReminderJob))
        await db.execute(delete(VisitPlan))
        await db.execute(delete(NavigationSession))
    await _log_audit(db, "consent_withdrawn", meta={"purged": purge_data})
    await db.commit()
    return {"consent_granted": False, "withdrawn_at": now, "purged": purge_data}


@router.post("/consent/grant")
async def grant_consent(db: AsyncSession = Depends(get_db)):
    records = (
        await db.execute(select(ConsentRecord).where(ConsentRecord.user_id == DEMO_USER_ID))
    ).scalars().all()
    for rec in records:
        rec.granted = True
        rec.withdrawn_at = None
    await _log_audit(db, "consent_granted")
    await db.commit()
    return {"consent_granted": True}


@router.post("/workers/reminders/run")
async def run_reminder_worker(simulate_failure: bool = False, db: AsyncSession = Depends(get_db)):
    return await process_due_reminders(db, simulate_failure=simulate_failure)


@router.delete("/data-purge")
async def purge_user_data(db: AsyncSession = Depends(get_db)):
    await db.execute(delete(FollowUpResponse))
    await db.execute(delete(ReminderJob))
    await db.execute(delete(VisitPlan))
    await db.execute(delete(NavigationSession))
    await db.commit()
    return {"purged": True}


# -------------------- DEMO MODE CONTROLS --------------------

@router.get("/demo/state")
async def get_demo_state(db: AsyncSession = Depends(get_db)):
    state = await db.get(DemoState, "singleton")
    return {
        "demo_mode": True,
        "simulated_hours_offset": state.simulated_hours_offset if state else 0,
        "follow_up_due": state.follow_up_due if state else False,
    }


@router.post("/demo/advance-time")
async def advance_demo_time(hours: int = 24, db: AsyncSession = Depends(get_db)):
    state = await db.get(DemoState, "singleton")
    if not state:
        state = DemoState(id="singleton", simulated_hours_offset=hours, follow_up_due=True)
        db.add(state)
    else:
        state.simulated_hours_offset += hours
        state.follow_up_due = True
    await db.commit()
    reminder_summary = await process_due_reminders(db)
    return {
        "simulated_hours_offset": state.simulated_hours_offset,
        "follow_up_due": state.follow_up_due,
        "reminders_dispatched": reminder_summary,
    }


@router.post("/demo/reset")
async def reset_demo(db: AsyncSession = Depends(get_db)):
    await db.execute(delete(FollowUpResponse))
    await db.execute(delete(ReminderJob))
    await db.execute(delete(VisitPlan))
    await db.execute(delete(NavigationSession))
    state = await db.get(DemoState, "singleton")
    if state:
        state.simulated_hours_offset = 0
        state.follow_up_due = False
    await db.commit()
    await seed_initial_data(db)
    return {"reset": True}


@router.get("/places/geocode")
async def places_geocode(query: str = Query(..., min_length=2)):
    try:
        result = await geocode_location(query)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Geocoding service error: {exc}")
    if not result:
        raise HTTPException(status_code=404, detail=f"Location not found: {query}")
    return result


@router.get("/places/nearby")
async def places_nearby(
    lat: float | None = Query(default=None),
    lon: float | None = Query(default=None),
    query: str | None = Query(default=None),
    radius_km: float = Query(default=5.0, ge=1.0, le=15.0),
    facility_type: str | None = Query(default=None),
    govt_only: bool = Query(default=False),
    emergency_only: bool = Query(default=False),
    sort_by: str = Query(default="nearest"),
    limit: int = Query(default=30, ge=1, le=60),
):
    if lat is None or lon is None:
        if not query:
            raise HTTPException(
                status_code=400,
                detail="Provide either lat/lon coordinates or a location search query.",
            )
        try:
            geo = await geocode_location(query)
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Geocoding failed: {exc}")
        if not geo:
            raise HTTPException(status_code=404, detail=f"Could not locate '{query}'.")
        lat = geo["lat"]
        lon = geo["lon"]
        location_label = geo["display_name"]
    else:
        location_label = await reverse_geocode(lat, lon)

    try:
        hospitals = await fetch_nearby_hospitals(lat, lon, radius_km=radius_km, limit=60)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    if facility_type and facility_type != "all":
        hospitals = [h for h in hospitals if h["facility_type"] == facility_type]
    if govt_only:
        hospitals = [h for h in hospitals if h["is_government"]]
    if emergency_only:
        hospitals = [h for h in hospitals if h["has_emergency"]]

    if sort_by == "emergency":
        hospitals.sort(key=lambda h: (not h["has_emergency"], h["distance_km"]))
    elif sort_by == "govt_first":
        hospitals.sort(key=lambda h: (not h["is_government"], h["distance_km"]))
    elif sort_by == "name":
        hospitals.sort(key=lambda h: h["name"].lower())
    else:
        hospitals.sort(key=lambda h: h["distance_km"])

    return {
        "source": "openstreetmap_nominatim",
        "location_label": location_label,
        "lat": lat,
        "lon": lon,
        "radius_km": radius_km,
        "total": len(hospitals),
        "pricing_note": (
            "Live OPD consultation fees are not publicly exposed by OpenStreetMap or Google Places. "
            "CarePilot never fabricates prices: government/public facilities are marked subsidized, "
            "and private facilities show 'Fee not published' with direct phone/map links."
        ),
        "hospitals": hospitals[:limit],
    }
