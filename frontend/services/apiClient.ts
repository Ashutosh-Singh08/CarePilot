import type {
  ClinicRankingResponse,
  RawClinic,
  SortByOption,
  UserPreferences,
} from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export interface LiveHospital {
  id: string;
  name: string;
  facility_type: "hospital" | "clinic" | "doctors" | string;
  is_government: boolean;
  has_emergency: boolean;
  operator: string | null;
  address: string;
  distance_km: number;
  lat: number;
  lon: number;
  phone: string | null;
  website: string | null;
  opening_hours: string | null;
  specialties: string[];
  price_status: "subsidized_govt" | "not_published";
  price_label: string;
  consultation_fee_paise: number | null;
  maps_url: string;
  source: string;
}

export interface LiveNearbyResponse {
  source: string;
  location_label: string;
  lat: number;
  lon: number;
  radius_km: number;
  total: number;
  pricing_note: string;
  hospitals: LiveHospital[];
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      if (body?.detail) detail = String(body.detail);
    } catch {
      // ignore non-json error body
    }
    throw new Error(`API error ${res.status}: ${detail}`);
  }
  return (await res.json()) as T;
}

export const carePilotApi = {
  isDemoMode: false,

  async getNearbyHospitals(params: {
    lat?: number;
    lon?: number;
    query?: string;
    radiusKm?: number;
    facilityType?: string;
    govtOnly?: boolean;
    emergencyOnly?: boolean;
    sortBy?: "nearest" | "govt_first" | "emergency" | "name";
    limit?: number;
  }): Promise<LiveNearbyResponse> {
    const sp = new URLSearchParams();
    if (params.lat !== undefined && params.lon !== undefined) {
      sp.set("lat", String(params.lat));
      sp.set("lon", String(params.lon));
    } else if (params.query) {
      sp.set("query", params.query);
    }
    if (params.radiusKm) sp.set("radius_km", String(params.radiusKm));
    if (params.facilityType && params.facilityType !== "all") {
      sp.set("facility_type", params.facilityType);
    }
    if (params.govtOnly) sp.set("govt_only", "true");
    if (params.emergencyOnly) sp.set("emergency_only", "true");
    if (params.sortBy) sp.set("sort_by", params.sortBy);
    if (params.limit) sp.set("limit", String(params.limit));

    return apiFetch<LiveNearbyResponse>(`/places/nearby?${sp.toString()}`);
  },

  async getRankedClinics(params: {
    preferences: UserPreferences;
    requiredSpecialty?: string;
    sortBy?: SortByOption;
  }): Promise<ClinicRankingResponse> {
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
    return apiFetch<RawClinic | null>(`/clinics/${encodeURIComponent(slug)}`);
  },
};
