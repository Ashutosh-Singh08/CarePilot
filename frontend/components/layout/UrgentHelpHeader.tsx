"use client";

import Image from "next/image";
import Link from "next/link";
import { PhoneCall, Languages } from "lucide-react";
import { useDictionary } from "@/hooks/useDictionary";
import { Badge } from "@/components/ui/Badge";

export function UrgentHelpHeader({
  showDemoBadge = true,
  onMenuToggle,
}: {
  showDemoBadge?: boolean;
  onMenuToggle?: () => void;
}) {
  const { language, setLanguage, t } = useDictionary();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          {onMenuToggle && (
            <button
              type="button"
              onClick={onMenuToggle}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border bg-bg text-text md:hidden"
              aria-label="Open navigation menu"
            >
              <span className="text-sm font-semibold">Menu</span>
            </button>
          )}
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/assets/icon.svg"
              alt="CarePilot logo"
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg"
            />
            <div className="flex flex-col">
              <span className="text-sm font-bold leading-tight tracking-tight text-text sm:text-base">
                {t.brand.name}
              </span>
              <span className="hidden text-[11px] text-text-secondary sm:inline">
                {t.brand.tagline}
              </span>
            </div>
          </Link>
          {showDemoBadge && (
            <Badge variant="amber" className="hidden sm:inline-flex">
              {t.brand.demoBadge}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-bg px-3 text-xs font-semibold text-text hover:bg-teal-light"
            aria-label="Switch language between English and Hindi"
          >
            <Languages className="h-4 w-4 text-primary" />
            <span>{language === "en" ? "EN / हिं" : "हिं / EN"}</span>
          </button>

          <Link
            href="/emergency"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-red px-3.5 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-[#911b12] sm:text-sm"
          >
            <PhoneCall className="h-4 w-4 shrink-0" />
            <span>{t.common.urgentHelp}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
