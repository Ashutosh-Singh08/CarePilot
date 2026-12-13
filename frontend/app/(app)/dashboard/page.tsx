"use client";

import Link from "next/link";
import {
  MessageSquareHeart,
  CalendarClock,
  CheckCircle2,
  History,
  Building2,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import { DemoModeBar } from "@/components/dashboard/DemoModeBar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/States";
import { useDictionary } from "@/hooks/useDictionary";
import { formatKolkataDateTime, formatPaiseToInr } from "@/lib/format";
import { useCarePilotStore } from "@/store/useCarePilotStore";
import type { ScenarioKey } from "@/types";

export default function DashboardPage() {
  const { t } = useDictionary();
  const session = useCarePilotStore((s) => s.session);
  const visitPlans = useCarePilotStore((s) => s.visitPlans);
  const followUps = useCarePilotStore((s) => s.followUps);
  const timeline = useCarePilotStore((s) => s.timeline);
  const launchScenario = useCarePilotStore((s) => s.launchScenario);

  const upcomingVisit = visitPlans.find(
    (v) => v.status !== "Cancelled" && v.status !== "Attended"
  );
  const pendingFollowUpVisit = visitPlans.find(
    (v) =>
      v.status !== "Attended" &&
      v.status !== "Cancelled" &&
      !followUps.some((f) => f.visit_plan_id === v.id && f.outcome_status === "attended")
  );

  const completedTasks =
    session?.action_plan?.tasks.filter((task) => task.completed).length ?? 0;
  const totalTasks = session?.action_plan?.tasks.length ?? 0;

  const quickScenarios: Array<{ key: ScenarioKey; label: string }> = [
    { key: "fatigue_dizziness", label: "Scenario A (Fatigue)" },
    { key: "chest_pain_emergency", label: "Scenario B (Emergency)" },
    { key: "missed_replan", label: "Scenario C (Replan)" },
    { key: "unsupported_ambiguous", label: "Scenario D (Uncertain)" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text">{t.dashboard.title}</h1>
          <p className="mt-1 text-sm text-text-secondary">{t.dashboard.subtitle}</p>
        </div>

        <Link
          href="/assess"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          <MessageSquareHeart className="h-4 w-4" />
          <span>
            {session ? t.dashboard.continueSession : t.dashboard.newSession}
          </span>
        </Link>
      </div>

      <DemoModeBar />

      {session?.status === "emergency_blocked" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-red bg-red-soft p-4">
          <div className="flex items-center gap-3 text-red">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <p className="text-sm font-bold">
              Active RED Emergency Screening — Call 112 immediately. Clinic search is blocked.
            </p>
          </div>
          <Link
            href="/emergency"
            className="inline-flex min-h-[40px] items-center rounded-lg bg-red px-4 text-xs font-bold text-white"
          >
            {t.common.call112}
          </Link>
        </div>
      )}

      {/* Quick Scenario Launcher */}
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
          Quick Demo Scenario Launcher
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {quickScenarios.map((sc) => (
            <Link
              key={sc.key}
              href={
                sc.key === "chest_pain_emergency"
                  ? "/emergency"
                  : sc.key === "missed_replan"
                    ? "/follow-up"
                    : "/assess"
              }
              onClick={() => launchScenario(sc.key)}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-border bg-bg px-3 py-1.5 text-xs font-semibold text-text hover:bg-teal-light"
            >
              {sc.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Active Session / Action Plan */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{t.dashboard.activePlan}</CardTitle>
              {session?.assessment && (
                <Badge
                  variant={
                    session.assessment.urgency_tier === "AMBER"
                      ? "amber"
                      : session.assessment.urgency_tier === "GREEN"
                        ? "green"
                        : "neutral"
                  }
                >
                  {session.assessment.urgency_tier}
                </Badge>
              )}
            </div>
            <CardDescription>
              {session?.assessment
                ? `${session.assessment.recommended_timeframe} · ${session.assessment.recommended_specialty}`
                : t.dashboard.noSession}
            </CardDescription>
          </CardHeader>

          {session?.action_plan ? (
            <div className="space-y-3">
              <p className="text-xs font-medium text-text-secondary">
                Checklist progress: <strong>{completedTasks}</strong> of {totalTasks} completed
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/assess"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-light px-3 text-xs font-semibold text-primary-dark hover:bg-[#d6ede6]"
                >
                  <span>{t.dashboard.viewAssessment}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/clinics"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-bg px-3 text-xs font-semibold text-text hover:bg-surface"
                >
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  <span>{t.nav.clinics}</span>
                </Link>
              </div>
            </div>
          ) : (
            <Link
              href="/onboarding"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <span>Open Onboarding & Scenarios</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </Card>

        {/* Upcoming Visit */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{t.dashboard.upcomingVisit}</CardTitle>
              {upcomingVisit && (
                <Badge variant="teal">{upcomingVisit.status}</Badge>
              )}
            </div>
          </CardHeader>

          {upcomingVisit ? (
            <div className="space-y-2 text-sm">
              <p className="font-semibold text-text">{upcomingVisit.clinic_name}</p>
              <p className="text-xs text-text-secondary">
                {upcomingVisit.scheduled_date} at {upcomingVisit.scheduled_time} ·{" "}
                {formatPaiseToInr(upcomingVisit.estimated_fee_paise)} ({t.common.simulatedStatus})
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <Link
                  href="/appointments"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-light px-3 text-xs font-semibold text-primary-dark"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>Manage visit plan</span>
                </Link>
                <Link
                  href="/handoff"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-bg px-3 text-xs font-semibold text-text"
                >
                  <span>{t.nav.handoff}</span>
                </Link>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<CalendarClock className="h-7 w-7" />}
              title={t.dashboard.noVisit}
              description="Complete symptom intake or open Care Preferences to match clinics."
              action={
                <Link
                  href="/clinics"
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-border bg-bg px-3.5 text-xs font-semibold text-text hover:bg-teal-light"
                >
                  {t.nav.clinics}
                </Link>
              }
            />
          )}
        </Card>
      </div>

      {/* Pending Follow-up & Recent Activity */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.dashboard.pendingFollowUp}</CardTitle>
          </CardHeader>
          {pendingFollowUpVisit ? (
            <div className="space-y-3 text-sm">
              <p className="text-text">
                Did you manage to visit <strong>{pendingFollowUpVisit.clinic_name}</strong>?
              </p>
              <Link
                href="/follow-up"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-dark"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{t.nav.followUp}</span>
              </Link>
            </div>
          ) : (
            <p className="text-sm text-text-secondary">{t.dashboard.noFollowUp}</p>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{t.dashboard.recentActivity}</CardTitle>
              <Link
                href="/timeline"
                className="text-xs font-semibold text-primary hover:underline"
              >
                {t.common.viewAll}
              </Link>
            </div>
          </CardHeader>
          {timeline.length > 0 ? (
            <ul className="space-y-2.5 text-xs">
              {timeline.slice(0, 4).map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-start justify-between gap-2 border-b border-border pb-2 last:border-b-0 last:pb-0"
                >
                  <div>
                    <p className="font-semibold text-text">{ev.title}</p>
                    <p className="text-text-secondary">{ev.description}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-text-secondary">
                    {formatKolkataDateTime(ev.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-2 text-sm text-text-secondary">
              <History className="h-4 w-4" />
              <span>{t.timeline.empty}</span>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
