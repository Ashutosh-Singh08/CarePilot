import { filterAndRankClinics } from "@/lib/ranking";
import clinicsData from "@/mocks/clinics/clinics.json";
import type {
  ClinicRankingResponse,
  RawClinic,
  SortByOption,
  UserPreferences,
} from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${res.statusText}`);
  }
  return (await res.json()) as T;
}

/**
 * Typed API service layer following /api/v1/* shapes.
 * When NEXT_PUBLIC_DEMO_MODE=true, serves deterministic fixture-backed responses locally
 * so screens never depend on backend availability.
 */
export const carePilotApi = {
  isDemoMode: IS_DEMO_MODE,

  async getRankedClinics(params: {
    preferences: UserPreferences;
    requiredSpecialty?: string;
    sortBy?: SortByOption;
  }): Promise<ClinicRankingResponse> {
    if (IS_DEMO_MODE) {
      return filterAndRankClinics(
        clinicsData as RawClinic[],
        params.preferences,
        params.requiredSpecialty ?? "General Physician",
        params.sortBy ?? "best"
      );
    }
    return apiFetch<ClinicRankingResponse>("/options", {
      method: "POST",
      body: JSON.stringify({
        preferences: params.preferences,
        required_specialty: params.requiredSpecialty ?? "General Physician",
        sort_by: params.sortBy ?? "best",
      }),
    });
  },

  async getClinicBySlug(slug: string): Promise<RawClinic | null> {
    if (IS_DEMO_MODE) {
      return (clinicsData as RawClinic[]).find((c) => c.slug === slug) ?? null;
    }
    return apiFetch<RawClinic | null>(`/clinics/${encodeURIComponent(slug)}`);
  },
};
