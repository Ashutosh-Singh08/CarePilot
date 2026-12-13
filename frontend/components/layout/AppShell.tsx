"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquareHeart,
  SlidersHorizontal,
  Building2,
  CalendarClock,
  FileText,
  CheckCircle2,
  History,
  Settings,
  AlertTriangle,
  X,
} from "lucide-react";
import { UrgentHelpHeader } from "@/components/layout/UrgentHelpHeader";
import { useDictionary } from "@/hooks/useDictionary";
import { cn } from "@/lib/utils";
import { useCarePilotStore } from "@/store/useCarePilotStore";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useDictionary();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const sessionStatus = useCarePilotStore((s) => s.session?.status);

  const navItems = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/assess", label: t.nav.assess, icon: MessageSquareHeart },
    { href: "/preferences", label: t.nav.preferences, icon: SlidersHorizontal },
    { href: "/clinics", label: t.nav.clinics, icon: Building2 },
    { href: "/appointments", label: t.nav.appointments, icon: CalendarClock },
    { href: "/handoff", label: t.nav.handoff, icon: FileText },
    { href: "/follow-up", label: t.nav.followUp, icon: CheckCircle2 },
    { href: "/timeline", label: t.nav.timeline, icon: History },
    { href: "/settings", label: t.nav.settings, icon: Settings },
  ];

  const bottomNavItems = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/assess", label: t.nav.assess, icon: MessageSquareHeart },
    { href: "/clinics", label: t.nav.clinics, icon: Building2 },
    { href: "/appointments", label: t.nav.appointments, icon: CalendarClock },
    { href: "/follow-up", label: t.nav.followUp, icon: CheckCircle2 },
  ];

  const isEmergencyBlocked = sessionStatus === "emergency_blocked";

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <UrgentHelpHeader onMenuToggle={() => setMobileMenuOpen(true)} />

      {/* Non-clinical persistent disclaimer bar */}
      <div className="no-print mx-auto mt-2 w-full max-w-7xl px-3 sm:px-6">
        <div className="rounded-xl border border-border/80 bg-teal-light/55 px-4 py-1.5 text-center text-xs text-primary-dark">
          {t.brand.nonClinicalNotice}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-3 py-5 pb-24 sm:px-6 md:pb-8">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden w-60 shrink-0 md:block">
          <nav
            aria-label="Main navigation"
            className="sticky top-24 flex flex-col gap-1 rounded-2xl border border-border bg-surface p-3 shadow-card"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const blockedByEmergency =
                isEmergencyBlocked &&
                ["/clinics", "/preferences", "/appointments"].includes(item.href);

              return (
                <Link
                  key={item.href}
                  href={blockedByEmergency ? "/emergency" : item.href}
                  className={cn(
                    "flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-teal-light text-primary-dark font-semibold"
                      : "text-text-secondary hover:bg-bg hover:text-text",
                    blockedByEmergency && "opacity-60"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            <div className="my-2 border-t border-border" />

            <Link
              href="/emergency"
              className={cn(
                "flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                pathname === "/emergency"
                  ? "bg-red text-white"
                  : "bg-red-soft text-red hover:bg-red hover:text-white"
              )}
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t.nav.emergency}</span>
            </Link>
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-text/30"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-surface p-4 shadow-card">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-base font-bold text-text">{t.brand.name}</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                        active
                          ? "bg-teal-light text-primary-dark font-semibold"
                          : "text-text-secondary hover:bg-bg"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-surface md:hidden"
      >
        <div className="grid grid-cols-5">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium",
                  active ? "text-primary font-semibold" : "text-text-secondary"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
