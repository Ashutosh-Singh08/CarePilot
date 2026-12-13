"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldAlert, PlayCircle, MessageSquarePlus } from "lucide-react";
import { UrgentHelpHeader } from "@/components/layout/UrgentHelpHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useDictionary } from "@/hooks/useDictionary";
import { useCarePilotStore } from "@/store/useCarePilotStore";
import type { LanguageCode, ScenarioKey } from "@/types";

export default function OnboardingPage() {
  const router = useRouter();
  const { language, setLanguage, t } = useDictionary();
  const consentGranted = useCarePilotStore((s) => s.consentGranted);
  const completeOnboarding = useCarePilotStore((s) => s.completeOnboarding);

  const [selectedLang, setSelectedLang] = React.useState<LanguageCode>(language);
  const [consentChecked, setConsentChecked] = React.useState<boolean>(consentGranted);
  const [selectedScenario, setSelectedScenario] = React.useState<ScenarioKey | "custom">(
    "fatigue_dizziness"
  );
  const [consentError, setConsentError] = React.useState(false);

  const handleLangChange = (lang: LanguageCode) => {
    setSelectedLang(lang);
    setLanguage(lang);
  };

  const handleStart = () => {
    if (!consentChecked) {
      setConsentError(true);
      return;
    }
    setConsentError(false);

    if (selectedScenario === "custom") {
      completeOnboarding(selectedLang, null);
      router.push("/assess");
      return;
    }

    completeOnboarding(selectedLang, selectedScenario);
    if (selectedScenario === "chest_pain_emergency") {
      router.push("/emergency");
    } else if (selectedScenario === "missed_replan") {
      router.push("/follow-up");
    } else {
      router.push("/assess");
    }
  };

  const scenarioOptions: Array<{
    key: ScenarioKey;
    badge: string;
    variant: "amber" | "red" | "teal" | "neutral";
  }> = [
    { key: "fatigue_dizziness", badge: "Scenario A · AMBER", variant: "amber" },
    { key: "chest_pain_emergency", badge: "Scenario B · RED 112", variant: "red" },
    { key: "missed_replan", badge: "Scenario C · Replan", variant: "teal" },
    { key: "unsupported_ambiguous", badge: "Scenario D · UNCERTAIN", variant: "neutral" },
  ];

  return (
    <div className="min-h-screen bg-bg text-text">
      <UrgentHelpHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <Badge variant="amber" className="mb-2">
            {t.brand.demoBadge}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            {t.onboarding.title}
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary sm:text-base">
            {t.onboarding.subtitle}
          </p>
        </div>

        {/* Step 1: Language */}
        <Card className="mb-5">
          <h2 className="text-sm font-semibold text-text">{t.onboarding.languageLabel}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleLangChange("en")}
              className={`min-h-[48px] rounded-lg border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                selectedLang === "en"
                  ? "border-primary bg-teal-light text-primary-dark"
                  : "border-border bg-bg text-text hover:bg-surface"
              }`}
            >
              English (India)
            </button>
            <button
              type="button"
              onClick={() => handleLangChange("hi")}
              className={`min-h-[48px] rounded-lg border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                selectedLang === "hi"
                  ? "border-primary bg-teal-light text-primary-dark"
                  : "border-border bg-bg text-text hover:bg-surface"
              }`}
            >
              हिंदी (Hindi)
            </button>
          </div>
        </Card>

        {/* Step 2: Privacy & Consent */}
        <Card className="mb-5">
          <div className="flex items-center gap-2 text-primary-dark">
            <ShieldAlert className="h-5 w-5" />
            <h2 className="text-sm font-semibold">{t.onboarding.privacyHeading}</h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-text-secondary">
            {t.onboarding.privacyPoints.map((pt) => (
              <li key={pt} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border border-border bg-bg p-3">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => {
                setConsentChecked(e.target.checked);
                if (e.target.checked) setConsentError(false);
              }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
            />
            <span className="text-sm font-medium text-text">{t.onboarding.consentLabel}</span>
          </label>
          {consentError && (
            <p className="mt-2 text-xs font-semibold text-red" role="alert">
              Please tick the consent checkbox above before continuing.
            </p>
          )}
        </Card>

        {/* Step 3: Scenario Selection */}
        <Card className="mb-6">
          <h2 className="text-sm font-semibold text-text">{t.onboarding.scenarioHeading}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {scenarioOptions.map((item) => {
              const info = t.onboarding.scenarios[item.key as keyof typeof t.onboarding.scenarios];
              const active = selectedScenario === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedScenario(item.key)}
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? "border-primary bg-teal-light/50"
                      : "border-border bg-surface hover:bg-bg"
                  }`}
                >
                  <Badge variant={item.variant}>{item.badge}</Badge>
                  <span className="mt-2 text-sm font-semibold text-text">{info.title}</span>
                  <span className="mt-1 text-xs leading-relaxed text-text-secondary">
                    {info.desc}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSelectedScenario("custom")}
            className={`mt-3 flex min-h-[48px] w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm font-semibold transition-colors ${
              selectedScenario === "custom"
                ? "border-primary bg-teal-light/50 text-primary-dark"
                : "border-border bg-bg text-text hover:bg-surface"
            }`}
          >
            <MessageSquarePlus className="h-4 w-4 shrink-0 text-primary" />
            <span>{t.onboarding.customStart}</span>
          </button>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" onClick={() => router.push("/")}>
            {t.common.back}
          </Button>
          <Button size="lg" onClick={handleStart}>
            <PlayCircle className="h-4 w-4" />
            <span>{t.common.continue}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
