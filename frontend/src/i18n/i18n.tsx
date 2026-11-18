import type { Locale as DateLocale } from "date-fns";
import { enGB, ru as ruDates } from "date-fns/locale";
import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { en, type Messages } from "./en";
import { ru } from "./ru";

export type Locale = "en" | "ru";

export const LOCALES: { value: Locale; label: string }[] = [
  { value: "en", label: "EN" },
  { value: "ru", label: "RU" },
];

const MESSAGES: Record<Locale, Messages> = { en, ru };
const DATE_LOCALES: Record<Locale, DateLocale> = { en: enGB, ru: ruDates };
const STORAGE_KEY = "pocket.locale";

function initialLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "ru") return stored;
  } catch {
    // storage blocked - fall back to the browser language
  }
  return navigator.language.toLowerCase().startsWith("ru") ? "ru" : "en";
}

interface I18n {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Typed dictionary: t.tasks.newTask, t.inventory.items(3) */
  t: Messages;
  /** date-fns locale for format(): weekday/month names */
  dateLocale: DateLocale;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // not persisted, still switches for this session
    }
  }, []);

  const value = useMemo(
    () => ({ locale, setLocale, t: MESSAGES[locale], dateLocale: DATE_LOCALES[locale] }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
