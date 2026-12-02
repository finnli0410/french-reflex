export type Locale = "zh" | "en";

export const LOCALE_KEY = "french-reflex-locale";
export const STATE_KEY = "french-reflex-v1";

type Store = { getItem(key: string): string | null };

/**
 * Saved choice wins. An existing progress file stays 中文.
 * A first launch with a non-Chinese browser language starts in English.
 */
export function resolveLocale(store: Store, language: string): Locale {
  const saved = store.getItem(LOCALE_KEY);
  if (saved === "zh" || saved === "en") return saved;
  if (store.getItem(STATE_KEY)) return "zh";
  const lang = language.toLowerCase();
  if (lang && !lang.startsWith("zh")) return "en";
  return "zh";
}

export function loadLocale(): Locale {
  try {
    return resolveLocale(localStorage, navigator.language || "");
  } catch {
    return "zh";
  }
}

export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    /* private mode */
  }
}
