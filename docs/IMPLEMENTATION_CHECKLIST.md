# CarePilot Implementation Checklist

## Phase 1: Foundation & Project Structure
- [x] Monorepo directory structure (`frontend/`, `backend/`, `database/`, `fixtures/`, `tests/`, `docs/`)
- [x] Environment template (`.env.example`) & `docker-compose.yml`
- [ ] Normalized SQL schema (`database/schema/schema.sql`)
- [ ] Tailwind + Healthcare Design System (`#FAFBFA`, `#087F73`, `#B42318`, `#975A00`, `#16734A`)

## Phase 2: Backend & Core Healthcare Navigation Logic
- [ ] FastAPI app, config, async SQLAlchemy DB, auto-seeding
- [ ] Deterministic Safety Gate (RED emergency detection, 112 escalation)
- [ ] Structured Symptom Extractor (EN / HI / Hinglish)
- [ ] Adaptive Question Engine (max 6-8 questions, "Not sure", quick replies, editable facts)
- [ ] Evidence Retriever & Citation Validator (WHO, NHS, MedlinePlus, MoHFW, ICMR)
- [ ] Urgency Assessment Policy (`RED`, `AMBER`, `GREEN`, `UNCERTAIN`)
- [ ] Action Plan Generator (interactive checklist)
- [ ] Clinic Eligibility Filters & Explainable Ranking Algorithm (Bayesian rating + weighted score)
- [ ] Transparent Cost Estimator (paise-based, unknown expenses explicitly labelled)
- [ ] Appointment Manager, Reminder Jobs, Follow-Up & Replanning Engine
- [ ] Doctor Handoff Summary API & Timeline API
- [ ] Demo Mode controls (Advance Demo Time, Reset Demo, Scenario presets)

## Phase 3: Frontend Screens & User Flows
- [ ] Landing Page (non-generic healthcare UI, privacy & safety, emergency access)
- [ ] Onboarding (language EN/HI, DPDP consent, demo scenario launcher)
- [ ] Dashboard (active session, action plan, upcoming visit, pending follow-ups, timeline)
- [ ] AI Conversation Screen (chat, voice input via Web Speech API, quick replies, editable extracted facts, urgent help bar)
- [ ] Emergency Screen (`112`, immediate guidance, zero commercial listings)
- [ ] Assessment Results (urgency badge, timeframe, evidence citations, action plan)
- [ ] Healthcare Preferences (budget ₹ slider, date/time, distance, language, mode, location)
- [ ] Healthcare Recommendations & Clinic Details (ranked cards, transparent cost breakdown, recommendation reasons, sorting)
- [ ] Appointment Planning & Calendar (.ics download + simulated booking states)
- [ ] Doctor Handoff (editable patient-reported summary + downloadable PDF)
- [ ] Closed-Loop Follow-Up (attended / missed / barrier replanning / symptoms changed)
- [ ] Symptom Timeline & Settings (DPDP data export & deletion)

## Phase 4: Verification & Testing
- [ ] Backend Pytest suite (Safety Gate, Ranking, Cost Estimator, Follow-Up, API integration)
- [ ] Frontend TypeScript check & production build
- [ ] Live end-to-end verification of running servers
