"use client";

import * as React from "react";
import { Edit3, Check, X, HelpCircle } from "lucide-react";
import { useDictionary } from "@/hooks/useDictionary";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { StructuredFacts } from "@/types";

export function FactsDrawer({
  facts,
  onSave,
}: {
  facts: StructuredFacts;
  onSave: (updated: StructuredFacts) => void;
}) {
  const { t } = useDictionary();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState<StructuredFacts>(facts);

  React.useEffect(() => {
    setDraft(facts);
  }, [facts]);

  const handleSave = () => {
    onSave(draft);
    setEditing(false);
  };

  const splitComma = (val: string) =>
    val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  return (
    <aside className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-sm font-bold text-text">{t.assess.factsDrawerTitle}</h2>
        {!editing ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border bg-bg px-2.5 text-xs font-medium text-text hover:bg-teal-light"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{t.common.edit}</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <Button size="sm" onClick={handleSave}>
              <Check className="h-3.5 w-3.5" />
              <span>{t.common.save}</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setDraft(facts);
                setEditing(false);
              }}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      <p className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-teal-light/50 p-2.5 text-xs text-primary-dark">
        <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>{t.assess.factsDisclaimer}</span>
      </p>

      {!editing ? (
        <dl className="mt-4 space-y-3 text-xs">
          <div>
            <dt className="font-semibold text-text-secondary">Symptoms</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {facts.symptoms.length > 0 ? (
                facts.symptoms.map((s) => (
                  <Badge key={s} variant="teal">
                    {s}
                  </Badge>
                ))
              ) : (
                <span className="text-text-secondary">Not yet captured</span>
              )}
            </dd>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <dt className="font-semibold text-text-secondary">Duration</dt>
              <dd className="mt-0.5 text-text">{facts.duration || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-text-secondary">Frequency</dt>
              <dd className="mt-0.5 text-text">{facts.frequency || "—"}</dd>
            </div>
          </div>

          <div>
            <dt className="font-semibold text-text-secondary">Onset & Severity</dt>
            <dd className="mt-0.5 text-text">
              {[facts.onset, facts.severity].filter(Boolean).join(" · ") || "—"}
            </dd>
          </div>

          <div>
            <dt className="font-semibold text-text-secondary">Triggers / Modifiers</dt>
            <dd className="mt-0.5 text-text">
              {facts.modifiers.length > 0 ? facts.modifiers.join("; ") : "—"}
            </dd>
          </div>

          <div>
            <dt className="font-semibold text-text-secondary">Explicitly Denied (Negatives)</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {facts.explicit_negatives.length > 0 ? (
                facts.explicit_negatives.map((n) => (
                  <Badge key={n} variant="green">
                    No {n}
                  </Badge>
                ))
              ) : (
                <span className="text-text-secondary">None confirmed yet</span>
              )}
            </dd>
          </div>

          <div>
            <dt className="font-semibold text-text-secondary">Medications</dt>
            <dd className="mt-0.5 text-text">
              {facts.medications.length > 0 ? facts.medications.join(", ") : "—"}
            </dd>
          </div>

          <div>
            <dt className="font-semibold text-text-secondary">Unknown / Unsure</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {facts.unknowns.length > 0 ? (
                facts.unknowns.map((u) => (
                  <Badge key={u} variant="amber">
                    {u}
                  </Badge>
                ))
              ) : (
                <span className="text-text-secondary">None marked unsure</span>
              )}
            </dd>
          </div>
        </dl>
      ) : (
        <div className="mt-4 space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-text-secondary">
              Symptoms (comma-separated)
            </label>
            <input
              type="text"
              value={draft.symptoms.join(", ")}
              onChange={(e) => setDraft({ ...draft, symptoms: splitComma(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text"
            />
          </div>
          <div>
            <label className="block font-semibold text-text-secondary">Duration</label>
            <input
              type="text"
              value={draft.duration}
              onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text"
            />
          </div>
          <div>
            <label className="block font-semibold text-text-secondary">Onset</label>
            <input
              type="text"
              value={draft.onset}
              onChange={(e) => setDraft({ ...draft, onset: e.target.value })}
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text"
            />
          </div>
          <div>
            <label className="block font-semibold text-text-secondary">Severity</label>
            <input
              type="text"
              value={draft.severity}
              onChange={(e) => setDraft({ ...draft, severity: e.target.value })}
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text"
            />
          </div>
          <div>
            <label className="block font-semibold text-text-secondary">
              Medications (comma-separated)
            </label>
            <input
              type="text"
              value={draft.medications.join(", ")}
              onChange={(e) => setDraft({ ...draft, medications: splitComma(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text"
            />
          </div>
          <div>
            <label className="block font-semibold text-text-secondary">
              Explicit Negatives (comma-separated)
            </label>
            <input
              type="text"
              value={draft.explicit_negatives.join(", ")}
              onChange={(e) =>
                setDraft({ ...draft, explicit_negatives: splitComma(e.target.value) })
              }
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text"
            />
          </div>
        </div>
      )}
    </aside>
  );
}
