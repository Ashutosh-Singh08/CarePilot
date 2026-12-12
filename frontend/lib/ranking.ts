import { estimateClinicCost } from "@/lib/cost";
import { formatHour12, formatPaiseToInr } from "@/lib/format";
import type {
  ClinicRankingResponse,
  ClinicSlot,
  RankedClinic,
  RawClinic,
  SortByOption,
  UserPreferences,
} from "@/types";

/**
 * Bayesian-adjusted rating to prevent single-review clinics from dominating.
 * Formula: (reviewCount * avgRating + 20 * 3.8) / (reviewCount + 20)
 */
export function bayesianAdjustedRating(averageRating: number, reviewCount: number): number {
  return (reviewCount * averageRating + 20 * 3.8) / (reviewCount + 20);
}

function getCompatibleSlots(clinic: RawClinic, preferredAfterHour: number): ClinicSlot[] {
  return (clinic.slots ?? []).filter((s) => Number(s.hour) >= preferredAfterHour);
}

interface WeightedComponent {
  key: "cost" | "availability" | "proximity" | "quality" | "personal_fit";
  weight: number;
  value: number | null;
}

/**
 * Computes weighted score in [0, 1] and proportionally redistributes weights
 * whenever an optional component score is missing (null).
 */
function computeWeightedScore(components: WeightedComponent[]): number {
  const available = components.filter((c) => c.value !== null);
  const weightSum = available.reduce((acc, c) => acc + c.weight, 0);
  if (weightSum <= 0) return 0;

  return available.reduce((acc, c) => {
    const redistributedWeight = c.weight / weightSum;
    return acc + redistributedWeight * (c.value as number);
  }, 0);
}

/**
 * Deterministic hard-filtering + explainable weighted ranking.
 * Weights: 0.30 Cost + 0.25 Availability + 0.20 Proximity + 0.15 Quality + 0.10 Personal Fit.
 */
export function filterAndRankClinics(
  clinics: RawClinic[],
  preferences: UserPreferences,
  requiredSpecialty = "General Physician",
  sortBy: SortByOption = "best"
): ClinicRankingResponse {
  const maxBudgetPaise = Number(preferences.max_budget_paise ?? 50000);
  const preferredAfterHour = Number(preferences.preferred_after_hour ?? 19);
  const maxDistanceKm = Number(preferences.max_distance_km ?? 3.0);
  const preferredLang = preferences.preferred_language ?? "en";
  const preferredMode = preferences.consultation_mode ?? "in_person";
  const schemePref = preferences.scheme_preference ?? null;

  const compatible: RankedClinic[] = [];
  const ineligible: RankedClinic[] = [];
  const blockingCounts: Record<string, number> = {
    budget: 0,
    hours: 0,
    distance: 0,
    language: 0,
    mode: 0,
    scheme: 0,
    specialty: 0,
  };

  for (const clinic of clinics) {
    const cost = estimateClinicCost(clinic);
    const reasonsBlocked: string[] = [];

    // 1. Specialty check
    const specialties = clinic.specialties ?? [];
    if (
      requiredSpecialty &&
      !specialties.includes(requiredSpecialty) &&
      !specialties.includes("General Physician")
    ) {
      reasonsBlocked.push(`Does not offer ${requiredSpecialty}`);
      blockingCounts.specialty += 1;
    }

    // 2. Consultation mode check
    const mode = clinic.consultation_mode ?? "in_person";
    if (preferredMode !== "any" && mode !== preferredMode) {
      reasonsBlocked.push(`Consultation mode is ${mode} (requested ${preferredMode})`);
      blockingCounts.mode += 1;
    }

    // 3. Budget check (consultation + registration fee)
    const directFeePaise = cost.consultation_fee_paise + cost.registration_fee_paise;
    if (directFeePaise > maxBudgetPaise) {
      reasonsBlocked.push(
        `Fee ${formatPaiseToInr(directFeePaise)} exceeds ${formatPaiseToInr(maxBudgetPaise)} budget`
      );
      blockingCounts.budget += 1;
    }

    // 4. Distance check (online has 0 km)
    const dist = Number(clinic.distance_km ?? 0);
    if (mode !== "online" && dist > maxDistanceKm) {
      reasonsBlocked.push(`${dist} km exceeds ${maxDistanceKm} km limit`);
      blockingCounts.distance += 1;
    }

    // 5. Language check
    if (!(clinic.languages ?? []).includes(preferredLang)) {
      reasonsBlocked.push(`Language '${preferredLang}' not listed`);
      blockingCounts.language += 1;
    }

    // 6. Preferred hours / slot availability check
    const matchingSlots = getCompatibleSlots(clinic, preferredAfterHour);
    if (matchingSlots.length === 0) {
      reasonsBlocked.push(
        `Outside requested hours (no slots at/after ${formatHour12(preferredAfterHour)})`
      );
      blockingCounts.hours += 1;
    }

    // 7. Scheme check
    if (schemePref && !(clinic.schemes_accepted ?? []).includes(schemePref)) {
      reasonsBlocked.push(`Scheme '${schemePref}' not accepted`);
      blockingCounts.scheme += 1;
    }

    if (reasonsBlocked.length > 0) {
      ineligible.push({
        ...clinic,
        cost_breakdown: cost,
        status: "ineligible",
        blocking_reasons: reasonsBlocked,
      });
      continue;
    }

    // Normalized component scores [0, 1]
    const costScore =
      maxBudgetPaise > 0
        ? Math.max(0, 1 - directFeePaise / maxBudgetPaise)
        : directFeePaise === 0
          ? 1
          : 0;

    const earliestSlot = [...matchingSlots].sort((a, b) => a.hour - b.hour)[0];
    const availScore = Math.min(
      1,
      Math.max(0, 1 - (earliestSlot.hour - preferredAfterHour) / 6)
    );

    const proxScore =
      mode === "online"
        ? 1
        : clinic.distance_km === undefined || clinic.distance_km === null
          ? null
          : Math.max(0, 1 - dist / Math.max(maxDistanceKm, 0.1));

    const hasRating =
      typeof clinic.average_rating === "number" && typeof clinic.review_count === "number";
    const adjRating = hasRating
      ? bayesianAdjustedRating(clinic.average_rating, clinic.review_count)
      : null;
    const qualityScore =
      adjRating !== null ? Math.min(1, Math.max(0, (adjRating - 1) / 4)) : null;

    const fitScore = (clinic.languages ?? []).includes(preferredLang) ? 1.0 : 0.5;

    const totalScore = computeWeightedScore([
      { key: "cost", weight: 0.3, value: costScore },
      { key: "availability", weight: 0.25, value: availScore },
      { key: "proximity", weight: 0.2, value: proxScore },
      { key: "quality", weight: 0.15, value: qualityScore },
      { key: "personal_fit", weight: 0.1, value: fitScore },
    ]);

    const reasonParts: string[] = [];
    if (directFeePaise === 0) {
      reasonParts.push("₹0 consultation fee");
    } else {
      reasonParts.push(
        `${formatPaiseToInr(directFeePaise)} fee is within your ${formatPaiseToInr(maxBudgetPaise)} budget`
      );
    }
    reasonParts.push(`available at ${earliestSlot.label}`);
    if (mode === "online") {
      reasonParts.push("online from home");
    } else {
      reasonParts.push(`only ${dist} km away`);
    }

    compatible.push({
      ...clinic,
      cost_breakdown: cost,
      status: "compatible",
      matching_slots: matchingSlots,
      next_available_slot: earliestSlot.label,
      earliest_slot_hour: earliestSlot.hour,
      adjusted_rating: adjRating !== null ? Number(adjRating.toFixed(2)) : undefined,
      score: Number(totalScore.toFixed(4)),
      score_breakdown: {
        cost: Number(costScore.toFixed(2)),
        availability: Number(availScore.toFixed(2)),
        proximity: Number((proxScore ?? 0).toFixed(2)),
        quality: Number((qualityScore ?? 0).toFixed(2)),
        personal_fit: Number(fitScore.toFixed(2)),
      },
      recommendation_reason: `Recommended because ${reasonParts.join(", ")}.`,
    });
  }

  // Deterministic sorting
  compatible.sort((a, b) => {
    if (sortBy === "lowest_cost") {
      const diff = a.cost_breakdown.known_total_paise - b.cost_breakdown.known_total_paise;
      return diff !== 0 ? diff : (b.score ?? 0) - (a.score ?? 0);
    }
    if (sortBy === "nearest") {
      const diff = a.distance_km - b.distance_km;
      return diff !== 0 ? diff : (b.score ?? 0) - (a.score ?? 0);
    }
    if (sortBy === "earliest") {
      const diff = (a.earliest_slot_hour ?? 99) - (b.earliest_slot_hour ?? 99);
      return diff !== 0 ? diff : (b.score ?? 0) - (a.score ?? 0);
    }
    return (b.score ?? 0) - (a.score ?? 0);
  });

  // Alternative options (e.g., online teleconsultation when user asked in_person)
  const alternativeOptions = ineligible.filter((c) => {
    const reasons = c.blocking_reasons ?? [];
    const onlyModeBlocked = reasons.length === 1 && reasons[0].includes("Consultation mode");
    const directFee = c.cost_breakdown.consultation_fee_paise + c.cost_breakdown.registration_fee_paise;
    return (
      onlyModeBlocked &&
      directFee <= maxBudgetPaise &&
      getCompatibleSlots(c, preferredAfterHour).length > 0
    );
  });

  let blockingSummary: string | null = null;
  if (compatible.length === 0) {
    const entries = Object.entries(blockingCounts).sort((a, b) => b[1] - a[1]);
    const topBlocker = entries[0]?.[0] ?? "preferences";
    blockingSummary = `No clinics matched all of your current filters. Primary blocker: ${topBlocker}. Adjust your budget, hours, distance, or consultation mode below—CarePilot will not change your preferences without asking.`;
  }

  return {
    compatible_options: compatible,
    alternative_options: alternativeOptions,
    ineligible_options: ineligible,
    blocking_summary: blockingSummary,
    blocking_counts: blockingCounts,
  };
}
