import type { CostBreakdown, RawClinic } from "@/types";

/**
 * Deterministic paise-based transparent cost breakdown.
 * Never fabricates lab or medicine prices; explicitly labels excluded/unknown expenses.
 */
export function estimateClinicCost(clinic: RawClinic): CostBreakdown {
  const consultationPaise = Number(clinic.consultation_fee_paise ?? 0);
  const registrationPaise = Number(clinic.registration_fee_paise ?? 0);
  const travelPaise =
    clinic.estimated_travel_paise !== null && clinic.estimated_travel_paise !== undefined
      ? Number(clinic.estimated_travel_paise)
      : null;

  const knownTravelPaise = travelPaise ?? 0;
  const knownTotalPaise = consultationPaise + registrationPaise + knownTravelPaise;

  const unknownExpenses = [...(clinic.excluded_expenses ?? [])];
  if (travelPaise === null && clinic.consultation_mode !== "online") {
    unknownExpenses.push("Estimated transportation cost (Unknown / call to confirm)");
  }

  return {
    consultation_fee_paise: consultationPaise,
    registration_fee_paise: registrationPaise,
    estimated_travel_paise: travelPaise,
    known_total_paise: knownTotalPaise,
    known_total_inr: Number((knownTotalPaise / 100).toFixed(2)),
    unknown_or_excluded_expenses: unknownExpenses,
    last_verified_date: clinic.last_verified_date ?? "2026-12-01",
    is_synthetic_estimate: clinic.is_synthetic ?? true,
  };
}
