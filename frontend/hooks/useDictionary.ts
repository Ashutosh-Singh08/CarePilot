"use client";

import { getDictionary } from "@/lib/i18n";
import { useCarePilotStore } from "@/store/useCarePilotStore";

export function useDictionary() {
  const language = useCarePilotStore((s) => s.language);
  const setLanguage = useCarePilotStore((s) => s.setLanguage);
  return {
    language,
    setLanguage,
    t: getDictionary(language),
  };
}
