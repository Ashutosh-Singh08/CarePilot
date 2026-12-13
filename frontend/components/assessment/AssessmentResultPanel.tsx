"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Clock,
  Stethoscope,
  BookOpen,
  ExternalLink,
  CheckSquare,
  Square,
  Building2,
  FileText,
  PhoneCall,
  HelpCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { useDictionary } from "@/hooks/useDictionary";
import type { ActionPlan, AssessmentResult } from "@/types";

export function AssessmentResultPanel({
  assessment,
  actionPlan,
  onToggleTask,
}: {
  assessment: AssessmentResult;
  actionPlan: ActionPlan | null;
  onToggleTask: (taskId: string) => void;
}) {
  const { t } = useDictionary();

  const tierVariant =
    assessment.urgency_tier === "RED"
      ? "red"
      : assessment.urgency_tier === "AMBER"
        ? "amber"
        : assessment.urgency_tier === "GREEN"
          ? "green"
          : "neutral";

  const isUncertain = assessment.urgency_tier === "UNCERTAIN";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      {/* Main Urgency Summary */}
      <Card className="border-2 border-primary/25">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={tierVariant} className="px-3 py-1 text-xs font-bold">
              {assessment.urgency_tier}
            </Badge>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-text">
              <Clock className="h-4 w-4 text-primary" />
              {assessment.recommended_timeframe}
            </span>
          </div>
          <Badge variant="teal">
            <Stethoscope className="h-3.5 w-3.5" />
            {assessment.recommended_specialty}
          </Badge>
        </div>

        <h2 className="mt-4 text-lg font-bold text-text">{t.assess.assessmentReadyTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-text">{assessment.summary}</p>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
          {assessment.reasoning}
        </p>

        {assessment.possible_explanations.length > 0 && (
          <div className="mt-4 rounded-lg border border-border bg-bg p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Topics a clinician may evaluate (not a diagnosis)
            </p>
            <ul className="mt-2 space-y-1 text-sm text-text">
              {assessment.possible_explanations.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 rounded-lg border border-amber-border bg-amber-soft/70 p-3 text-xs font-medium text-amber">
          <strong>Escalation guidance:</strong> {assessment.escalation_guidance}
        </div>

        {isUncertain && (
          <div className="mt-4 rounded-xl border border-border bg-teal-light/60 p-4">
            <div className="flex items-start gap-3">
              <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-primary-dark" />
              <div>
                <h3 className="text-sm font-bold text-primary-dark">
                  {t.assess.uncertainHumanTitle}
                </h3>
                <p className="mt-1 text-xs text-text-secondary">
                  {t.assess.uncertainHumanDesc}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href="tel:104"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text hover:bg-bg"
                  >
                    <PhoneCall className="h-3.5 w-3.5 text-primary" />
                    <span>104 State Health Helpline (India)</span>
                  </a>
                  <Link
                    href="/preferences"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-dark"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    <span>Consult a General Physician</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/preferences"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            <Building2 className="h-4 w-4" />
            <span>{t.assess.findCareBtn}</span>
          </Link>
          <Link
            href="/handoff"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-text hover:bg-teal-light/50"
          >
            <FileText className="h-4 w-4 text-primary" />
            <span>{t.assess.downloadHandoffBtn}</span>
          </Link>
        </div>
      </Card>

      {/* Interactive Action Checklist */}
      {actionPlan && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-text">{t.assess.checklistTitle}</h3>
            <span className="text-xs text-text-secondary">
              Reassess by: <strong>{actionPlan.reassess_date}</strong>
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {actionPlan.tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onToggleTask(task.id)}
                className="flex min-h-[48px] w-full items-start gap-3 rounded-lg border border-border bg-bg p-3 text-left transition-colors hover:bg-teal-light/40"
              >
                {task.completed ? (
                  <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-green" />
                ) : (
                  <Square className="mt-0.5 h-5 w-5 shrink-0 text-text-secondary" />
                )}
                <div className="flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-primary-dark">
                    {task.category}
                  </span>
                  <span
                    className={`mt-0.5 block text-sm ${
                      task.completed ? "text-text-secondary line-through" : "text-text"
                    }`}
                  >
                    {task.title}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Citations from fixture sources */}
      {assessment.citations.length > 0 && (
        <Card>
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            <h3 className="text-base font-bold text-text">{t.assess.citationsTitle}</h3>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {assessment.citations.map((cite) => (
              <div
                key={cite.document_id}
                className="rounded-lg border border-border bg-bg p-3.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-primary-dark">{cite.publisher}</span>
                  <span className="shrink-0 text-[11px] text-text-secondary">
                    Reviewed {cite.last_reviewed_date}
                  </span>
                </div>
                <p className="mt-1 font-semibold text-text">
                  {cite.title} — {cite.section}
                </p>
                <p className="mt-1.5 leading-relaxed text-text-secondary">
                  “{cite.passage_text}”
                </p>
                <a
                  href={cite.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <span>Source ({cite.document_id})</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </Card>
      )}
    </motion.div>
  );
}
