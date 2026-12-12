# CarePilot — AI Healthcare Navigator

> **"From 'I feel something' to care I can afford."**
> *Snow Code Hackathon Prototype — Non-clinical, synthetic data demonstration.*

CarePilot is a closed-loop, budget-aware AI healthcare navigation platform designed for India. It connects symptom understanding, deterministic emergency safety screening, evidence-backed urgency assessment, transparent cost & schedule-aware clinic matching, doctor handoff PDF generation, and closed-loop post-appointment follow-up into one continuous journey.

> **Disclaimer:** CarePilot is NOT an AI doctor. It does not provide definitive diagnoses, prescribe medication, or replace qualified medical professionals. All scenarios, clinics, fees, and references in this prototype are synthetic/illustrative.

---

## Project Location

`C:\Users\Ashutosh\Desktop\projects2026_2027\carepilot`

---

## Directory & File Guide (What Contains What)

### Root Files
| Path | Purpose |
| --- | --- |
| `.env.example` | Environment variable template (API URLs, database URL, demo mode, `Asia/Kolkata` timezone, optional LLM/integration keys). |
| `docker-compose.yml` | Multi-service container setup for PostgreSQL (`pgvector`), FastAPI backend, and Next.js frontend. |
| `README.md` | Project overview, directory/file map, and setup instructions. |

---

### `frontend/` — Next.js App Router (TypeScript + Tailwind CSS)
| Folder / Route | What It Contains |
| --- | --- |
| `frontend/app/` | Root Next.js App Router pages, global styles, and landing page. |
| `frontend/app/onboarding/` | Language selection (`en`/`hi`), privacy disclosure, DPDP consent, and demo scenario selection. |
| `frontend/app/(app)/dashboard/` | User dashboard: start/continue session, current action plan, upcoming visit, pending follow-ups. |
| `frontend/app/(app)/assess/` | Conversational symptom intake, voice input, quick replies, adaptive questions, and editable extracted facts. |
| `frontend/app/(app)/emergency/` | Deterministic `RED` emergency guidance screen with India `112` helpline (zero commercial/clinic listings). |
| `frontend/app/(app)/preferences/` | Budget (`₹`) slider, preferred hours/date, max distance, language, and consultation mode inputs. |
| `frontend/app/(app)/clinics/` | Ranked healthcare recommendations with transparent cost breakdowns, sorting, and recommendation reasons. |
| `frontend/app/(app)/clinics/[id]/` | Individual clinic details: specialty, fees, hours, available slots, languages, and visit planning action. |
| `frontend/app/(app)/appointments/` | Appointment planning, calendar export, reminder settings, and simulated booking status (`Planned` → `Attended`/`Missed`). |
| `frontend/app/(app)/handoff/` | Editable patient-reported Doctor Handoff summary and downloadable 1-page PDF. |
| `frontend/app/(app)/follow-up/` | Closed-loop post-visit check-in, missed-visit barrier capture, and automatic replanning/rescheduling. |
| `frontend/app/(app)/timeline/` | Chronological symptom history, past assessments, appointments, and follow-up outcomes. |
| `frontend/app/(app)/settings/` | Language, notifications, DPDP data export, data deletion, and accessibility controls. |
| `frontend/components/ui/` | Reusable base UI primitives (buttons, badges, cards, inputs, modals, skeletons). |
| `frontend/components/chat/` | Conversation bubbles, quick-reply chips, voice mic button, and extracted-facts drawer. |
| `frontend/components/assessment/` | Urgency badges (`RED`/`AMBER`/`GREEN`/`UNCERTAIN`), citation cards, and interactive action checklist. |
| `frontend/components/clinics/` | Clinic cards, cost breakdown table, filter/sort bar, and score explanation badges. |
| `frontend/components/appointments/` | Slot picker, reminder scheduler, and status timeline components. |
| `frontend/components/dashboard/` | Dashboard summary widgets, demo mode bar (`Advance Demo Time` / `Reset Demo`). |
| `frontend/components/layout/` | Desktop sidebar, top web navigation bar, and persistent urgent help header. |
| `frontend/hooks/` | Custom React hooks (voice recognition, session polling, demo state). |
| `frontend/lib/` | Utility helpers (INR/paise formatting, `Asia/Kolkata` date formatting, `.ics` generator). |
| `frontend/services/` | Typed API client functions calling `/api/v1/*`. |
| `frontend/store/` | Client state management (Zustand store for active session, language, and demo state). |
| `frontend/types/` | Shared TypeScript interfaces matching backend Pydantic schemas. |
| `frontend/locales/` | English (`en`) and Hindi (`hi`) UI translation dictionaries. |
| `frontend/public/assets/` | Web static assets, brand SVGs, and logos. |

---

### `backend/` — FastAPI Modular Monolith (Python)
| Path | What It Contains |
| --- | --- |
| `backend/requirements.txt` | Python dependencies (`fastapi`, `uvicorn`, `sqlalchemy`, `aiosqlite`, `pydantic`, `pytest`, `httpx`). |
| `backend/app/core/config.py` | Application settings, fixture paths, demo mode toggle, timezone, and retention defaults. |
| `backend/app/core/database.py` | Async SQLAlchemy engine, session factory, and declarative `Base`. |
| `backend/app/models/db_models.py` | ORM models (`User`, `ConsentRecord`, `UserPreference`, `NavigationSession`, `ConversationTurn`, `Assessment`, `ActionPlan`, `ActionPlanTask`, `Clinic`, `VisitPlan`, `ReminderJob`, `FollowUpResponse`, `DemoState`, `AuditEvent`). |
| `backend/app/schemas/api_schemas.py` | Pydantic request/response validation schemas (`StructuredFacts`, preferences, visit plans, follow-ups). |
| `backend/app/api/v1/` | Versioned REST API route handlers (`/sessions`, `/turns`, `/assessment`, `/options`, `/plans`, `/handoff`, `/timeline`). |
| `backend/app/services/safety/safety_gate.py` | Deterministic emergency red-flag screening (EN/HI/Hinglish) triggering `112` escalation without LLM involvement. |
| `backend/app/services/extraction/extractor.py` | Structured symptom extractor populating symptoms, onset, duration, modifiers, explicit negatives, and unknowns. |
| `backend/app/services/questioning/question_engine.py` | Adaptive follow-up question selector (one question at a time, max 6–8, `"Not sure"` support). |
| `backend/app/services/retrieval/evidence.py` | Hybrid medical evidence retriever & citation validator reading reviewed source passages. |
| `backend/app/services/assessment/policy.py` | Deterministic urgency tiering (`RED`, `AMBER`, `GREEN`, `UNCERTAIN`) and action plan generator. |
| `backend/app/services/pricing/cost_estimator.py` | Paise-based transparent cost breakdown explicitly labelling unknown/excluded expenses. |
| `backend/app/services/ranking/clinic_ranker.py` | Hard eligibility filters + explainable weighted ranking (`0.30 Cost + 0.25 Availability + 0.20 Proximity + 0.15 Quality + 0.10 Fit`) + Bayesian-adjusted ratings. |
| `backend/app/services/appointments/` | Appointment state machine (`Planned`, `Requested`, `Confirmed`, `Attended`, `Missed`, `Cancelled`, `Rescheduled`). |
| `backend/app/services/followup/engine.py` | Closed-loop missed-visit barrier diagnosis and automatic replanning logic. |
| `backend/app/repositories/` | Database query and persistence helpers. |
| `backend/app/integrations/` | Optional adapters for LLM providers, Google Places, Calendar, FCM, and WhatsApp (simulated in Demo Mode). |
| `backend/app/workers/` | Background reminder job scheduler and demo time-advancement worker. |
| `backend/migrations/` | Backend database migration scripts (Alembic). |
| `backend/tests/` | Pytest unit and API integration tests. |

---

### `database/`, `fixtures/`, `tests/`, `docs/`
| Path | What It Contains |
| --- | --- |
| `database/schema/schema.sql` | Normalized PostgreSQL + `pgvector` DDL for all 23 tables (UUID PKs, paise currency, UTC timestamps). |
| `database/migrations/` | SQL schema migration history. |
| `database/seeds/` | Database seed scripts. |
| `fixtures/synthetic_cases/cases.json` | Synthetic scenarios: Scenario A (Fatigue & Dizziness), Scenario B (Chest Pain Emergency), Abdominal Discomfort, Scenario D (Unsupported/Ambiguous). |
| `fixtures/clinics/clinics.json` | Curated fictional Indian clinics (Government PHC `₹0`, Evening Clinic `₹300`, TeleHealth `₹199`, Charitable Trust, Polyclinic, Mohalla Clinic). |
| `fixtures/references/medical_sources.json` | Reviewed medical reference passages from NHS, MedlinePlus, ICMR, WHO, and MoHFW India. |
| `tests/e2e/` | End-to-end Playwright test suites. |
| `docs/IMPLEMENTATION_CHECKLIST.md` | Live implementation progress checklist across all project phases. |
