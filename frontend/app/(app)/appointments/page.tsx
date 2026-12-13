"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Download,
  BellPlus,
  CheckCircle2,
  Building2,
  FileText,
  RefreshCw,
} from "lucide-react";
import { DemoModeBar } from "@/components/dashboard/DemoModeBar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/States";
import { useDictionary } from "@/hooks/useDictionary";
import { formatKolkataDateTime, formatPaiseToInr } from "@/lib/format";
import { downloadVisitIcs } from "@/lib/ics";
import { useCarePilotStore } from "@/store/useCarePilotStore";
import type { AppointmentStatus, ReminderSettings } from "@/types";

export default function AppointmentsPage() {
  const router = useRouter();
  const { t } = useDictionary();

  const visitPlans = useCarePilotStore((s) => s.visitPlans);
  const sessionStatus = useCarePilotStore((s) => s.session?.status);
  const updateVisitStatus = useCarePilotStore((s) => s.updateVisitStatus);
  const rescheduleVisit = useCarePilotStore((s) => s.rescheduleVisit);
  const addReminder = useCarePilotStore((s) => s.addReminder);

  const [rescheduleId, setRescheduleId] = React.useState<string | null>(null);
  const [newDate, setNewDate] = React.useState("2026-12-14");
  const [newTime, setNewTime] = React.useState("07:30 PM");
  const [channel, setChannel] = React.useState<ReminderSettings["channel"]>("in_app");

  React.useEffect(() => {
    if (sessionStatus === "emergency_blocked") {
      router.replace("/emergency");
    }
  }, [sessionStatus, router]);

  const statusSteps: AppointmentStatus[] = [
    "Planned",
    "Requested",
    "Simulated Request",
    "Attended",
    "Missed",
    "Rescheduled",
    "Cancelled",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text">
              {t.appointments.title}
            </h1>
            <Badge variant="amber">{t.common.simulatedStatus}</Badge>
          </div>
          <p className="mt-1 text-sm text-text-secondary">{t.appointments.subtitle}</p>
        </div>

        <Link
          href="/clinics"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-surface px-4 text-xs font-semibold text-text hover:bg-teal-light"
        >
          <Building2 className="h-4 w-4 text-primary" />
          <span>Find another clinic</span>
        </Link>
      </div>

      <DemoModeBar />

      {visitPlans.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-8 w-8" />}
          title="No visit plans saved yet"
          description="Choose a matched clinic and time slot to generate a visit plan, reminders, and a downloadable .ics calendar event."
          action={
            <Link
              href="/clinics"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-5 text-sm font-semibold text-white"
            >
              Browse matched clinics
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {visitPlans.map((plan) => (
            <Card key={plan.id} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        plan.status === "Attended"
                          ? "green"
                          : plan.status === "Missed" || plan.status === "Cancelled"
                            ? "red"
                            : "teal"
                      }
                    >
                      {plan.status}
                    </Badge>
                    <Badge variant="amber">{t.common.simulatedStatus}</Badge>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-text">{plan.clinic_name}</h2>
                  <p className="text-xs text-text-secondary">{plan.clinic_address}</p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-sm font-bold text-text">
                    {plan.scheduled_date} · {plan.scheduled_time}
                  </p>
                  <p className="text-xs text-text-secondary">
                    Est. fee: {formatPaiseToInr(plan.estimated_fee_paise)} ·{" "}
                    {plan.consultation_mode}
                  </p>
                </div>
              </div>

              {plan.notes && (
                <p className="rounded-lg bg-bg px-3 py-2 text-xs text-text-secondary">
                  <strong>Notes:</strong> {plan.notes}
                </p>
              )}

              {/* Status transitions (Note: never Confirmed in demo mode) */}
              <div>
                <p className="mb-2 text-xs font-semibold text-text-secondary">
                  {t.appointments.statusFlow} (Demo state machine — never falsely marked Confirmed)
                </p>
                <div className="flex flex-wrap gap-2">
                  {statusSteps.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateVisitStatus(plan.id, st)}
                      className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        plan.status === st
                          ? "border-primary bg-teal-light text-primary-dark"
                          : "border-border bg-bg text-text-secondary hover:text-text"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reminders & Calendar */}
              <div className="rounded-xl border border-border bg-bg p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-text">
                    Scheduled Reminders ({plan.reminders.length})
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={t.appointments.reminderChannel}
                      value={channel}
                      onChange={(e) =>
                        setChannel(e.target.value as ReminderSettings["channel"])
                      }
                      className="min-h-[36px] rounded-lg border border-border bg-surface px-2.5 text-xs text-text"
                    >
                      <option value="in_app">In-app reminder</option>
                      <option value="calendar">Calendar alert</option>
                      <option value="whatsapp_demo">WhatsApp (Simulated)</option>
                    </select>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        addReminder(
                          plan.id,
                          channel,
                          `${plan.scheduled_date}T17:30:00+05:30`
                        )
                      }
                    >
                      <BellPlus className="h-3.5 w-3.5" />
                      <span>{t.appointments.addReminder}</span>
                    </Button>
                  </div>
                </div>

                {plan.reminders.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5 text-xs text-text-secondary">
                    {plan.reminders.map((rem) => (
                      <li key={rem.id} className="flex items-center justify-between">
                        <span>
                          Channel: <strong className="text-text">{rem.channel}</strong> ·{" "}
                          {formatKolkataDateTime(rem.scheduled_for)}
                        </span>
                        <Badge variant="neutral">{rem.status}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Reschedule inline form */}
              {rescheduleId === plan.id && (
                <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-teal-light/40 p-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-text">New Date</label>
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="mt-1 min-h-[40px] rounded-lg border border-border bg-surface px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text">New Time</label>
                    <select
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="mt-1 min-h-[40px] rounded-lg border border-border bg-surface px-3 text-xs"
                    >
                      <option value="06:30 PM">06:30 PM</option>
                      <option value="07:30 PM">07:30 PM</option>
                      <option value="08:30 PM">08:30 PM</option>
                      <option value="09:15 PM">09:15 PM</option>
                    </select>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      rescheduleVisit(plan.id, newDate, newTime);
                      setRescheduleId(null);
                    }}
                  >
                    Save new slot
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRescheduleId(null)}
                  >
                    {t.common.cancel}
                  </Button>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button variant="outline" onClick={() => downloadVisitIcs(plan)}>
                  <Download className="h-4 w-4" />
                  <span>{t.appointments.downloadIcs}</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    setRescheduleId(rescheduleId === plan.id ? null : plan.id)
                  }
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Reschedule</span>
                </Button>
                <Link
                  href="/handoff"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-bg px-4 text-sm font-medium text-text hover:bg-teal-light"
                >
                  <FileText className="h-4 w-4 text-primary" />
                  <span>{t.nav.handoff}</span>
                </Link>
                <Link
                  href="/follow-up"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{t.appointments.goToFollowUp}</span>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
