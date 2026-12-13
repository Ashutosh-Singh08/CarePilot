"use client";

import { useQuery } from "@tanstack/react-query";
import { carePilotApi } from "@/services/apiClient";
import type { SortByOption, UserPreferences } from "@/types";

export function useClinicsQuery(
  preferences: UserPreferences,
  requiredSpecialty = "General Physician",
  sortBy: SortByOption = "best"
) {
  return useQuery({
    queryKey: ["clinics", preferences, requiredSpecialty, sortBy],
    queryFn: () =>
      carePilotApi.getRankedClinics({
        preferences,
        requiredSpecialty,
        sortBy,
      }),
    staleTime: 30_000,
  });
}

export function useClinicDetailQuery(slug: string) {
  return useQuery({
    queryKey: ["clinic", slug],
    queryFn: () => carePilotApi.getClinicBySlug(slug),
    enabled: Boolean(slug),
  });
}
