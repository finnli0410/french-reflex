import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { copyFor, type Copy } from "../lib/copy";
import { loadLocale, saveLocale, type Locale } from "../lib/locale";

type LocaleValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleValue | null>(null);

function applyDocument(locale: Locale): void {
  document.documentElement.lang = locale === "en" ? "en" : "zh-Hant";
  document.title = locale === "en" ? "French Reflex" : "法語反射";
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const initial = loadLocale();
    saveLocale(initial);
    return initial;
  });

  const value = useMemo<LocaleValue>(() => ({
    locale,
    setLocale: (next) => {
      saveLocale(next);
      setLocaleState(next);
      applyDocument(next);
    },
  }), [locale]);

  useEffect(() => {
    applyDocument(locale);
  }, [locale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("locale");
  return value;
}

export function useCopy(): Copy {
  return copyFor(useLocale().locale);
}

export function LanguageToggle() {
  const { locale, setLocale } = useLocale();
  const copy = useCopy();
  return (
    <div className="lang-toggle" role="group" aria-label={copy.langAria} data-testid="lang-toggle">
      <button type="button" className={locale === "zh" ? "on" : ""} data-testid="lang-zh" onClick={() => setLocale("zh")}>
        中文
      </button>
      <button type="button" className={locale === "en" ? "on" : ""} data-testid="lang-en" onClick={() => setLocale("en")}>
        English
      </button>
    </div>
  );
}
