import type { BarrierReason, UserPreferences } from "@/types";

export interface FollowUpEvaluation {
  next_action: string;
  message: string;
  suggested_preference_updates: Partial<UserPreferences>;
  requires_resafety: boolean;
}

export function evaluateFollowUp(
  outcomeStatus: "attended" | "missed" | "symptoms_changed" | "reschedule",
  barrierReason?: BarrierReason | null
): FollowUpEvaluation {
  if (outcomeStatus === "attended") {
    return {
      next_action: "record_outcome",
      message:
        "Glad you visited the doctor! Your outcome has been recorded in your Symptom Timeline.",
      suggested_preference_updates: {},
      requires_resafety: false,
    };
  }

  if (outcomeStatus === "symptoms_changed") {
    return {
      next_action: "return_to_safety_screening",
      message:
        "Because your symptoms changed, CarePilot will run a fresh safety screening first before suggesting care.",
      suggested_preference_updates: {},
      requires_resafety: true,
    };
  }

  const barrierMap: Record<BarrierReason, Omit<FollowUpEvaluation, "requires_resafety">> = {
    too_expensive: {
      next_action: "search_lower_cost",
      message:
        "We understand cost was a barrier. Let's update your budget cap to ₹200 and surface ₹0 government or subsidised options.",
      suggested_preference_updates: { max_budget_paise: 20000 },
    },
    no_time: {
      next_action: "search_different_hours",
      message:
        "Schedule didn't work? Let's shift your preferred time window or include evening and online options.",
      suggested_preference_updates: { preferred_after_hour: 20, consultation_mode: "any" },
    },
    transportation: {
      next_action: "search_closer_or_online",
      message:
        "Let's narrow your distance to 1.5 km or include online teleconsultation from home.",
      suggested_preference_updates: { max_distance_km: 1.5, consultation_mode: "any" },
    },
    clinic_unavailable: {
      next_action: "search_alternative_clinic",
      message:
        "Let's show the next highest-ranked compatible clinic with open slots.",
      suggested_preference_updates: {},
    },
    fear_anxiety: {
      next_action: "offer_teleconsult_or_handoff",
      message:
        "It's okay to feel anxious. You can start with a private online consultation and bring your Doctor Handoff PDF.",
      suggested_preference_updates: { consultation_mode: "online" },
    },
    forgot: {
      next_action: "reschedule_with_earlier_reminder",
      message:
        "No problem—let's pick a new slot and add a calendar export plus an earlier reminder.",
      suggested_preference_updates: {},
    },
    other: {
      next_action: "reschedule",
      message: "Let's adjust your preferences and find a more convenient visit option.",
      suggested_preference_updates: {},
    },
  };

  const plan = barrierMap[barrierReason ?? "other"] ?? barrierMap.other;
  return {
    ...plan,
    requires_resafety: false,
  };
}
