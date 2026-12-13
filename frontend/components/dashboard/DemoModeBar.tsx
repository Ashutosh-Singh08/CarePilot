"use client";

import { Clock, RotateCcw, FastForward, FlaskConical } from "lucide-react";
import { useDictionary } from "@/hooks/useDictionary";
import { formatKolkataDateTime } from "@/lib/format";
import { useCarePilotStore } from "@/store/useCarePilotStore";
import { Badge } from "@/components/ui/Badge";

export function DemoModeBar() {
  const { t } = useDictionary();
  const demoClockIso = useCarePilotStore((s) => s.demoClockIso);
  const advanceDemoTime = useCarePilotStore((s) => s.advanceDemoTime);
  const resetDemo = useCarePilotStore((s) => s.resetDemo);

  return (
    <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-border bg-amber-soft/70 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <Badge variant="amber" className="gap-1">
          <FlaskConical className="h-3.5 w-3.5" />
          {t.brand.demoBadge}
        </Badge>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text">
          <Clock className="h-3.5 w-3.5 text-amber" />
          <span>{t.dashboard.demoClock}:</span>
          <strong className="font-semibold">{formatKolkataDateTime(demoClockIso)}</strong>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => advanceDemoTime(24)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-border bg-surface px-3 py-1.5 text-xs font-semibold text-amber hover:bg-amber-soft"
        >
          <FastForward className="h-3.5 w-3.5" />
          <span>{t.common.advanceDemoTime}</span>
        </button>
        <button
          type="button"
          onClick={resetDemo}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-bg hover:text-text"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{t.common.resetDemo}</span>
        </button>
      </div>
    </div>
  );
}
