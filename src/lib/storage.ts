import type { CardState } from "./scheduler";

export type Settings = {
  roundSize: number;
  includeSwear: boolean;
  voiceURI: string | null;
};

export type Persisted = {
  version: 1;
  cards: Record<string, CardState>;
  streak: number;
  lastPracticeDate: string | null;
  settings: Settings;
  lookups: string[];
};

const KEY = "french-reflex-v1";

export const DEFAULT_STATE: Persisted = {
  version: 1,
  cards: {},
  streak: 0,
  lastPracticeDate: null,
  settings: { roundSize: 10, includeSwear: false, voiceURI: null },
  lookups: [],
};

export function loadState(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      version: 1,
      cards: parsed.cards ?? {},
      lookups: Array.isArray(parsed.lookups) ? parsed.lookups.slice(0, 8) : [],
      settings: { ...DEFAULT_STATE.settings, ...parsed.settings },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: Persisted): void {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function exportPayload(state: Persisted): string {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), state }, null, 2);
}

export function parseImport(raw: string): Persisted | null {
  try {
    const parsed = JSON.parse(raw) as { state?: Persisted; cards?: Persisted["cards"] };
    const state = parsed.state ?? (parsed as Persisted);
    if (!state || typeof state !== "object" || !state.cards || typeof state.cards !== "object") return null;
    return {
      ...DEFAULT_STATE,
      ...state,
      version: 1,
      cards: state.cards,
      settings: { ...DEFAULT_STATE.settings, ...state.settings },
      lookups: Array.isArray(state.lookups) ? state.lookups.slice(0, 8) : [],
    };
  } catch {
    return null;
  }
}
