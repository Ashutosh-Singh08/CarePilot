"use client";

import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  IndianRupee,
  FileCheck2,
  PhoneCall,
  Stethoscope,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { UrgentHelpHeader } from "@/components/layout/UrgentHelpHeader";
import { Badge } from "@/components/ui/Badge";
import { useDictionary } from "@/hooks/useDictionary";

export default function LandingPage() {
  const { t } = useDictionary();

  const steps = [
    { title: t.landing.step1Title, desc: t.landing.step1Desc, icon: Stethoscope },
    { title: t.landing.step2Title, desc: t.landing.step2Desc, icon: FileCheck2 },
    { title: t.landing.step3Title, desc: t.landing.step3Desc, icon: IndianRupee },
    { title: t.landing.step4Title, desc: t.landing.step4Desc, icon: CheckCircle2 },
  ];

  const diffs = [
    { title: t.landing.diff1Title, desc: t.landing.diff1Desc, icon: PhoneCall },
    { title: t.landing.diff2Title, desc: t.landing.diff2Desc, icon: ShieldCheck },
    { title: t.landing.diff3Title, desc: t.landing.diff3Desc, icon: Lock },
  ];

  return (
    <div className="min-h-screen bg-bg text-text">
      <UrgentHelpHeader />

      <div className="border-b border-border bg-teal-light/60 px-4 py-2 text-center text-xs font-medium text-primary-dark">
        {t.brand.nonClinicalNotice}
      </div>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
        {/* Hero */}
        <section className="grid gap-8 border-b border-border pb-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <Badge variant="teal" className="mb-4">
              {t.landing.heroEyebrow}
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              {t.landing.heroTitle}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
              {t.landing.heroSubtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/onboarding"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white shadow-subtle transition-colors hover:bg-primary-dark"
              >
                <span>{t.landing.startAssessment}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-border bg-surface px-5 py-3 text-sm font-semibold text-text hover:bg-teal-light/50"
              >
                <span>{t.landing.tryDemo}</span>
              </Link>
            </div>
          </div>

          {/* Structured Flow Overview (Calm, factual, zero fake stats) */}
          <div className="rounded-xl border border-border bg-surface p-6 shadow-subtle lg:col-span-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary-dark">
                CarePilot Navigation Loop
              </span>
              <Badge variant="amber">{t.brand.demoBadge}</Badge>
            </div>
            <ol className="mt-4 space-y-3.5 text-sm">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-soft text-xs font-bold text-red">
                  !
                </span>
                <div>
                  <p className="font-semibold text-text">Deterministic 112 Safety Gate</p>
                  <p className="text-xs text-text-secondary">
                    Screens EN / HI / Hinglish red flags instantly before any guidance.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-light text-xs font-bold text-primary-dark">
                  2
                </span>
                <div>
                  <p className="font-semibold text-text">Reviewed Medical Citations</p>
                  <p className="text-xs text-text-secondary">
                    Grounded in NHS, MedlinePlus, ICMR, WHO, and MoHFW passages.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-light text-xs font-bold text-primary-dark">
                  3
                </span>
                <div>
                  <p className="font-semibold text-text">Transparent ₹ Cost + Schedule Fit</p>
                  <p className="text-xs text-text-secondary">
                    Compares Govt PHC (₹0), Charitable, Evening Clinics, and TeleHealth.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-light text-xs font-bold text-primary-dark">
                  4
                </span>
                <div>
                  <p className="font-semibold text-text">Doctor Handoff PDF & Replanning</p>
                  <p className="text-xs text-text-secondary">
                    One-page visit summary + closed-loop barrier follow-up.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* How it works */}
        <section className="py-10">
          <h2 className="text-xl font-bold tracking-tight text-text sm:text-2xl">
            {t.landing.howItWorksTitle}
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="border-t-2 border-primary/30 pt-4">
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-3 text-sm font-semibold text-text">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Differentiators */}
        <section className="border-t border-border py-10">
          <h2 className="text-xl font-bold tracking-tight text-text sm:text-2xl">
            {t.landing.diffTitle}
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {diffs.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-border bg-surface p-5 shadow-subtle"
                >
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-3 text-base font-semibold text-text">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Privacy & Emergency Footer Banner */}
        <section className="mt-4 grid gap-4 rounded-xl border border-border bg-surface p-6 sm:grid-cols-2 sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-text">{t.landing.privacyTitle}</h2>
            <p className="mt-1 text-sm text-text-secondary">{t.landing.privacyDesc}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:justify-end">
            <Link
              href="/settings"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-border bg-bg px-4 text-sm font-medium text-text hover:bg-teal-light"
            >
              {t.nav.settings}
            </Link>
            <Link
              href="/emergency"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-red px-4 text-sm font-semibold text-white hover:bg-[#911b12]"
            >
              <PhoneCall className="h-4 w-4" />
              <span>{t.common.urgentHelp}</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
