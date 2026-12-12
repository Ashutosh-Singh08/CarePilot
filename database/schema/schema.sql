-- CarePilot Normalized PostgreSQL + pgvector Schema (Reference DDL)
-- Monetary values stored in paise (INTEGER). All timestamps in UTC.
-- Contact information separated from clinical/symptom tables.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    display_name VARCHAR(120),
    preferred_language VARCHAR(16) NOT NULL DEFAULT 'en',
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    is_demo_user BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    phone_masked VARCHAR(32),
    email_masked VARCHAR(120),
    city VARCHAR(80) DEFAULT 'Bengaluru',
    area VARCHAR(120) DEFAULT 'Indiranagar',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    max_budget_paise INTEGER NOT NULL DEFAULT 50000,
    preferred_after_hour INTEGER DEFAULT 19,
    preferred_date DATE,
    max_distance_km NUMERIC(5,2) NOT NULL DEFAULT 3.0,
    preferred_language VARCHAR(16) NOT NULL DEFAULT 'en',
    consultation_mode VARCHAR(24) NOT NULL DEFAULT 'in_person',
    location_label VARCHAR(160) DEFAULT 'Indiranagar, Bengaluru',
    scheme_preference VARCHAR(64),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consent_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose VARCHAR(120) NOT NULL,
    granted BOOLEAN NOT NULL DEFAULT FALSE,
    retention_days INTEGER NOT NULL DEFAULT 90,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    withdrawn_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scenario_key VARCHAR(64),
    language VARCHAR(16) NOT NULL DEFAULT 'en',
    state VARCHAR(32) NOT NULL DEFAULT 'INTAKE',
    extracted_facts JSONB NOT NULL DEFAULT '{}'::jsonb,
    questions_asked INTEGER NOT NULL DEFAULT 0,
    is_emergency BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversation_turns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    role VARCHAR(16) NOT NULL,
    content TEXT NOT NULL,
    quick_replies JSONB,
    safety_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS symptom_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    symptom_name VARCHAR(120) NOT NULL,
    onset VARCHAR(64),
    duration VARCHAR(64),
    severity VARCHAR(32),
    is_negated BOOLEAN NOT NULL DEFAULT FALSE,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    urgency_tier VARCHAR(16) NOT NULL, -- RED, AMBER, GREEN, UNCERTAIN
    recommended_timeframe VARCHAR(120) NOT NULL,
    recommended_specialty VARCHAR(120) NOT NULL,
    summary TEXT NOT NULL,
    reasoning TEXT NOT NULL,
    possible_explanations JSONB NOT NULL DEFAULT '[]'::jsonb,
    escalation_guidance TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS medical_sources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id VARCHAR(64) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    publisher VARCHAR(120) NOT NULL,
    section VARCHAR(160) NOT NULL,
    source_url TEXT NOT NULL,
    last_reviewed_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS medical_passages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id UUID NOT NULL REFERENCES medical_sources(id) ON DELETE CASCADE,
    topic_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    passage_text TEXT NOT NULL,
    embedding vector(384)
);

CREATE TABLE IF NOT EXISTS assessment_citations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    passage_id UUID NOT NULL REFERENCES medical_passages(id) ON DELETE CASCADE,
    claim_text TEXT NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS action_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    reassess_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS action_plan_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    action_plan_id UUID NOT NULL REFERENCES action_plans(id) ON DELETE CASCADE,
    category VARCHAR(48) NOT NULL,
    title VARCHAR(255) NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS clinics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(160) NOT NULL,
    facility_type VARCHAR(64) NOT NULL, -- government, private_clinic, teleconsultation, charitable
    professional_type VARCHAR(120) NOT NULL,
    consultation_mode VARCHAR(24) NOT NULL, -- in_person, online, hybrid
    distance_km NUMERIC(5,2) NOT NULL DEFAULT 0.0,
    area VARCHAR(120) NOT NULL,
    address TEXT NOT NULL,
    average_rating NUMERIC(3,2) NOT NULL DEFAULT 4.0,
    review_count INTEGER NOT NULL DEFAULT 0,
    is_synthetic BOOLEAN NOT NULL DEFAULT TRUE,
    last_verified_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS clinic_specialties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    specialty VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS clinic_hours (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    open_hour INTEGER NOT NULL,
    close_hour INTEGER NOT NULL,
    days_label VARCHAR(64) NOT NULL DEFAULT 'Mon-Sat'
);

CREATE TABLE IF NOT EXISTS clinic_fees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    consultation_fee_paise INTEGER NOT NULL DEFAULT 0,
    registration_fee_paise INTEGER NOT NULL DEFAULT 0,
    estimated_travel_paise INTEGER,
    excluded_expenses JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS clinic_languages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    language_code VARCHAR(16) NOT NULL
);

CREATE TABLE IF NOT EXISTS appointment_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    slot_label VARCHAR(32) NOT NULL,
    slot_hour INTEGER NOT NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS visit_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    clinic_id UUID NOT NULL REFERENCES clinics(id),
    scheduled_date DATE NOT NULL,
    scheduled_time VARCHAR(32) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'Planned',
    estimated_total_paise INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reminder_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    visit_plan_id UUID NOT NULL REFERENCES visit_plans(id) ON DELETE CASCADE,
    channel VARCHAR(24) NOT NULL DEFAULT 'in_app',
    scheduled_for TIMESTAMPTZ NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'Scheduled',
    attempts INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS follow_up_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    visit_plan_id UUID NOT NULL REFERENCES visit_plans(id) ON DELETE CASCADE,
    outcome_status VARCHAR(32) NOT NULL,
    barrier_reason VARCHAR(64),
    details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS visit_outcomes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    visit_plan_id UUID NOT NULL REFERENCES visit_plans(id) ON DELETE CASCADE,
    attended BOOLEAN NOT NULL,
    summary TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type VARCHAR(64) NOT NULL,
    session_id UUID,
    metadata_redacted JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
