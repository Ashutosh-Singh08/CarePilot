"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  MapPin,
  Navigation,
  Search,
  Phone,
  ExternalLink,
  Clock,
  ShieldAlert,
  Building2,
  Info,
  Loader2,
  IndianRupee,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorBanner, Skeleton } from "@/components/ui/States";
import { carePilotApi, type LiveHospital } from "@/services/apiClient";
import { useCarePilotStore } from "@/store/useCarePilotStore";

type FacilityFilter = "all" | "hospital" | "clinic" | "doctors";
type LiveSortBy = "nearest" | "govt_first" | "emergency" | "name";

export default function ClinicsPage() {
  const router = useRouter();
  const sessionStatus = useCarePilotStore((s) => s.session?.status);
  const storeLocation = useCarePilotStore((s) => s.preferences.location_label);

  const [searchInput, setSearchInput] = React.useState(storeLocation || "");
  const [activeQuery, setActiveQuery] = React.useState<string | null>(
    storeLocation || null
  );
  const [coords, setCoords] = React.useState<{ lat: number; lon: number } | null>(
    null
  );
  const [geoLoading, setGeoLoading] = React.useState(false);
  const [geoError, setGeoError] = React.useState<string | null>(null);

  const [radiusKm, setRadiusKm] = React.useState<number>(5);
  const [facilityType, setFacilityType] = React.useState<FacilityFilter>("all");
  const [govtOnly, setGovtOnly] = React.useState(false);
  const [emergencyOnly, setEmergencyOnly] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<LiveSortBy>("nearest");

  React.useEffect(() => {
    if (sessionStatus === "emergency_blocked") {
      router.replace("/emergency");
    }
  }, [sessionStatus, router]);

  const canFetch = Boolean(coords || (activeQuery && activeQuery.trim().length >= 2));

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: [
      "live-hospitals",
      coords?.lat,
      coords?.lon,
      activeQuery,
      radiusKm,
      facilityType,
      govtOnly,
      emergencyOnly,
      sortBy,
    ],
    queryFn: () =>
      carePilotApi.getNearbyHospitals({
        lat: coords?.lat,
        lon: coords?.lon,
        query: coords ? undefined : activeQuery ?? undefined,
        radiusKm,
        facilityType,
        govtOnly,
        emergencyOnly,
        sortBy,
        limit: 40,
      }),
    enabled: canFetch,
    staleTime: 60_000,
    retry: 1,
  });

  const handleUseMyLocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError("Geolocation is not supported by your browser. Search by area instead.");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        setActiveQuery(null);
        setCoords({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            "Location permission denied. Allow location access or search any city/area above."
          );
        } else {
          setGeoError("Could not detect GPS location. Try searching by city or area.");
        }
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchInput.trim();
    if (cleaned.length < 2) return;
    setGeoError(null);
    setCoords(null);
    setActiveQuery(cleaned);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text">
              Nearby Hospitals & Clinics
            </h1>
            <Badge variant="green">Live · OpenStreetMap</Badge>
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Real healthcare facilities near your live GPS location or any searched area. No sample or hardcoded clinics.
          </p>
        </div>
      </div>

      {/* Location Search & GPS Bar */}
      <Card className="p-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search area, city, or pincode (e.g., Connaught Place, Delhi)"
              className="min-h-[44px] w-full rounded-xl border border-border bg-bg pl-9 pr-3 text-sm text-text placeholder:text-text-secondary/70 focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="default" disabled={searchInput.trim().length < 2}>
              <Search className="h-4 w-4" />
              <span>Search</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={handleUseMyLocation}
              disabled={geoLoading}
            >
              {geoLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
              ) : (
                <Navigation className="h-4 w-4 text-primary" />
              )}
              <span>Use my location</span>
            </Button>
          </div>
        </form>

        {geoError && (
          <p className="mt-2.5 text-xs font-medium text-red">{geoError}</p>
        )}

        {/* Filters & Sort */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["all", "All"],
                ["hospital", "Hospitals"],
                ["clinic", "Clinics"],
                ["doctors", "Doctors"],
              ] as Array<[FacilityFilter, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFacilityType(value)}
                className={`min-h-[34px] rounded-lg border px-3 font-medium transition-colors ${
                  facilityType === value
                    ? "border-primary bg-teal-light text-primary-dark font-semibold"
                    : "border-border bg-bg text-text-secondary hover:text-text"
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setGovtOnly((v) => !v)}
              className={`min-h-[34px] rounded-lg border px-3 font-medium transition-colors ${
                govtOnly
                  ? "border-primary bg-teal-light text-primary-dark font-semibold"
                  : "border-border bg-bg text-text-secondary hover:text-text"
              }`}
            >
              Govt / Public
            </button>

            <button
              type="button"
              onClick={() => setEmergencyOnly((v) => !v)}
              className={`min-h-[34px] rounded-lg border px-3 font-medium transition-colors ${
                emergencyOnly
                  ? "border-red bg-red-soft text-red font-semibold"
                  : "border-border bg-bg text-text-secondary hover:text-text"
              }`}
            >
              Emergency
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-1.5 font-medium text-text-secondary">
              <span>Radius:</span>
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="min-h-[34px] rounded-lg border border-border bg-bg px-2 text-xs font-semibold text-text"
              >
                <option value={2}>2 km</option>
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
                <option value={15}>15 km</option>
              </select>
            </label>

            <label className="flex items-center gap-1.5 font-medium text-text-secondary">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as LiveSortBy)}
                className="min-h-[34px] rounded-lg border border-border bg-bg px-2 text-xs font-semibold text-text"
              >
                <option value="nearest">Nearest</option>
                <option value="govt_first">Govt / Public first</option>
                <option value="emergency">Emergency first</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </label>
          </div>
        </div>
      </Card>

      {/* Honest pricing note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-text-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          <span className="font-semibold text-text">Real Pricing Policy:</span>{" "}
          Live OPD consultation fees are not publicly exposed by OpenStreetMap or Google Places APIs.
          CarePilot never fabricates prices — government/public facilities are marked subsidized,
          and private hospitals show <em>fee not published</em> with direct call & map links so you can verify before visiting.
        </p>
      </div>

      {/* Results header */}
      {data && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <p className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            <span>
              Showing <strong className="text-text">{data.total}</strong> real facilities within{" "}
              <strong className="text-text">{data.radius_km} km</strong> of{" "}
              <strong className="text-text">{data.location_label}</strong>
            </span>
          </p>
          {isFetching && (
            <span className="inline-flex items-center gap-1 text-primary">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Refreshing...
            </span>
          )}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
      )}

      {/* Error */}
      {isError && (
        <ErrorBanner
          title="Could not fetch live nearby hospitals"
          description={
            error instanceof Error
              ? error.message
              : "Make sure the CarePilot backend is running on http://localhost:8000."
          }
          action={
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-red px-3 py-1.5 text-xs font-semibold text-white"
            >
              Retry
            </button>
          }
        />
      )}

      {/* Empty */}
      {data && data.hospitals.length === 0 && !isLoading && (
        <Card className="p-8 text-center">
          <Building2 className="mx-auto h-8 w-8 text-text-secondary" />
          <h2 className="mt-3 text-base font-semibold text-text">
            No matching facilities found
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Try increasing the search radius to 10–15 km or clearing the Govt / Emergency filter.
          </p>
        </Card>
      )}

      {/* Live Hospital Cards */}
      {data && data.hospitals.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.hospitals.map((h) => (
            <LiveHospitalCard key={h.id} hospital={h} />
          ))}
        </div>
      )}
    </div>
  );
}

function LiveHospitalCard({ hospital }: { hospital: LiveHospital }) {
  return (
    <Card className="flex flex-col justify-between p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="neutral">
                {hospital.facility_type.charAt(0).toUpperCase() +
                  hospital.facility_type.slice(1)}
              </Badge>
              {hospital.is_government && <Badge variant="green">Govt / Public</Badge>}
              {hospital.has_emergency && (
                <Badge variant="red">
                  <ShieldAlert className="mr-1 h-3 w-3" />
                  Emergency
                </Badge>
              )}
            </div>
            <h2 className="mt-2 text-base font-bold text-text">{hospital.name}</h2>
          </div>

          <span className="shrink-0 rounded-xl bg-teal-light px-2.5 py-1 text-xs font-bold text-primary-dark">
            {hospital.distance_km.toFixed(1)} km
          </span>
        </div>

        <div className="mt-3 space-y-1.5 text-xs text-text-secondary">
          <p className="flex items-start gap-1.5">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-secondary" />
            <span>{hospital.address}</span>
          </p>

          {hospital.opening_hours && (
            <p className="flex items-start gap-1.5">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-secondary" />
              <span>{hospital.opening_hours}</span>
            </p>
          )}
        </div>

        {/* Honest Pricing Box */}
        <div
          className={`mt-3.5 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
            hospital.price_status === "subsidized_govt"
              ? "border-green-border bg-green-soft text-green"
              : "border-border bg-bg text-text-secondary"
          }`}
        >
          <IndianRupee className="h-3.5 w-3.5 shrink-0" />
          <span className="font-medium">{hospital.price_label}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <a
          href={hospital.maps_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          <Navigation className="h-3.5 w-3.5" />
          <span>Directions</span>
        </a>

        {hospital.phone && (
          <a
            href={`tel:${hospital.phone}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-text transition-colors hover:bg-teal-light"
          >
            <Phone className="h-3.5 w-3.5 text-primary" />
            <span>{hospital.phone}</span>
          </a>
        )}

        {hospital.website && (
          <a
            href={hospital.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-text transition-colors hover:bg-teal-light"
          >
            <ExternalLink className="h-3.5 w-3.5 text-primary" />
            <span>Website</span>
          </a>
        )}
      </div>
    </Card>
  );
}
