import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import type { LanguageCode } from "@/types";

export type Dictionary = typeof en;

const dictionaries: Record<LanguageCode, Dictionary> = {
  en,
  hi: hi as unknown as Dictionary,
};

export function getDictionary(language: LanguageCode): Dictionary {
  return dictionaries[language] ?? en;
}
