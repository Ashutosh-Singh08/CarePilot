"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { buildAssessmentAndPlan } from "@/lib/assessment";
import {
  createEmptyFacts,
  detectScenarioKey,
  extractFactsFromText,
  getNextAdaptiveQuestion,
} from "@/lib/extraction";
import { evaluateFollowUp } from "@/lib/followup";
import { addHoursIso } from "@/lib/format";
import { runSafetyGate } from "@/lib/safety";
import clinicsData from "@/mocks/clinics/clinics.json";
import casesData from "@/mocks/synthetic_cases/cases.json";
import type {
  AppointmentStatus,
  BarrierReason,
  FollowUpOutcome,
  HandoffSummaryData,
  LanguageCode,
  NavigationSession,
  RawClinic,
  ReminderSettings,
  ScenarioKey,
  StructuredFacts,
  TimelineEntry,
  UserPreferences,
  VisitPlan,
} from "@/types";

const INITIAL_DEMO_CLOCK = "2026-12-13T10:00:00+05:30";

const DEFAULT_PREFERENCES: UserPreferences = {
  max_budget_paise: 50000,
  preferred_after_hour: 19,
  preferred_date: "2026-12-13",
  max_distance_km: 3.0,
  preferred_language: "en",
  consultation_mode: "in_person",
  location_label: "Indiranagar, Bengaluru",
  scheme_preference: null,
};

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface CarePilotState {
  language: LanguageCode;
  consentGranted: boolean;
  onboardingCompleted: boolean;
  demoClockIso: string;
  activeScenarioKey: ScenarioKey | null;
  session: NavigationSession | null;
  preferences: UserPreferences;
  visitPlans: VisitPlan[];
  followUps: FollowUpOutcome[];
  handoffDraft: HandoffSummaryData | null;
  timeline: TimelineEntry[];
  accessibility: {
    largeText: boolean;
    highContrast: boolean;
    notificationsEnabled: boolean;
  };

  // Actions
  setLanguage: (lang: LanguageCode) => void;
  completeOnboarding: (lang: LanguageCode, scenarioKey?: ScenarioKey | null) => void;
  startNewSession: () => void;
  launchScenario: (scenarioKey: ScenarioKey) => { isEmergency: boolean };
  submitUserMessage: (text: string) => { isEmergency: boolean };
  updateFacts: (facts: StructuredFacts) => void;
  toggleActionTask: (taskId: string) => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  createVisitPlan: (input: {
    clinicSlug: string;
    scheduledDate: string;
    scheduledTime: string;
    notes?: string;
  }) => VisitPlan | null;
  updateVisitStatus: (visitId: string, status: AppointmentStatus) => void;
  rescheduleVisit: (visitId: string, newDate: string, newTime: string) => void;
  addReminder: (
    visitId: string,
    channel: ReminderSettings["channel"],
    scheduledFor: string
  ) => void;
  recordFollowUp: (input: {
    visitId: string;
    outcomeStatus: "attended" | "missed" | "symptoms_changed" | "reschedule";
    barrierReason?: BarrierReason | null;
    details?: string;
  }) => FollowUpOutcome;
  updateHandoffDraft: (draft: HandoffSummaryData) => void;
  setAccessibility: (patch: Partial<CarePilotState["accessibility"]>) => void;
  advanceDemoTime: (hours?: number) => void;
  resetDemo: () => void;
  deleteAllData: () => void;
}

function buildHandoffFromSession(session: NavigationSession | null, nowIso: string): HandoffSummaryData {
  const facts = session?.facts ?? createEmptyFacts();
  return {
    patient_name: "Sample Patient (Demo)",
    age_label: "24 years",
    chief_complaint:
      facts.symptoms.length > 0
        ? facts.symptoms.join(", ")
        : "General health check / patient-reported concerns",
    duration: facts.duration || "Not specified",
    onset: facts.onset || "Not specified",
    severity: facts.severity || "Not specified",
    symptoms: facts.symptoms,
    explicit_negatives: facts.explicit_negatives,
    unknowns: facts.unknowns,
    medications: facts.medications,
    questions_for_doctor: [
      "What basic tests or vitals check would you recommend first?",
      "What warning signs should prompt an earlier review?",
    ],
    additional_notes: "Prepared via CarePilot (non-clinical navigation summary, sample data).",
    urgency_tier: session?.assessment?.urgency_tier,
    generated_at: nowIso,
  };
}

export const useCarePilotStore = create<CarePilotState>()(
  persist(
    (set, get) => ({
      language: "en",
      consentGranted: false,
      onboardingCompleted: false,
      demoClockIso: INITIAL_DEMO_CLOCK,
      activeScenarioKey: null,
      session: null,
      preferences: DEFAULT_PREFERENCES,
      visitPlans: [],
      followUps: [],
      handoffDraft: null,
      timeline: [],
      accessibility: {
        largeText: false,
        highContrast: false,
        notificationsEnabled: true,
      },

      setLanguage: (lang) =>
        set((state) => ({
          language: lang,
          preferences: { ...state.preferences, preferred_language: lang },
        })),

      completeOnboarding: (lang, scenarioKey) => {
        set({
          language: lang,
          consentGranted: true,
          onboardingCompleted: true,
          preferences: { ...get().preferences, preferred_language: lang },
        });
        if (scenarioKey) {
          get().launchScenario(scenarioKey);
        } else {
          get().startNewSession();
        }
      },

      startNewSession: () => {
        const now = get().demoClockIso;
        const lang = get().language;
        const greeting =
          lang === "hi"
            ? "नमस्ते! कृपया बताएं कि आप कैसा महसूस कर रहे हैं। आप लिख सकते हैं या माइक से बोल सकते हैं।"
            : "Hello! Tell me what you're feeling today in your own words. You can type or use voice input in English, Hindi, or Hinglish.";

        const freshSession: NavigationSession = {
          id: uid("sess"),
          scenario_key: null,
          language: lang,
          status: "active",
          turns: [
            {
              id: uid("turn"),
              role: "assistant",
              content: greeting,
              timestamp: now,
            },
          ],
          facts: createEmptyFacts(),
          asked_question_ids: [],
          current_question: null,
          assessment: null,
          action_plan: null,
          safety_result: null,
          created_at: now,
          updated_at: now,
        };

        set({
          activeScenarioKey: null,
          session: freshSession,
        });
      },

      launchScenario: (scenarioKey) => {
        const state = get();
        const now = state.demoClockIso;
        const lang = state.language;

        if (scenarioKey === "missed_replan") {
          const { assessment, actionPlan } = buildAssessmentAndPlan(
            "fatigue_dizziness",
            extractFactsFromText(
              "I have been feeling extremely tired for the last three weeks and occasionally feel dizzy when I stand up."
            ),
            lang
          );
          const facts = extractFactsFromText(
            "I have been feeling extremely tired for the last three weeks and occasionally feel dizzy when I stand up."
          );
          facts.explicit_negatives = ["Chest pain", "Shortness of breath", "Fainting"];

          const sess: NavigationSession = {
            id: uid("sess-c"),
            scenario_key: "fatigue_dizziness",
            language: lang,
            status: "assessed",
            turns: [
              {
                id: uid("t"),
                role: "user",
                content:
                  "I have been feeling extremely tired for the last three weeks and occasionally feel dizzy when I stand up.",
                timestamp: now,
              },
              {
                id: uid("t"),
                role: "assistant",
                content: assessment.summary,
                timestamp: now,
              },
            ],
            facts,
            asked_question_ids: ["q_red_flags"],
            current_question: null,
            assessment,
            action_plan: actionPlan,
            safety_result: null,
            created_at: now,
            updated_at: now,
          };

          const demoClinic = (clinicsData as RawClinic[]).find(
            (c) => c.slug === "aarogya-sandhya-clinic"
          )!;
          const pastVisit: VisitPlan = {
            id: uid("visit-c"),
            clinic_slug: demoClinic.slug,
            clinic_name: demoClinic.name,
            clinic_address: demoClinic.address,
            consultation_mode: demoClinic.consultation_mode,
            scheduled_date: "2026-12-12",
            scheduled_time: "07:30 PM",
            estimated_fee_paise: demoClinic.consultation_fee_paise,
            status: "Simulated Request",
            notes: "Scenario C demo visit awaiting post-visit follow-up check-in.",
            reminders: [
              {
                id: uid("rem"),
                channel: "in_app",
                scheduled_for: "2026-12-12T17:30:00+05:30",
                status: "Sent (Demo)",
              },
            ],
            is_simulated: true,
            created_at: "2026-12-12T10:00:00+05:30",
            updated_at: "2026-12-12T17:30:00+05:30",
          };

          set({
            activeScenarioKey: "missed_replan",
            consentGranted: true,
            onboardingCompleted: true,
            session: sess,
            preferences: { ...DEFAULT_PREFERENCES, preferred_language: lang },
            visitPlans: [pastVisit],
            followUps: [],
            handoffDraft: buildHandoffFromSession(sess, now),
            timeline: [
              {
                id: uid("tl"),
                type: "symptom",
                title: "Scenario C loaded: Fatigue & Dizziness",
                description: "3 weeks fatigue + standing dizziness assessed as AMBER (72h).",
                timestamp: "2026-12-12T09:30:00+05:30",
                badge: "AMBER",
              },
              {
                id: uid("tl"),
                type: "appointment",
                title: `Visit planned at ${demoClinic.name}`,
                description: "Scheduled 12 Dec 2026, 07:30 PM (Simulated Request — follow-up pending).",
                timestamp: "2026-12-12T10:00:00+05:30",
                badge: "Pending Follow-Up",
              },
            ],
          });
          return { isEmergency: false };
        }

        const scenario = casesData.scenarios.find((s) => s.key === scenarioKey);
        get().startNewSession();
        set({
          activeScenarioKey: scenarioKey,
          consentGranted: true,
          onboardingCompleted: true,
        });

        if (scenario) {
          return get().submitUserMessage(scenario.initial_prompt);
        }
        return { isEmergency: false };
      },

      submitUserMessage: (text) => {
        const state = get();
        const now = state.demoClockIso;
        const lang = state.language;
        const trimmed = text.trim();
        if (!trimmed) return { isEmergency: false };

        let currentSession = state.session;
        if (!currentSession) {
          get().startNewSession();
          currentSession = get().session!;
        }

        // 1. Deterministic RED safety gate runs synchronously FIRST
        const safetyResult = runSafetyGate(trimmed);
        const userTurn = {
          id: uid("turn"),
          role: "user" as const,
          content: trimmed,
          timestamp: now,
          question_id: currentSession.current_question?.id,
          is_emergency_trigger: safetyResult.is_emergency,
        };

        const updatedFacts = extractFactsFromText(
          trimmed,
          currentSession.facts,
          currentSession.current_question?.id
        );

        if (safetyResult.is_emergency) {
          const blockedSession: NavigationSession = {
            ...currentSession,
            scenario_key: "chest_pain_emergency",
            status: "emergency_blocked",
            turns: [...currentSession.turns, userTurn],
            facts: updatedFacts,
            current_question: null,
            assessment: null,
            action_plan: null,
            safety_result: safetyResult,
            updated_at: now,
          };

          set((prev) => ({
            session: blockedSession,
            timeline: [
              {
                id: uid("tl"),
                type: "emergency",
                title: "RED Emergency Gate Triggered",
                description:
                  "Potential emergency symptoms detected. Directed immediately to India helpline 112. Clinic search disabled.",
                timestamp: now,
                badge: "RED · 112",
              },
              ...prev.timeline,
            ],
          }));
          return { isEmergency: true };
        }

        // 2. Non-emergency flow
        const scenarioKey = detectScenarioKey(trimmed, currentSession.scenario_key);
        const askedIds = currentSession.current_question
          ? [...currentSession.asked_question_ids, currentSession.current_question.id]
          : [...currentSession.asked_question_ids];

        const nextQ = getNextAdaptiveQuestion(scenarioKey, askedIds.length, lang);

        if (nextQ) {
          const assistantTurn = {
            id: uid("turn"),
            role: "assistant" as const,
            content: nextQ.text,
            timestamp: now,
            question_id: nextQ.id,
            quick_replies: nextQ.quick_replies,
          };

          const updatedSession: NavigationSession = {
            ...currentSession,
            scenario_key: scenarioKey,
            status: "active",
            turns: [...currentSession.turns, userTurn, assistantTurn],
            facts: updatedFacts,
            asked_question_ids: askedIds,
            current_question: nextQ,
            updated_at: now,
          };

          set({ session: updatedSession });
          return { isEmergency: false };
        }

        // 3. Intake complete -> build deterministic assessment + action plan
        const { assessment, actionPlan } = buildAssessmentAndPlan(scenarioKey, updatedFacts, lang);
        const assistantTurn = {
          id: uid("turn"),
          role: "assistant" as const,
          content: assessment.summary,
          timestamp: now,
        };

        const completedSession: NavigationSession = {
          ...currentSession,
          scenario_key: scenarioKey,
          status: "assessed",
          turns: [...currentSession.turns, userTurn, assistantTurn],
          facts: updatedFacts,
          asked_question_ids: askedIds,
          current_question: null,
          assessment,
          action_plan: actionPlan,
          safety_result: null,
          updated_at: now,
        };

        set((prev) => ({
          session: completedSession,
          handoffDraft: buildHandoffFromSession(completedSession, now),
          timeline: [
            {
              id: uid("tl"),
              type: "assessment",
              title: `Assessment: ${assessment.urgency_tier} (${assessment.recommended_timeframe})`,
              description: assessment.summary,
              timestamp: now,
              badge: assessment.urgency_tier,
            },
            {
              id: uid("tl"),
              type: "symptom",
              title: "Symptom intake completed",
              description:
                updatedFacts.symptoms.length > 0
                  ? updatedFacts.symptoms.join(", ")
                  : "Patient-reported concern captured",
              timestamp: now,
            },
            ...prev.timeline,
          ],
        }));

        return { isEmergency: false };
      },

      updateFacts: (facts) =>
        set((state) => {
          if (!state.session) return state;
          const updatedSession = {
            ...state.session,
            facts,
            updated_at: state.demoClockIso,
          };
          return {
            session: updatedSession,
            handoffDraft: buildHandoffFromSession(updatedSession, state.demoClockIso),
          };
        }),

      toggleActionTask: (taskId) =>
        set((state) => {
          if (!state.session?.action_plan) return state;
          const tasks = state.session.action_plan.tasks.map((t) =>
            t.id === taskId ? { ...t, completed: !t.completed } : t
          );
          return {
            session: {
              ...state.session,
              action_plan: { ...state.session.action_plan, tasks },
              updated_at: state.demoClockIso,
            },
          };
        }),

      updatePreferences: (prefs) =>
        set((state) => ({
          preferences: { ...state.preferences, ...prefs },
        })),

      createVisitPlan: ({ clinicSlug, scheduledDate, scheduledTime, notes }) => {
        const clinic = (clinicsData as RawClinic[]).find((c) => c.slug === clinicSlug);
        if (!clinic) return null;
        const now = get().demoClockIso;

        const plan: VisitPlan = {
          id: uid("visit"),
          clinic_slug: clinic.slug,
          clinic_name: clinic.name,
          clinic_address: clinic.address,
          consultation_mode: clinic.consultation_mode,
          scheduled_date: scheduledDate,
          scheduled_time: scheduledTime,
          estimated_fee_paise: clinic.consultation_fee_paise + clinic.registration_fee_paise,
          status: "Planned",
          notes,
          reminders: [
            {
              id: uid("rem"),
              channel: "in_app",
              scheduled_for: `${scheduledDate}T17:00:00+05:30`,
              status: "Scheduled (Demo)",
            },
          ],
          is_simulated: true,
          created_at: now,
          updated_at: now,
        };

        set((prev) => ({
          visitPlans: [plan, ...prev.visitPlans],
          timeline: [
            {
              id: uid("tl"),
              type: "appointment",
              title: `Visit planned: ${clinic.name}`,
              description: `${scheduledDate} at ${scheduledTime} (Simulated Demo Plan)`,
              timestamp: now,
              badge: "Planned",
            },
            ...prev.timeline,
          ],
        }));

        return plan;
      },

      updateVisitStatus: (visitId, status) =>
        set((state) => {
          const safeStatus: AppointmentStatus =
            status === ("Confirmed" as AppointmentStatus) ? "Simulated Request" : status;
          const now = state.demoClockIso;
          const visitPlans = state.visitPlans.map((v) =>
            v.id === visitId ? { ...v, status: safeStatus, updated_at: now } : v
          );
          const target = visitPlans.find((v) => v.id === visitId);
          return {
            visitPlans,
            timeline: target
              ? [
                  {
                    id: uid("tl"),
                    type: "appointment",
                    title: `Visit status updated: ${safeStatus}`,
                    description: `${target.clinic_name} (${target.scheduled_date} ${target.scheduled_time})`,
                    timestamp: now,
                    badge: safeStatus,
                  },
                  ...state.timeline,
                ]
              : state.timeline,
          };
        }),

      rescheduleVisit: (visitId, newDate, newTime) =>
        set((state) => {
          const now = state.demoClockIso;
          const visitPlans = state.visitPlans.map((v) =>
            v.id === visitId
              ? {
                  ...v,
                  scheduled_date: newDate,
                  scheduled_time: newTime,
                  status: "Rescheduled" as AppointmentStatus,
                  updated_at: now,
                }
              : v
          );
          const target = visitPlans.find((v) => v.id === visitId);
          return {
            visitPlans,
            timeline: target
              ? [
                  {
                    id: uid("tl"),
                    type: "appointment",
                    title: `Visit rescheduled: ${target.clinic_name}`,
                    description: `New slot: ${newDate} at ${newTime}`,
                    timestamp: now,
                    badge: "Rescheduled",
                  },
                  ...state.timeline,
                ]
              : state.timeline,
          };
        }),

      addReminder: (visitId, channel, scheduledFor) =>
        set((state) => ({
          visitPlans: state.visitPlans.map((v) =>
            v.id === visitId
              ? {
                  ...v,
                  reminders: [
                    ...v.reminders,
                    {
                      id: uid("rem"),
                      channel,
                      scheduled_for: scheduledFor,
                      status: "Scheduled (Demo)",
                    },
                  ],
                  updated_at: state.demoClockIso,
                }
              : v
          ),
        })),

      recordFollowUp: ({ visitId, outcomeStatus, barrierReason, details }) => {
        const state = get();
        const now = state.demoClockIso;
        const evalResult = evaluateFollowUp(outcomeStatus, barrierReason);

        const outcome: FollowUpOutcome = {
          id: uid("fu"),
          visit_plan_id: visitId,
          outcome_status: outcomeStatus,
          barrier_reason: barrierReason ?? null,
          details,
          next_action: evalResult.next_action,
          recommendation_message: evalResult.message,
          suggested_preference_updates: evalResult.suggested_preference_updates,
          requires_resafety: evalResult.requires_resafety,
          recorded_at: now,
        };

        const mappedStatus: AppointmentStatus =
          outcomeStatus === "attended"
            ? "Attended"
            : outcomeStatus === "missed"
              ? "Missed"
              : outcomeStatus === "reschedule"
                ? "Rescheduled"
                : "Planned";

        set((prev) => ({
          followUps: [outcome, ...prev.followUps],
          visitPlans: prev.visitPlans.map((v) =>
            v.id === visitId ? { ...v, status: mappedStatus, updated_at: now } : v
          ),
          preferences: {
            ...prev.preferences,
            ...evalResult.suggested_preference_updates,
          },
          timeline: [
            {
              id: uid("tl"),
              type: "follow_up",
              title: `Follow-up recorded: ${outcomeStatus.replace("_", " ")}`,
              description: evalResult.message,
              timestamp: now,
              badge: mappedStatus,
            },
            ...prev.timeline,
          ],
        }));

        return outcome;
      },

      updateHandoffDraft: (draft) => set({ handoffDraft: draft }),

      setAccessibility: (patch) =>
        set((state) => ({
          accessibility: { ...state.accessibility, ...patch },
        })),

      advanceDemoTime: (hours = 24) =>
        set((state) => {
          const nextClock = addHoursIso(state.demoClockIso, hours);
          // Note: Advancing time marks scheduled reminders as Sent (Demo),
          // but NEVER auto-marks an unanswered visit as "Missed".
          const updatedPlans = state.visitPlans.map((plan) => ({
            ...plan,
            reminders: plan.reminders.map((r) => ({
              ...r,
              status: "Sent (Demo)" as const,
            })),
          }));

          return {
            demoClockIso: nextClock,
            visitPlans: updatedPlans,
            timeline: [
              {
                id: uid("tl"),
                type: "plan",
                title: `Demo clock advanced (+${hours}h)`,
                description:
                  "Pending reminders marked sent (demo). Unanswered visits remain pending follow-up rather than auto-marked Missed.",
                timestamp: nextClock,
                badge: "Demo Time",
              },
              ...state.timeline,
            ],
          };
        }),

      resetDemo: () =>
        set({
          demoClockIso: INITIAL_DEMO_CLOCK,
          activeScenarioKey: null,
          session: null,
          preferences: DEFAULT_PREFERENCES,
          visitPlans: [],
          followUps: [],
          handoffDraft: null,
          timeline: [],
        }),

      deleteAllData: () => {
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("carepilot-demo-store-v1");
        }
        set({
          language: "en",
          consentGranted: false,
          onboardingCompleted: false,
          demoClockIso: INITIAL_DEMO_CLOCK,
          activeScenarioKey: null,
          session: null,
          preferences: DEFAULT_PREFERENCES,
          visitPlans: [],
          followUps: [],
          handoffDraft: null,
          timeline: [],
          accessibility: {
            largeText: false,
            highContrast: false,
            notificationsEnabled: true,
          },
        });
      },
    }),
    {
      name: "carepilot-demo-store-v1",
    }
  )
);
