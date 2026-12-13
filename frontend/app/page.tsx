"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ShieldCheck,
  IndianRupee,
  FileCheck2,
  PhoneCall,
  Stethoscope,
  CheckCircle2,
  Lock,
  MapPin,
  Clock,
  Navigation,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { UrgentHelpHeader } from "@/components/layout/UrgentHelpHeader";
import { useDictionary } from "@/hooks/useDictionary";
import { carePilotApi } from "@/services/apiClient";
import { useCarePilotStore } from "@/store/useCarePilotStore";

export default function LandingPage() {
  const { t } = useDictionary();
  const storeLocation = useCarePilotStore((s) => s.preferences.location_label);

  const [coords, setCoords] = React.useState<{ lat: number; lon: number } | null>(
    null
  );
  const [geoLoading, setGeoLoading] = React.useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["landing-live-hospitals", coords?.lat, coords?.lon, storeLocation],
    queryFn: () =>
      carePilotApi.getNearbyHospitals({
        lat: coords?.lat,
        lon: coords?.lon,
        query: coords ? undefined : storeLocation || "Indiranagar, Bengaluru",
        radiusKm: 5,
        limit: 2,
      }),
    staleTime: 60_000,
    retry: 1,
  });

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        setCoords({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
      },
      () => {
        setGeoLoading(false);
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const steps = [
    { num: "01", title: t.landing.step1Title, desc: t.landing.step1Desc, icon: Stethoscope },
    { num: "02", title: t.landing.step2Title, desc: t.landing.step2Desc, icon: FileCheck2 },
    { num: "03", title: t.landing.step3Title, desc: t.landing.step3Desc, icon: IndianRupee },
    { num: "04", title: t.landing.step4Title, desc: t.landing.step4Desc, icon: CheckCircle2 },
  ];

  const diffs = [
    { title: t.landing.diff1Title, desc: t.landing.diff1Desc, icon: PhoneCall },
    { title: t.landing.diff2Title, desc: t.landing.diff2Desc, icon: ShieldCheck },
    { title: t.landing.diff3Title, desc: t.landing.diff3Desc, icon: Lock },
  ];

  return (
    <div className="min-h-screen bg-bg text-text">
      <UrgentHelpHeader />

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:pt-12">
        {/* Hero */}
        <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text-secondary shadow-subtle">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span>{t.landing.heroEyebrow}</span>
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-text sm:text-4xl lg:text-[44px] lg:leading-[1.12]">
              {t.landing.heroTitle}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-text-secondary">
              {t.landing.heroSubtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/onboarding"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-subtle transition-colors hover:bg-primary-dark"
              >
                <span>{t.landing.startAssessment}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/clinics"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text shadow-subtle transition-colors hover:bg-teal-light/50"
              >
                <span>Find nearby hospitals</span>
              </Link>
            </div>

            <p className="mt-4 text-xs text-text-secondary">
              {t.brand.nonClinicalNotice}
            </p>
          </div>

          {/* Live Nearby Hospitals Card (Real OpenStreetMap Data) */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-text-secondary">
                    Live Nearby Care ·{" "}
                    {data?.location_label?.split(",").slice(0, 2).join(",") ||
                      storeLocation ||
                      "Indiranagar, Bengaluru"}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-text">
                    Real hospitals & clinics near you
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={geoLoading}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-bg px-2.5 py-1 text-[11px] font-semibold text-text transition-colors hover:bg-teal-light"
                >
                  {geoLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin text-primary" />
                  ) : (
                    <Navigation className="h-3 w-3 text-primary" />
                  )}
                  <span>Use GPS</span>
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {isLoading && (
                  <>
                    <div className="h-[88px] animate-pulse rounded-xl border border-border bg-bg/80" />
                    <div className="h-[88px] animate-pulse rounded-xl border border-border bg-bg/80" />
                  </>
                )}

                {isError && (
                  <div className="rounded-xl border border-border bg-bg p-4 text-xs text-text-secondary">
                    Could not reach live hospital lookup right now. Open{" "}
                    <Link href="/clinics" className="font-semibold text-primary hover:underline">
                      Find Care
                    </Link>{" "}
                    to retry or search another area.
                  </div>
                )}

                {data?.hospitals.slice(0, 2).map((hospital, idx) => (
                  <a
                    key={hospital.id}
                    href={hospital.maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`block rounded-xl border p-3.5 transition-colors ${
                      idx === 0
                        ? "border-primary/30 bg-teal-light/40 hover:bg-teal-light/65"
                        : "border-border bg-bg/60 hover:bg-bg"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`text-[11px] font-semibold uppercase tracking-wider ${
                            hospital.is_government
                              ? "text-green"
                              : idx === 0
                                ? "text-primary-dark"
                                : "text-text-secondary"
                          }`}
                        >
                          {hospital.is_government
                            ? "Govt / Public"
                            : hospital.facility_type}
                        </span>
                        <h3 className="truncate text-sm font-semibold text-text">
                          {hospital.name}
                        </h3>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs font-bold text-primary-dark shadow-subtle">
                        {hospital.distance_km.toFixed(1)} km
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {hospital.address.split(",").slice(0, 2).join(",")}
                        </span>
                      </span>
                      {hospital.opening_hours && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span>{hospital.opening_hours}</span>
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-[11px] font-medium text-text-secondary">
                      {hospital.price_label}
                    </p>
                  </a>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-text-secondary">
                <span>Live data · OpenStreetMap</span>
                <Link
                  href="/clinics"
                  className="font-semibold text-primary hover:underline"
                >
                  Compare all →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* How it works — clean numbered cards */}
        <section className="mt-14">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h2 className="text-xl font-bold tracking-tight text-text sm:text-2xl">
              {t.landing.howItWorksTitle}
            </h2>
            <span className="text-xs font-medium text-text-secondary">
              4-step closed-loop navigation
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-subtle"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-text-secondary">
                        {step.num}
                      </span>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-light text-primary">
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-text">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Built for real constraints */}
        <section className="mt-12">
          <h2 className="text-xl font-bold tracking-tight text-text sm:text-2xl">
            {t.landing.diffTitle}
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {diffs.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-border bg-surface p-5 shadow-subtle"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-bg text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3.5 text-base font-semibold text-text">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="mt-14 border-t border-border pt-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-text">
                {t.landing.privacyTitle}
              </p>
              <p className="mt-0.5 text-xs text-text-secondary">
                {t.landing.privacyDesc}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/settings"
                className="inline-flex min-h-[40px] items-center rounded-xl border border-border bg-surface px-3.5 text-xs font-medium text-text hover:bg-teal-light/50"
              >
                {t.nav.settings}
              </Link>
              <Link
                href="/emergency"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-red px-3.5 text-xs font-semibold text-white hover:bg-[#911b12]"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>{t.common.urgentHelp}</span>
              </Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
