"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  Building2,
} from "lucide-react";
import { DemoModeBar } from "@/components/dashboard/DemoModeBar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/States";
import { useDictionary } from "@/hooks/useDictionary";
import { useCarePilotStore } from "@/store/useCarePilotStore";
import type { BarrierReason, FollowUpOutcome } from "@/types";

export default function FollowUpPage() {
  const router = useRouter();
  const { t } = useDictionary();

  const visitPlans = useCarePilotStore((s) => s.visitPlans);
  const followUps = useCarePilotStore((s) => s.followUps);
  const recordFollowUp = useCarePilotStore((s) => s.recordFollowUp);
  const startNewSession = useCarePilotStore((s) => s.startNewSession);

  const activeVisit = visitPlans[0] ?? null;

  const [selectedOutcome, setSelectedOutcome] = React.useState<
    "attended" | "missed" | "reschedule" | "symptoms_changed" | null
  >(null);
  const [barrier, setBarrier] = React.useState<BarrierReason>("too_expensive");
  const [details, setDetails] = React.useState("");
  const [latestOutcome, setLatestOutcome] = React.useState<FollowUpOutcome | null>(
    followUps[0] ?? null
  );

  const handleSubmit = () => {
    if (!activeVisit || !selectedOutcome) return;
    const result = recordFollowUp({
      visitId: activeVisit.id,
      outcomeStatus: selectedOutcome,
      barrierReason:
        selectedOutcome === "missed" || selectedOutcome === "reschedule"
          ? barrier
          : null,
      details: details.trim() || undefined,
    });
    setLatestOutcome(result);
  };

  const handleReplanNavigate = () => {
    if (!latestOutcome) return;
    if (latestOutcome.requires_resafety) {
      startNewSession();
      router.push("/assess");
      return;
    }
    if (latestOutcome.next_action === "reschedule_with_earlier_reminder") {
      router.push("/appointments");
      return;
    }
    router.push("/clinics");
  };

  const barrierOptions: BarrierReason[] = [
    "too_expensive",
    "no_time",
    "clinic_unavailable",
    "transportation",
    "fear_anxiety",
    "forgot",
    "other",
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-text">{t.followUp.title}</h1>
          <Badge variant="amber">{t.brand.demoBadge}</Badge>
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          Unanswered reminders are never assumed to be &quot;Missed&quot;. Tell us what happened so
          CarePilot can adapt.
        </p>
      </div>

      <DemoModeBar />

      {!activeVisit ? (
        <EmptyState
          icon={<CheckCircle2 className="h-8 w-8" />}
          title="No visit plan available for follow-up"
          description="Plan a visit first or launch Scenario C from Onboarding or Dashboard to test barrier diagnosis and replanning."
          action={
            <Link
              href="/clinics"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-5 text-sm font-semibold text-white"
            >
              Find a clinic
            </Link>
          }
        />
      ) : (
        <>
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <p className="text-xs font-semibold uppercase text-text-secondary">
                  Visit Check-In
                </p>
                <h2 className="text-base font-bold text-text">{activeVisit.clinic_name}</h2>
                <p className="text-xs text-text-secondary">
                  Scheduled: {activeVisit.scheduled_date} at {activeVisit.scheduled_time}
                </p>
              </div>
              <Badge variant="teal">{activeVisit.status}</Badge>
            </div>

            <p className="text-sm font-semibold text-text">{t.followUp.question}</p>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {(
                ["attended", "missed", "reschedule", "symptoms_changed"] as const
              ).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedOutcome(opt)}
                  className={`min-h-[48px] rounded-xl border p-3.5 text-left text-sm font-semibold transition-colors ${
                    selectedOutcome === opt
                      ? "border-primary bg-teal-light text-primary-dark"
                      : "border-border bg-bg text-text hover:bg-surface"
                  }`}
                >
                  {t.followUp.options[opt]}
                </button>
              ))}
            </div>

            {(selectedOutcome === "missed" || selectedOutcome === "reschedule") && (
              <div className="mt-5 space-y-3 border-t border-border pt-4">
                <p className="text-sm font-semibold text-text">{t.followUp.barrierLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {barrierOptions.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBarrier(b)}
                      className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        barrier === b
                          ? "border-primary bg-teal-light text-primary-dark"
                          : "border-border bg-bg text-text-secondary hover:text-text"
                      }`}
                    >
                      {t.followUp.barriers[b]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="fuDetails" className="block text-xs font-semibold text-text-secondary">
                Optional notes
              </label>
              <input
                id="fuDetails"
                type="text"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share any context..."
                className="mt-1 min-h-[44px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
              />
            </div>

            <div className="mt-5">
              <Button size="lg" disabled={!selectedOutcome} onClick={handleSubmit}>
                <span>Submit check-in</span>
              </Button>
            </div>
          </Card>

          {latestOutcome && (
            <Card className="border-2 border-primary/30 bg-teal-light/40">
              <div className="flex items-start gap-3">
                {latestOutcome.requires_resafety ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber" />
                ) : (
                  <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-primary-dark" />
                )}
                <div className="flex-1">
                  <h3 className="text-base font-bold text-text">
                    Closed-Loop Next Step
                  </h3>
                  <p className="mt-1 text-sm text-text">{latestOutcome.recommendation_message}</p>

                  {Object.keys(latestOutcome.suggested_preference_updates).length > 0 && (
                    <p className="mt-2 text-xs font-medium text-primary-dark">
                      Preferences updated automatically for your replan (e.g.{" "}
                      {latestOutcome.suggested_preference_updates.max_budget_paise
                        ? `Budget ₹${latestOutcome.suggested_preference_updates.max_budget_paise / 100}`
                        : null}
                      {latestOutcome.suggested_preference_updates.preferred_after_hour
                        ? `After ${latestOutcome.suggested_preference_updates.preferred_after_hour}:00`
                        : null}
                      {latestOutcome.suggested_preference_updates.max_distance_km
                        ? `Distance ${latestOutcome.suggested_preference_updates.max_distance_km} km`
                        : null}
                      {latestOutcome.suggested_preference_updates.consultation_mode
                        ? ` Mode: ${latestOutcome.suggested_preference_updates.consultation_mode}`
                        : null}
                      ).
                    </p>
                  )}

                  {latestOutcome.outcome_status !== "attended" && (
                    <div className="mt-4">
                      <Button onClick={handleReplanNavigate}>
                        <Building2 className="h-4 w-4" />
                        <span>{t.followUp.applyReplan}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
