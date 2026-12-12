"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SlidersHorizontal, ArrowRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useDictionary } from "@/hooks/useDictionary";
import { formatHour12 } from "@/lib/format";
import { useCarePilotStore } from "@/store/useCarePilotStore";

const preferencesSchema = z.object({
  budgetInr: z.number().min(0).max(50000),
  preferred_after_hour: z.number().min(0).max(23),
  preferred_date: z.string().min(1),
  max_distance_km: z.number().min(0.5).max(50),
  preferred_language: z.enum(["en", "hi", "kn", "ta"]),
  consultation_mode: z.enum(["in_person", "online", "any"]),
  location_label: z.string().min(2, "Please enter a locality or city"),
  scheme_preference: z.string().optional(),
});

type PreferencesFormValues = z.infer<typeof preferencesSchema>;

export default function PreferencesPage() {
  const router = useRouter();
  const { t } = useDictionary();
  const preferences = useCarePilotStore((s) => s.preferences);
  const updatePreferences = useCarePilotStore((s) => s.updatePreferences);
  const sessionStatus = useCarePilotStore((s) => s.session?.status);

  React.useEffect(() => {
    if (sessionStatus === "emergency_blocked") {
      router.replace("/emergency");
    }
  }, [sessionStatus, router]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PreferencesFormValues>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      budgetInr: Math.round(preferences.max_budget_paise / 100),
      preferred_after_hour: preferences.preferred_after_hour,
      preferred_date: preferences.preferred_date,
      max_distance_km: preferences.max_distance_km,
      preferred_language: preferences.preferred_language,
      consultation_mode: preferences.consultation_mode,
      location_label: preferences.location_label,
      scheme_preference: preferences.scheme_preference ?? "",
    },
  });

  const budgetInr = watch("budgetInr");
  const maxDistance = watch("max_distance_km");
  const afterHour = watch("preferred_after_hour");

  const onSubmit = (values: PreferencesFormValues) => {
    updatePreferences({
      max_budget_paise: Math.round(values.budgetInr * 100),
      preferred_after_hour: values.preferred_after_hour,
      preferred_date: values.preferred_date,
      max_distance_km: values.max_distance_km,
      preferred_language: values.preferred_language,
      consultation_mode: values.consultation_mode,
      location_label: values.location_label,
      scheme_preference: values.scheme_preference?.trim() || null,
    });
    router.push("/clinics");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-primary">
          <SlidersHorizontal className="h-5 w-5" />
          <h1 className="text-2xl font-bold tracking-tight text-text">
            {t.preferences.title}
          </h1>
        </div>
        <p className="mt-1 text-sm text-text-secondary">{t.preferences.subtitle}</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Budget slider + number input */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="budgetInr"
                className="text-sm font-semibold text-text"
              >
                {t.preferences.budgetLabel}
              </label>
              <span className="text-sm font-bold text-primary-dark">
                ₹{Number(budgetInr || 0).toLocaleString("en-IN")}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={2000}
                step={50}
                value={Math.min(2000, Number(budgetInr || 0))}
                onChange={(e) =>
                  setValue("budgetInr", Number(e.target.value), { shouldValidate: true })
                }
                className="h-2 flex-1 cursor-pointer accent-primary"
                aria-label="Maximum consultation budget slider"
              />
              <input
                id="budgetInr"
                type="number"
                min={0}
                max={50000}
                {...register("budgetInr", { valueAsNumber: true })}
                className="min-h-[44px] w-28 rounded-lg border border-border bg-bg px-3 text-sm font-semibold text-text"
              />
            </div>
            {errors.budgetInr && (
              <p className="mt-1 text-xs text-red">{errors.budgetInr.message}</p>
            )}
          </div>

          {/* Preferred date & time */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="preferred_date" className="block text-sm font-semibold text-text">
                {t.preferences.dateLabel}
              </label>
              <input
                id="preferred_date"
                type="date"
                {...register("preferred_date")}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
              />
            </div>

            <div>
              <label
                htmlFor="preferred_after_hour"
                className="block text-sm font-semibold text-text"
              >
                {t.preferences.afterHourLabel} ({formatHour12(afterHour)})
              </label>
              <select
                id="preferred_after_hour"
                {...register("preferred_after_hour", { valueAsNumber: true })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
              >
                {[8, 10, 12, 16, 17, 18, 19, 20, 21].map((h) => (
                  <option key={h} value={h}>
                    At or after {formatHour12(h)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Max distance & Language */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="max_distance_km"
                  className="text-sm font-semibold text-text"
                >
                  {t.preferences.distanceLabel}
                </label>
                <span className="text-xs font-bold text-primary-dark">{maxDistance} km</span>
              </div>
              <input
                id="max_distance_km"
                type="range"
                min={1}
                max={15}
                step={0.5}
                {...register("max_distance_km", { valueAsNumber: true })}
                className="mt-3 h-2 w-full cursor-pointer accent-primary"
              />
            </div>

            <div>
              <label
                htmlFor="preferred_language"
                className="block text-sm font-semibold text-text"
              >
                {t.preferences.languageLabel}
              </label>
              <select
                id="preferred_language"
                {...register("preferred_language")}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-border bg-bg px-3 text-sm text-text"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिंदी)</option>
                <option value="kn">Kannada (ಕನ್ನಡ)</option>
                <option value="ta">Tamil (தமிழ்)</option>
              </select>
            </div>
          </div>

          {/* Consultation Mode */}
          <div>
            <label className="block text-sm font-semibold text-text">
              {t.preferences.modeLabel}
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { value: "in_person", label: "In-person" },
                { value: "online", label: "Online" },
                { value: "any", label: "Any mode" },
              ].map((opt) => {
                const selected = watch("consultation_mode") === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setValue(
                        "consultation_mode",
                        opt.value as "in_person" | "online" | "any"
                      )
                    }
                    className={`min-h-[44px] rounded-lg border px-3 text-sm font-semibold transition-colors ${
                      selected
                        ? "border-primary bg-teal-light text-primary-dark"
                        : "border-border bg-bg text-text hover:bg-surface"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location */}
          <div>
            <label htmlFor="location_label" className="block text-sm font-semibold text-text">
              {t.preferences.locationLabel}
            </label>
            <div className="relative mt-1.5">
              <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-text-secondary" />
              <input
                id="location_label"
                type="text"
                {...register("location_label")}
                placeholder="e.g. Indiranagar, Bengaluru"
                className="min-h-[44px] w-full rounded-lg border border-border bg-bg pl-9 pr-3 text-sm text-text"
              />
            </div>
            {errors.location_label && (
              <p className="mt-1 text-xs text-red">{errors.location_label.message}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
            <Button type="submit" size="lg">
              <span>{t.preferences.saveAndFind}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
