"use client";

import * as React from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/States";
import { useDictionary } from "@/hooks/useDictionary";
import { formatKolkataDateTime } from "@/lib/format";
import { useCarePilotStore } from "@/store/useCarePilotStore";
import type { TimelineEntry } from "@/types";

export default function TimelinePage() {
  const { t } = useDictionary();
  const timeline = useCarePilotStore((s) => s.timeline);
  const [filter, setFilter] = React.useState<"all" | TimelineEntry["type"]>("all");

  const filtered =
    filter === "all" ? timeline : timeline.filter((item) => item.type === filter);

  const filterChips: Array<{ id: "all" | TimelineEntry["type"]; label: string }> = [
    { id: "all", label: "All" },
    { id: "symptom", label: "Symptoms" },
    { id: "assessment", label: "Assessments" },
    { id: "appointment", label: "Visits" },
    { id: "follow_up", label: "Follow-ups" },
    { id: "emergency", label: "Emergency" },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text">{t.timeline.title}</h1>
        <p className="mt-1 text-sm text-text-secondary">{t.timeline.subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {filterChips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id)}
            className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
              filter === chip.id
                ? "border-primary bg-teal-light text-primary-dark"
                : "border-border bg-surface text-text-secondary hover:text-text"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<History className="h-8 w-8" />}
          title={t.timeline.empty}
          description="Your symptom intake, assessment results, planned visits, and follow-up check-ins will appear here in chronological order."
          action={
            <Link
              href="/assess"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-5 text-sm font-semibold text-white"
            >
              Start symptom check
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => (
            <Card key={entry.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {entry.badge && (
                    <Badge
                      variant={
                        entry.type === "emergency"
                          ? "red"
                          : entry.badge === "AMBER"
                            ? "amber"
                            : entry.badge === "GREEN"
                              ? "green"
                              : "teal"
                      }
                    >
                      {entry.badge}
                    </Badge>
                  )}
                  <h2 className="text-sm font-bold text-text">{entry.title}</h2>
                </div>
                <span className="text-xs text-text-secondary">
                  {formatKolkataDateTime(entry.timestamp)}
                </span>
              </div>
              <p className="mt-2 text-sm text-text-secondary">{entry.description}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
