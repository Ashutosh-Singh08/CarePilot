"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PhoneCall, Languages, Menu } from "lucide-react";
import { useDictionary } from "@/hooks/useDictionary";
import { cn } from "@/lib/utils";

export function UrgentHelpHeader({
  showDemoBadge = false,
  onMenuToggle,
}: {
  showDemoBadge?: boolean;
  onMenuToggle?: () => void;
}) {
  const pathname = usePathname();
  const { language, setLanguage, t } = useDictionary();

  const quickLinks = [
    { href: "/", label: "Home" },
    { href: "/assess", label: t.nav.assess },
    { href: "/clinics", label: t.nav.clinics },
    { href: "/dashboard", label: t.nav.dashboard },
  ];

  return (
    <header className="no-print sticky top-0 z-30 px-3 pt-3 sm:px-6">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl border border-border bg-surface/95 px-3.5 py-2.5 shadow-card backdrop-blur-md sm:px-5">
        {/* Left: Mobile menu + Brand */}
        <div className="flex items-center gap-2.5">
          {onMenuToggle && (
            <button
              type="button"
              onClick={onMenuToggle}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-bg text-text transition-colors hover:bg-teal-light md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/assets/icon.svg"
              alt="CarePilot logo"
              width={32}
              height={32}
              className="h-8 w-8 rounded-xl"
            />
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-text">
                {t.brand.name}
              </span>
              {showDemoBadge && (
                <span className="hidden rounded-full border border-amber-border bg-amber-soft px-2 py-0.5 text-[11px] font-medium text-amber sm:inline-flex">
                  {t.brand.demoBadge}
                </span>
              )}
            </div>
          </Link>
        </div>

        {/* Center: Card-style pill navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-xl border border-border/70 bg-bg/80 p-1 lg:flex"
        >
          {quickLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-surface text-text font-semibold shadow-subtle"
                    : "text-text-secondary hover:text-text"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Language & 112 Urgent Help */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-bg px-3 text-xs font-semibold text-text transition-colors hover:bg-teal-light"
            aria-label="Switch language between English and Hindi"
          >
            <Languages className="h-3.5 w-3.5 text-primary" />
            <span>{language === "en" ? "EN / हिं" : "हिं / EN"}</span>
          </button>

          <Link
            href="/emergency"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-red px-3.5 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-[#911b12]"
          >
            <PhoneCall className="h-3.5 w-3.5 shrink-0" />
            <span>{t.common.urgentHelp}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
