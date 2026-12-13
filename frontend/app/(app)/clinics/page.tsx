"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, AlertCircle, FilterX } from "lucide-react";
import { ClinicCard } from "@/components/clinics/ClinicCard";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ErrorBanner, Skeleton } from "@/components/ui/States";
import { useClinicsQuery } from "@/hooks/useClinicsQuery";
import { useDictionary } from "@/hooks/useDictionary";
import { formatHour12, formatPaiseToInr } from "@/lib/format";
import { useCarePilotStore } from "@/store/useCarePilotStore";
import type { SortByOption } from "@/types";

export default function ClinicsPage() {
  const router = useRouter();
  const { t } = useDictionary();
  const preferences = useCarePilotStore((s) => s.preferences);
  const sessionStatus = useCarePilotStore((s) => s.session?.status);
  const assessmentSpecialty = useCarePilotStore(
    (s) => s.session?.assessment?.recommended_specialty
  );

  const [sortBy, setSortBy] = React.useState<SortByOption>("best");

  React.useEffect(() => {
    if (sessionStatus === "emergency_blocked") {
      router.replace("/emergency");
    }
  }, [sessionStatus, router]);

  const { data, isLoading, isError, refetch } = useClinicsQuery(
    preferences,
    assessmentSpecialty || "General Physician",
    sortBy
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text">{t.clinics.title}</h1>
            <Badge variant="amber">{t.brand.demoBadge}</Badge>
          </div>
          <p className="mt-1 text-sm text-text-secondary">{t.clinics.subtitle}</p>
        </div>

        <Link
          href="/preferences"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-surface px-4 text-xs font-semibold text-text hover:bg-teal-light"
        >
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          <span>Edit preferences</span>
        </Link>
      </div>

      {/* Active Constraints + Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="teal">
            Budget: {formatPaiseToInr(preferences.max_budget_paise)}
          </Badge>
          <Badge variant="teal">
            After: {formatHour12(preferences.preferred_after_hour)}
          </Badge>
          <Badge variant="teal">Max: {preferences.max_distance_km} km</Badge>
          <Badge variant="teal">Mode: {preferences.consultation_mode}</Badge>
          <Badge variant="neutral">{preferences.location_label}</Badge>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sortBy" className="font-semibold text-text-secondary">
            {t.clinics.sortLabel}:
          </label>
          <select
            id="sortBy"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortByOption)}
            className="min-h-[40px] rounded-lg border border-border bg-bg px-3 text-xs font-semibold text-text"
          >
            <option value="best">{t.clinics.sortBest}</option>
            <option value="lowest_cost">{t.clinics.sortLowestCost}</option>
            <option value="nearest">{t.clinics.sortNearest}</option>
            <option value="earliest">{t.clinics.sortEarliest}</option>
          </select>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      )}

      {isError && (
        <ErrorBanner
          title="Could not load clinics"
          description="Please retry loading clinic options."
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

      {data && (
        <>
          {/* Blocking banner if 0 compatible options */}
          {data.compatible_options.length === 0 && (
            <Card className="border-amber-border bg-amber-soft/60">
              <div className="flex items-start gap-3">
                <FilterX className="mt-0.5 h-5 w-5 shrink-0 text-amber" />
                <div>
                  <h2 className="text-base font-bold text-text">
                    No clinics match all your current constraints
                  </h2>
                  <p className="mt-1 text-sm text-text-secondary">
                    {data.blocking_summary}
                  </p>
                  <div className="mt-3">
                    <Link
                      href="/preferences"
                      className="inline-flex min-h-[40px] items-center rounded-lg bg-primary px-4 text-xs font-semibold text-white"
                    >
                      Adjust my preferences
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Compatible Options */}
          {data.compatible_options.length > 0 && (
            <div className="space-y-4">
              {data.compatible_options.map((clinic, idx) => (
                <ClinicCard key={clinic.slug} clinic={clinic} rankNumber={idx + 1} />
              ))}
            </div>
          )}

          {/* Alternative mode options (e.g. Online TeleHealth ₹199) */}
          {data.alternative_options.length > 0 && (
            <section className="space-y-3 pt-2">
              <h2 className="text-base font-bold text-text">{t.clinics.alternativesTitle}</h2>
              <p className="text-xs text-text-secondary">
                These options match your budget, hours, and language via an alternative mode:
              </p>
              <div className="space-y-4">
                {data.alternative_options.map((clinic) => (
                  <ClinicCard key={clinic.slug} clinic={clinic} />
                ))}
              </div>
            </section>
          )}

          {/* Filtered out options with explicit blocker reasons */}
          {data.ineligible_options.length > 0 && (
            <section className="space-y-3 pt-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-text-secondary">
                {t.clinics.filteredOutTitle}
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {data.ineligible_options.map((clinic) => (
                  <div
                    key={clinic.slug}
                    className="rounded-xl border border-border bg-surface/70 p-4 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-text">{clinic.name}</p>
                        <p className="text-text-secondary">
                          {clinic.hours_label} ·{" "}
                          {formatPaiseToInr(
                            clinic.cost_breakdown.consultation_fee_paise +
                              clinic.cost_breakdown.registration_fee_paise
                          )}
                        </p>
                      </div>
                      <Badge variant="neutral">{t.common.sampleData}</Badge>
                    </div>
                    <ul className="mt-2.5 space-y-1 text-amber">
                      {(clinic.blocking_reasons ?? []).map((reason) => (
                        <li key={reason} className="flex items-start gap-1.5">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
