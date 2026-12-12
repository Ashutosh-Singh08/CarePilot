"use client";

import * as React from "react";
import { Download, Trash2, Languages, Eye, Bell, Check } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useDictionary } from "@/hooks/useDictionary";
import { useCarePilotStore } from "@/store/useCarePilotStore";

export default function SettingsPage() {
  const { language, setLanguage, t } = useDictionary();
  const state = useCarePilotStore();
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [statusNotice, setStatusNotice] = React.useState<string | null>(null);

  const handleExportJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      app: "CarePilot (Non-clinical Demo)",
      language: state.language,
      consentGranted: state.consentGranted,
      preferences: state.preferences,
      session: state.session,
      visitPlans: state.visitPlans,
      followUps: state.followUps,
      handoffDraft: state.handoffDraft,
      timeline: state.timeline,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `carepilot-dpdp-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusNotice("JSON data export downloaded.");
  };

  const handleDeleteAll = () => {
    state.deleteAllData();
    setConfirmDelete(false);
    setStatusNotice("All local CarePilot data has been deleted.");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text">{t.settings.title}</h1>
        <p className="mt-1 text-sm text-text-secondary">{t.settings.subtitle}</p>
      </div>

      {statusNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-green-border bg-green-soft p-3 text-sm font-medium text-green">
          <Check className="h-4 w-4" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Language */}
      <Card>
        <div className="flex items-center gap-2 text-primary-dark">
          <Languages className="h-5 w-5" />
          <h2 className="text-base font-bold text-text">{t.onboarding.languageLabel}</h2>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setLanguage("en")}
            className={`min-h-[44px] rounded-lg border px-4 text-sm font-semibold ${
              language === "en"
                ? "border-primary bg-teal-light text-primary-dark"
                : "border-border bg-bg text-text"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage("hi")}
            className={`min-h-[44px] rounded-lg border px-4 text-sm font-semibold ${
              language === "hi"
                ? "border-primary bg-teal-light text-primary-dark"
                : "border-border bg-bg text-text"
            }`}
          >
            हिंदी (Hindi)
          </button>
        </div>
      </Card>

      {/* Accessibility */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-primary-dark">
          <Eye className="h-5 w-5" />
          <h2 className="text-base font-bold text-text">{t.settings.accessibilityHeading}</h2>
        </div>

        <label className="flex min-h-[48px] cursor-pointer items-center justify-between rounded-lg border border-border bg-bg px-4 py-2.5">
          <span className="text-sm font-medium text-text">{t.settings.largeText}</span>
          <input
            type="checkbox"
            checked={state.accessibility.largeText}
            onChange={(e) => state.setAccessibility({ largeText: e.target.checked })}
            className="h-5 w-5 accent-primary"
          />
        </label>

        <label className="flex min-h-[48px] cursor-pointer items-center justify-between rounded-lg border border-border bg-bg px-4 py-2.5">
          <span className="text-sm font-medium text-text">{t.settings.highContrast}</span>
          <input
            type="checkbox"
            checked={state.accessibility.highContrast}
            onChange={(e) => state.setAccessibility({ highContrast: e.target.checked })}
            className="h-5 w-5 accent-primary"
          />
        </label>
      </Card>

      {/* Notifications */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-primary-dark">
            <Bell className="h-5 w-5" />
            <h2 className="text-base font-bold text-text">
              {t.settings.notificationsHeading}
            </h2>
          </div>
          <Badge variant="amber">{t.common.simulatedStatus}</Badge>
        </div>

        <label className="mt-3 flex min-h-[48px] cursor-pointer items-center justify-between rounded-lg border border-border bg-bg px-4 py-2.5">
          <span className="text-sm font-medium text-text">{t.settings.notificationsToggle}</span>
          <input
            type="checkbox"
            checked={state.accessibility.notificationsEnabled}
            onChange={(e) =>
              state.setAccessibility({ notificationsEnabled: e.target.checked })
            }
            className="h-5 w-5 accent-primary"
          />
        </label>
      </Card>

      {/* DPDP Data Export & Deletion */}
      <Card className="space-y-4">
        <h2 className="text-base font-bold text-text">{t.settings.dpdpHeading}</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={handleExportJson}>
            <Download className="h-4 w-4" />
            <span>{t.settings.exportJson}</span>
          </Button>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-4 w-4" />
            <span>{t.settings.deleteAll}</span>
          </Button>
        </div>

        {confirmDelete && (
          <div className="rounded-xl border border-red-border bg-red-soft p-4">
            <p className="text-sm font-semibold text-red">{t.settings.deleteConfirm}</p>
            <div className="mt-3 flex gap-2">
              <Button variant="danger" size="sm" onClick={handleDeleteAll}>
                Confirm Permanent Delete
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                {t.common.cancel}
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
