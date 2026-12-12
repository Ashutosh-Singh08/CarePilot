"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PhoneCall, AlertOctagon, ShieldAlert, RotateCcw } from "lucide-react";
import { useDictionary } from "@/hooks/useDictionary";
import { useCarePilotStore } from "@/store/useCarePilotStore";

export default function EmergencyPage() {
  const router = useRouter();
  const { language, t } = useDictionary();
  const safetyResult = useCarePilotStore((s) => s.session?.safety_result);
  const startNewSession = useCarePilotStore((s) => s.startNewSession);

  const handleClear = () => {
    startNewSession();
    router.push("/assess");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Deterministic RED Alert Card — ZERO clinic listings, prices, or sponsored links */}
      <section
        aria-live="assertive"
        className="rounded-2xl border-2 border-red bg-red-soft p-6 sm:p-8"
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-red px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
          <AlertOctagon className="h-4 w-4" />
          <span>{t.emergency.badge}</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-red sm:text-3xl">
          {t.emergency.title}
        </h1>
        <p className="mt-2 text-base font-medium text-text">
          {safetyResult
            ? language === "hi"
              ? safetyResult.guidance_hi
              : safetyResult.guidance_en
            : t.emergency.subtitle}
        </p>

        {safetyResult?.matched_triggers && safetyResult.matched_triggers.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {safetyResult.matched_triggers.map((trigger) => (
              <span
                key={trigger}
                className="rounded-md border border-red-border bg-surface px-2.5 py-1 text-xs font-semibold text-red"
              >
                Trigger: {trigger.replaceAll("_", " ")}
              </span>
            ))}
          </div>
        )}

        <div className="mt-6">
          <a
            href="tel:112"
            className="inline-flex min-h-[56px] w-full items-center justify-center gap-3 rounded-xl bg-red px-6 py-4 text-lg font-bold text-white shadow-card transition-colors hover:bg-[#911b12] sm:w-auto"
          >
            <PhoneCall className="h-6 w-6" />
            <span>{t.emergency.call112}</span>
          </a>
        </div>
      </section>

      {/* Immediate Guidance */}
      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="text-base font-bold text-text">{t.emergency.stepsTitle}</h2>
        <ol className="mt-3 space-y-3 text-sm text-text">
          {t.emergency.steps.map((step, idx) => (
            <li key={step} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-soft text-xs font-bold text-red">
                {idx + 1}
              </span>
              <span className="pt-0.5 leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Blocked notice */}
      <section className="flex items-start gap-3 rounded-xl border border-red-border bg-surface p-4 text-sm text-text-secondary">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red" />
        <p>{t.emergency.blockedNotice}</p>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link
          href="/dashboard"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-text hover:bg-bg"
        >
          {t.nav.dashboard}
        </Link>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-text-secondary hover:bg-bg hover:text-text"
        >
          <RotateCcw className="h-4 w-4" />
          <span>{t.emergency.clearEmergency}</span>
        </button>
      </div>
    </div>
  );
}
