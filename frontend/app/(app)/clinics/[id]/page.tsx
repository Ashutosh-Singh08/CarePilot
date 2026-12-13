"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Star,
  CalendarPlus,
  Languages,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, Skeleton } from "@/components/ui/States";
import { useClinicDetailQuery } from "@/hooks/useClinicsQuery";
import { useDictionary } from "@/hooks/useDictionary";
import { estimateClinicCost } from "@/lib/cost";
import { formatPaiseToInr } from "@/lib/format";
import { useCarePilotStore } from "@/store/useCarePilotStore";

export default function ClinicDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { t } = useDictionary();

  const slug = params?.id ?? "";
  const preferences = useCarePilotStore((s) => s.preferences);
  const createVisitPlan = useCarePilotStore((s) => s.createVisitPlan);
  const sessionStatus = useCarePilotStore((s) => s.session?.status);

  const [selectedSlot, setSelectedSlot] = React.useState<string>("");
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    if (sessionStatus === "emergency_blocked") {
      router.replace("/emergency");
    }
  }, [sessionStatus, router]);

  const { data: clinic, isLoading } = useClinicDetailQuery(slug);

  React.useEffect(() => {
    if (clinic && clinic.slots.length > 0 && !selectedSlot) {
      const preferred = clinic.slots.find(
        (s) => s.hour >= preferences.preferred_after_hour
      );
      setSelectedSlot((preferred ?? clinic.slots[0]).label);
    }
  }, [clinic, preferences.preferred_after_hour, selectedSlot]);

  if (isLoading) {
    return <Skeleton className="h-72 w-full" />;
  }

  if (!clinic) {
    return (
      <EmptyState
        title="Clinic not found"
        description="The requested sample clinic could not be found."
        action={
          <Link
            href="/clinics"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white"
          >
            Back to clinics
          </Link>
        }
      />
    );
  }

  const cost = estimateClinicCost(clinic);

  const handlePlanVisit = () => {
    createVisitPlan({
      clinicSlug: clinic.slug,
      scheduledDate: preferences.preferred_date,
      scheduledTime: selectedSlot || clinic.slots[0]?.label || "07:30 PM",
      notes: notes.trim() || undefined,
    });
    router.push("/appointments");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/clinics"
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to matched clinics</span>
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="amber">{t.common.sampleData}</Badge>
              <Badge variant="teal">{clinic.consultation_mode}</Badge>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-text">{clinic.name}</h1>
            <p className="mt-1 text-sm text-text-secondary">{clinic.professional_type}</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-2xl font-bold text-primary-dark">
              {formatPaiseToInr(cost.consultation_fee_paise + cost.registration_fee_paise)}
            </p>
            <p className="text-xs text-text-secondary">
              Verified on {clinic.last_verified_date}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 border-y border-border py-4 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-text">{clinic.address}</p>
              <p className="text-xs text-text-secondary">
                {clinic.consultation_mode === "online"
                  ? "Remote consultation"
                  : `${clinic.distance_km} km away`}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-text">{clinic.hours_label}</p>
              <p className="text-xs text-text-secondary">
                <Star className="mr-1 inline h-3.5 w-3.5 text-amber" />
                {clinic.average_rating.toFixed(1)} ({clinic.review_count} sample reviews)
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Languages className="h-4 w-4 text-primary" />
            Languages: {clinic.languages.join(", ").toUpperCase()}
          </span>
          {clinic.schemes_accepted.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-green" />
              Schemes: {clinic.schemes_accepted.join(", ")}
            </span>
          )}
        </div>
      </Card>

      {/* Transparent Cost Table */}
      <Card>
        <h2 className="text-base font-bold text-text">Transparent Cost Breakdown</h2>
        <div className="mt-3 divide-y divide-border text-sm">
          <div className="flex justify-between py-2">
            <span className="text-text-secondary">Consultation fee</span>
            <strong>{formatPaiseToInr(cost.consultation_fee_paise)}</strong>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-text-secondary">Registration fee</span>
            <strong>{formatPaiseToInr(cost.registration_fee_paise)}</strong>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-text-secondary">Estimated travel</span>
            <strong>{formatPaiseToInr(cost.estimated_travel_paise)}</strong>
          </div>
          <div className="flex justify-between py-2.5 text-base font-bold text-primary-dark">
            <span>Known total estimate</span>
            <span>{formatPaiseToInr(cost.known_total_paise)}</span>
          </div>
        </div>
        {cost.unknown_or_excluded_expenses.length > 0 && (
          <p className="mt-2 text-xs text-amber">
            <strong>{t.clinics.unknownExpenses}:</strong>{" "}
            {cost.unknown_or_excluded_expenses.join(", ")}
          </p>
        )}
      </Card>

      {/* Slot Selection & Plan Visit */}
      <Card>
        <h2 className="text-base font-bold text-text">{t.appointments.chooseSlot}</h2>
        <p className="mt-1 text-xs text-text-secondary">
          Date: <strong>{preferences.preferred_date}</strong> · Simulated demo booking
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {clinic.slots.map((slot) => {
            const active = selectedSlot === slot.label;
            return (
              <button
                key={slot.label}
                type="button"
                onClick={() => setSelectedSlot(slot.label)}
                className={`min-h-[44px] rounded-lg border px-4 text-sm font-semibold transition-colors ${
                  active
                    ? "border-primary bg-teal-light text-primary-dark"
                    : "border-border bg-bg text-text hover:bg-surface"
                }`}
              >
                {slot.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          <label htmlFor="visitNotes" className="block text-xs font-semibold text-text-secondary">
            Optional note for your visit plan
          </label>
          <input
            id="visitNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Carry 3-week fatigue log and Doctor Handoff PDF"
            className="mt-1 min-h-[44px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
          />
        </div>

        <div className="mt-5">
          <Button size="lg" onClick={handlePlanVisit}>
            <CalendarPlus className="h-4 w-4" />
            <span>{t.appointments.createPlan}</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
