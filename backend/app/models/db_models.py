import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    display_name: Mapped[str] = mapped_column(String(120), default="Demo User")
    preferred_language: Mapped[str] = mapped_column(String(16), default="en")
    timezone: Mapped[str] = mapped_column(String(64), default="Asia/Kolkata")
    is_demo_user: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ConsentRecord(Base):
    __tablename__ = "consent_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    purpose: Mapped[str] = mapped_column(String(120), default="symptom_navigation_demo")
    granted: Mapped[bool] = mapped_column(Boolean, default=True)
    retention_days: Mapped[int] = mapped_column(Integer, default=90)
    granted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    withdrawn_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    session_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    max_budget_paise: Mapped[int] = mapped_column(Integer, default=50000)
    preferred_after_hour: Mapped[int] = mapped_column(Integer, default=19)
    preferred_date: Mapped[str] = mapped_column(String(32), default="2026-12-13")
    max_distance_km: Mapped[float] = mapped_column(Float, default=3.0)
    preferred_language: Mapped[str] = mapped_column(String(16), default="en")
    consultation_mode: Mapped[str] = mapped_column(String(24), default="in_person")
    location_label: Mapped[str] = mapped_column(String(160), default="Indiranagar, Bengaluru")
    scheme_preference: Mapped[str | None] = mapped_column(String(64), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class NavigationSession(Base):
    __tablename__ = "sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    scenario_key: Mapped[str | None] = mapped_column(String(64), nullable=True)
    language: Mapped[str] = mapped_column(String(16), default="en")
    state: Mapped[str] = mapped_column(String(32), default="INTAKE")
    extracted_facts: Mapped[dict] = mapped_column(JSON, default=dict)
    questions_asked: Mapped[int] = mapped_column(Integer, default=0)
    is_emergency: Mapped[bool] = mapped_column(Boolean, default=False)
    emergency_triggers: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    turns: Mapped[list["ConversationTurn"]] = relationship(back_populates="session", cascade="all, delete-orphan")


class ConversationTurn(Base):
    __tablename__ = "conversation_turns"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    session_id: Mapped[str] = mapped_column(String(36), ForeignKey("sessions.id", ondelete="CASCADE"))
    role: Mapped[str] = mapped_column(String(16))  # user | assistant | system
    content: Mapped[str] = mapped_column(Text)
    quick_replies: Mapped[list | None] = mapped_column(JSON, nullable=True)
    question_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    safety_flagged: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    session: Mapped["NavigationSession"] = relationship(back_populates="turns")


class Assessment(Base):
    __tablename__ = "assessments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    session_id: Mapped[str] = mapped_column(String(36), ForeignKey("sessions.id", ondelete="CASCADE"), unique=True)
    urgency_tier: Mapped[str] = mapped_column(String(16))  # RED, AMBER, GREEN, UNCERTAIN
    recommended_timeframe: Mapped[str] = mapped_column(String(120))
    recommended_specialty: Mapped[str] = mapped_column(String(120))
    summary: Mapped[str] = mapped_column(Text)
    reasoning: Mapped[str] = mapped_column(Text)
    possible_explanations: Mapped[list] = mapped_column(JSON, default=list)
    escalation_guidance: Mapped[str] = mapped_column(Text)
    citations: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ActionPlan(Base):
    __tablename__ = "action_plans"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    session_id: Mapped[str] = mapped_column(String(36), ForeignKey("sessions.id", ondelete="CASCADE"), unique=True)
    reassess_date: Mapped[str] = mapped_column(String(32))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    tasks: Mapped[list["ActionPlanTask"]] = relationship(back_populates="plan", cascade="all, delete-orphan")


class ActionPlanTask(Base):
    __tablename__ = "action_plan_tasks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    action_plan_id: Mapped[str] = mapped_column(String(36), ForeignKey("action_plans.id", ondelete="CASCADE"))
    category: Mapped[str] = mapped_column(String(48))
    title: Mapped[str] = mapped_column(String(255))
    completed: Mapped[bool] = mapped_column(Boolean, default=False)

    plan: Mapped["ActionPlan"] = relationship(back_populates="tasks")


class Clinic(Base):
    __tablename__ = "clinics"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    slug: Mapped[str] = mapped_column(String(64), unique=True)
    name: Mapped[str] = mapped_column(String(160))
    facility_type: Mapped[str] = mapped_column(String(64))
    professional_type: Mapped[str] = mapped_column(String(120))
    specialties: Mapped[list] = mapped_column(JSON, default=list)
    consultation_mode: Mapped[str] = mapped_column(String(24))
    consultation_fee_paise: Mapped[int] = mapped_column(Integer, default=0)
    registration_fee_paise: Mapped[int] = mapped_column(Integer, default=0)
    estimated_travel_paise: Mapped[int | None] = mapped_column(Integer, nullable=True)
    excluded_expenses: Mapped[list] = mapped_column(JSON, default=list)
    distance_km: Mapped[float] = mapped_column(Float, default=0.0)
    area: Mapped[str] = mapped_column(String(120))
    address: Mapped[str] = mapped_column(Text)
    open_hour: Mapped[int] = mapped_column(Integer)
    close_hour: Mapped[int] = mapped_column(Integer)
    hours_label: Mapped[str] = mapped_column(String(120))
    slots: Mapped[list] = mapped_column(JSON, default=list)
    languages: Mapped[list] = mapped_column(JSON, default=list)
    average_rating: Mapped[float] = mapped_column(Float, default=4.0)
    review_count: Mapped[int] = mapped_column(Integer, default=0)
    schemes_accepted: Mapped[list] = mapped_column(JSON, default=list)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=True)
    last_verified_date: Mapped[str] = mapped_column(String(32))


class VisitPlan(Base):
    __tablename__ = "visit_plans"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    session_id: Mapped[str] = mapped_column(String(36), ForeignKey("sessions.id", ondelete="CASCADE"))
    clinic_id: Mapped[str] = mapped_column(String(36), ForeignKey("clinics.id"))
    clinic_name: Mapped[str] = mapped_column(String(160))
    scheduled_date: Mapped[str] = mapped_column(String(32))
    scheduled_time: Mapped[str] = mapped_column(String(32))
    status: Mapped[str] = mapped_column(String(24), default="Planned")
    estimated_total_paise: Mapped[int] = mapped_column(Integer, default=0)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class ReminderJob(Base):
    __tablename__ = "reminder_jobs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    visit_plan_id: Mapped[str] = mapped_column(String(36), ForeignKey("visit_plans.id", ondelete="CASCADE"))
    channel: Mapped[str] = mapped_column(String(24), default="in_app")
    scheduled_for: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(24), default="Scheduled")
    attempts: Mapped[int] = mapped_column(Integer, default=0)


class FollowUpResponse(Base):
    __tablename__ = "follow_up_responses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    visit_plan_id: Mapped[str] = mapped_column(String(36), ForeignKey("visit_plans.id", ondelete="CASCADE"))
    outcome_status: Mapped[str] = mapped_column(String(32))
    barrier_reason: Mapped[str | None] = mapped_column(String(64), nullable=True)
    details: Mapped[str | None] = mapped_column(Text, nullable=True)
    next_action: Mapped[str | None] = mapped_column(String(120), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class DemoState(Base):
    __tablename__ = "demo_state"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default="singleton")
    simulated_hours_offset: Mapped[int] = mapped_column(Integer, default=0)
    follow_up_due: Mapped[bool] = mapped_column(Boolean, default=False)


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    event_type: Mapped[str] = mapped_column(String(64))
    session_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    metadata_redacted: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
