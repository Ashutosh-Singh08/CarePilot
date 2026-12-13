"use client";

import * as React from "react";
import { Download, Printer, FileText, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useDictionary } from "@/hooks/useDictionary";
import { useCarePilotStore } from "@/store/useCarePilotStore";
import type { HandoffSummaryData } from "@/types";

export default function HandoffPage() {
  const { t } = useDictionary();
  const session = useCarePilotStore((s) => s.session);
  const handoffDraft = useCarePilotStore((s) => s.handoffDraft);
  const demoClockIso = useCarePilotStore((s) => s.demoClockIso);
  const updateHandoffDraft = useCarePilotStore((s) => s.updateHandoffDraft);

  const [generatingPdf, setGeneratingPdf] = React.useState(false);
  const [pdfError, setPdfError] = React.useState<string | null>(null);

  const initialDraft: HandoffSummaryData = handoffDraft ?? {
    patient_name: "Sample Patient (Demo)",
    age_label: "24 years",
    chief_complaint:
      session?.facts.symptoms.join(", ") ||
      "Fatigue and occasional dizziness when standing up",
    duration: session?.facts.duration || "3 weeks",
    onset: session?.facts.onset || "Gradual",
    severity: session?.facts.severity || "Moderate impact on daily routine",
    symptoms: session?.facts.symptoms ?? ["Fatigue / extreme tiredness", "Dizziness on standing"],
    explicit_negatives: session?.facts.explicit_negatives ?? [
      "Chest pain",
      "Shortness of breath",
      "Fainting",
    ],
    unknowns: session?.facts.unknowns ?? [],
    medications: session?.facts.medications ?? ["None reported"],
    questions_for_doctor: [
      "Could basic blood screening (such as CBC/haemoglobin) help clarify my fatigue?",
      "What signs should make me come back earlier?",
    ],
    additional_notes: "Patient-reported pre-visit brief (Sample data, non-clinical).",
    urgency_tier: session?.assessment?.urgency_tier ?? "AMBER",
    generated_at: demoClockIso,
  };

  const [form, setForm] = React.useState<HandoffSummaryData>(initialDraft);

  React.useEffect(() => {
    if (handoffDraft) {
      setForm(handoffDraft);
    }
  }, [handoffDraft]);

  const handleFieldChange = <K extends keyof HandoffSummaryData>(
    key: K,
    value: HandoffSummaryData[K]
  ) => {
    const next = { ...form, [key]: value };
    setForm(next);
    updateHandoffDraft(next);
  };

  const handleDownloadPdf = async () => {
    try {
      setGeneratingPdf(true);
      setPdfError(null);
      const [{ pdf }, { HandoffPdfDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/handoff/HandoffPdfDocument"),
      ]);
      const blob = await pdf(<HandoffPdfDocument data={form} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "carepilot-doctor-handoff.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setPdfError("Could not generate PDF in this browser. You can use Print / Save as PDF instead.");
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text">{t.handoff.title}</h1>
            <Badge variant="amber">{t.brand.demoBadge}</Badge>
          </div>
          <p className="mt-1 text-sm text-text-secondary">{t.handoff.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={handleDownloadPdf} disabled={generatingPdf}>
            <Download className="h-4 w-4" />
            <span>{generatingPdf ? "Generating PDF..." : t.handoff.downloadPdf}</span>
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            <span>{t.handoff.printSummary}</span>
          </Button>
        </div>
      </div>

      {pdfError && (
        <div className="no-print rounded-lg border border-amber-border bg-amber-soft p-3 text-xs text-amber">
          {pdfError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Editable Form */}
        <Card className="no-print space-y-4 lg:col-span-5">
          <h2 className="text-sm font-bold text-text">Edit Patient-Reported Details</h2>
          <p className="text-xs text-text-secondary">
            Strictly observational facts — CarePilot never inserts an AI diagnosis.
          </p>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-text-secondary">Name / Label</label>
              <input
                type="text"
                value={form.patient_name}
                onChange={(e) => handleFieldChange("patient_name", e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
              />
            </div>
            <div>
              <label className="block font-semibold text-text-secondary">Age</label>
              <input
                type="text"
                value={form.age_label}
                onChange={(e) => handleFieldChange("age_label", e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              Chief Concern
            </label>
            <textarea
              rows={2}
              value={form.chief_complaint}
              onChange={(e) => handleFieldChange("chief_complaint", e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-bg p-3 text-sm text-text"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-text-secondary">Duration</label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => handleFieldChange("duration", e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
              />
            </div>
            <div>
              <label className="block font-semibold text-text-secondary">Severity</label>
              <input
                type="text"
                value={form.severity}
                onChange={(e) => handleFieldChange("severity", e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              Current Medications
            </label>
            <input
              type="text"
              value={form.medications.join(", ")}
              onChange={(e) =>
                handleFieldChange(
                  "medications",
                  e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)
                )
              }
              className="mt-1 min-h-[40px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              Questions for the Doctor (one per line)
            </label>
            <textarea
              rows={3}
              value={form.questions_for_doctor.join("\n")}
              onChange={(e) =>
                handleFieldChange(
                  "questions_for_doctor",
                  e.target.value.split("\n").filter(Boolean)
                )
              }
              className="mt-1 w-full rounded-lg border border-border bg-bg p-3 text-sm text-text"
            />
          </div>
        </Card>

        {/* 1-Page Printable Preview */}
        <Card className="border-2 border-border bg-surface p-6 lg:col-span-7">
          <div className="flex items-start justify-between border-b-2 border-primary pb-4">
            <div>
              <div className="flex items-center gap-2 text-primary-dark">
                <FileText className="h-5 w-5" />
                <h2 className="text-lg font-bold">Doctor Handoff Summary</h2>
              </div>
              <p className="mt-0.5 text-xs text-text-secondary">
                Patient-Reported Pre-Visit Brief · {t.brand.demoBadge}
              </p>
            </div>
            {form.urgency_tier && <Badge variant="amber">{form.urgency_tier}</Badge>}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg bg-teal-light/60 p-3 text-xs text-primary-dark">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Non-clinical summary:</strong> Compiled directly from patient responses. Zero
              AI diagnoses or prescriptions included.
            </span>
          </div>

          <dl className="mt-4 space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4 border-b border-border pb-3">
              <div>
                <dt className="text-xs font-semibold uppercase text-text-secondary">Patient</dt>
                <dd className="mt-0.5 font-semibold text-text">
                  {form.patient_name} ({form.age_label})
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-text-secondary">
                  Duration & Severity
                </dt>
                <dd className="mt-0.5 text-text">
                  {form.duration} · {form.severity}
                </dd>
              </div>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase text-text-secondary">
                Chief Reason for Visit
              </dt>
              <dd className="mt-1 text-text">{form.chief_complaint}</dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase text-text-secondary">
                Explicitly Denied Red Flags
              </dt>
              <dd className="mt-1 text-text">
                {form.explicit_negatives.length > 0
                  ? form.explicit_negatives.join(", ")
                  : "None explicitly recorded"}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase text-text-secondary">
                Medications & Unknowns
              </dt>
              <dd className="mt-1 text-text">
                Medications:{" "}
                {form.medications.length > 0 ? form.medications.join(", ") : "None specified"}
              </dd>
              {form.unknowns.length > 0 && (
                <dd className="mt-1 text-xs text-amber">
                  Unsure / Unknown: {form.unknowns.join(", ")}
                </dd>
              )}
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase text-text-secondary">
                Questions for Clinician
              </dt>
              <dd className="mt-1">
                <ul className="list-disc space-y-1 pl-5 text-text">
                  {form.questions_for_doctor.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
