from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class StructuredFacts(BaseModel):
    symptoms: list[str] = Field(default_factory=list)
    onset: str = ""
    duration: str = ""
    severity: str = ""
    frequency: str = ""
    modifiers: list[str] = Field(default_factory=list)
    associated_symptoms: list[str] = Field(default_factory=list)
    explicit_negatives: list[str] = Field(default_factory=list)
    medications: list[str] = Field(default_factory=list)
    medical_history: list[str] = Field(default_factory=list)
    unknowns: list[str] = Field(default_factory=list)


class SessionCreateRequest(BaseModel):
    language: Literal["en", "hi"] = "en"
    scenario_key: Optional[str] = None
    consent_granted: bool = True


class TurnCreateRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    question_id: Optional[str] = None


class FactsPatchRequest(BaseModel):
    facts: StructuredFacts


class PreferencesPutRequest(BaseModel):
    max_budget_paise: int = Field(50000, ge=0, le=5000000)
    preferred_after_hour: int = Field(19, ge=0, le=23)
    preferred_date: str = "2026-12-13"
    max_distance_km: float = Field(3.0, ge=0.5, le=50.0)
    preferred_language: Literal["en", "hi", "kn", "ta"] = "en"
    consultation_mode: Literal["in_person", "online", "any"] = "in_person"
    location_label: str = "Indiranagar, Bengaluru"
    scheme_preference: Optional[str] = None


class VisitPlanCreateRequest(BaseModel):
    clinic_id: str
    scheduled_date: str
    scheduled_time: str
    notes: Optional[str] = None


class VisitPlanPatchRequest(BaseModel):
    status: Optional[Literal["Planned", "Requested", "Confirmed", "Attended", "Missed", "Cancelled", "Rescheduled"]] = None
    scheduled_date: Optional[str] = None
    scheduled_time: Optional[str] = None
    notes: Optional[str] = None


class RescheduleRequest(BaseModel):
    clinic_id: Optional[str] = None
    scheduled_date: str
    scheduled_time: str


class ReminderCreateRequest(BaseModel):
    channel: Literal["in_app", "calendar", "whatsapp_demo"] = "in_app"
    scheduled_for: str


class FollowUpOutcomeRequest(BaseModel):
    outcome_status: Literal["attended", "missed", "symptoms_changed", "reschedule"]
    barrier_reason: Optional[
        Literal["too_expensive", "no_time", "clinic_unavailable", "transportation", "fear_anxiety", "forgot", "other"]
    ] = None
    details: Optional[str] = None


class TaskPatchRequest(BaseModel):
    completed: bool
