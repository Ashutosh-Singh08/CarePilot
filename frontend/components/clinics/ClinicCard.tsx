"use client";

import Link from "next/link";
import { MapPin, Clock, Star, ArrowRight, Info } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { useDictionary } from "@/hooks/useDictionary";
import { formatPaiseToInr } from "@/lib/format";
import type { RankedClinic } from "@/types";

export function ClinicCard({
  clinic,
  rankNumber,
}: {
  clinic: RankedClinic;
  rankNumber?: number;
}) {
  const { t } = useDictionary();
  const cost = clinic.cost_breakdown;

  const facilityLabel =
    clinic.facility_type === "government"
      ? "Government"
      : clinic.facility_type === "charitable"
        ? "Charitable Trust"
        : clinic.facility_type === "teleconsultation"
          ? "TeleHealth"
          : "Private Clinic";

  return (
    <Card className="transition-colors hover:border-primary/40">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {rankNumber !== undefined && (
              <Badge variant="teal">#{rankNumber} Match</Badge>
            )}
            <Badge variant="neutral">{facilityLabel}</Badge>
            <Badge variant="amber">{t.common.sampleData}</Badge>
          </div>

          <h2 className="mt-2 text-lg font-bold text-text">{clinic.name}</h2>
          <p className="text-xs font-medium text-text-secondary">
            {clinic.professional_type} · {clinic.area}
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xl font-bold text-primary-dark">
            {formatPaiseToInr(cost.consultation_fee_paise + cost.registration_fee_paise)}
          </p>
          <p className="text-[11px] text-text-secondary">
            Known total w/ travel: {formatPaiseToInr(cost.known_total_paise)}
          </p>
        </div>
      </div>

      {/* Recommendation reason */}
      {clinic.recommendation_reason && (
        <div className="mt-3 rounded-lg bg-teal-light/60 px-3 py-2 text-xs font-medium text-primary-dark">
          {clinic.recommendation_reason}
        </div>
      )}

      {/* Key metrics */}
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-text-secondary">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-primary" />
          {clinic.consultation_mode === "online" ? "Online / 0 km" : `${clinic.distance_km} km`}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-primary" />
          {clinic.next_available_slot
            ? `Next slot: ${clinic.next_available_slot}`
            : clinic.hours_label}
        </span>
        <span className="inline-flex items-center gap-1">
          <Star className="h-3.5 w-3.5 text-amber" />
          {clinic.average_rating.toFixed(1)} ({clinic.review_count} reviews
          {clinic.adjusted_rating ? ` · Bayesian ${clinic.adjusted_rating}` : ""})
        </span>
        <span className="text-[11px]">Verified: {cost.last_verified_date}</span>
      </div>

      {/* Transparent cost breakdown */}
      <div className="mt-4 rounded-lg border border-border bg-bg p-3 text-xs">
        <div className="grid grid-cols-3 gap-2">
          <div>
            <span className="block text-text-secondary">Consultation</span>
            <strong className="text-text">{formatPaiseToInr(cost.consultation_fee_paise)}</strong>
          </div>
          <div>
            <span className="block text-text-secondary">Registration</span>
            <strong className="text-text">{formatPaiseToInr(cost.registration_fee_paise)}</strong>
          </div>
          <div>
            <span className="block text-text-secondary">Est. travel</span>
            <strong className="text-text">{formatPaiseToInr(cost.estimated_travel_paise)}</strong>
          </div>
        </div>

        {cost.unknown_or_excluded_expenses.length > 0 && (
          <p className="mt-2 flex items-start gap-1.5 border-t border-border pt-2 text-[11px] text-amber">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>{t.clinics.unknownExpenses}:</strong>{" "}
              {cost.unknown_or_excluded_expenses.join(", ")}
            </span>
          </p>
        )}
      </div>

      {/* Score breakdown & CTA */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {clinic.score_breakdown ? (
          <div className="flex flex-wrap gap-1.5 text-[11px] text-text-secondary">
            <span className="rounded bg-bg px-2 py-0.5">
              Score: {Math.round((clinic.score ?? 0) * 100)}%
            </span>
            <span className="rounded bg-bg px-2 py-0.5">
              Cost {Math.round(clinic.score_breakdown.cost * 100)}%
            </span>
            <span className="rounded bg-bg px-2 py-0.5">
              Avail {Math.round(clinic.score_breakdown.availability * 100)}%
            </span>
            <span className="rounded bg-bg px-2 py-0.5">
              Prox {Math.round(clinic.score_breakdown.proximity * 100)}%
            </span>
          </div>
        ) : (
          <div />
        )}

        <Link
          href={`/clinics/${clinic.slug}`}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-dark"
        >
          <span>{t.clinics.planVisit}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </Card>
  );
}
