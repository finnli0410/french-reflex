/**
 * Lip-sync clock. The animation shares the utterance's duration:
 * estimated first, then stretched to measured speech (boundary events
 * while it plays, and the onstart→onend time cached for the next play).
 * Each phoneme holds, then eases into the next one near the end of its slice.
 */

const VOWELS = new Set(["a", "ɑ", "e", "ɛ", "i", "o", "ɔ", "u", "y", "ə", "ø", "œ", "ɑ̃", "ɔ̃", "ɛ̃", "œ̃"]);
const STOPS = new Set(["p", "b", "t", "d", "k", "g", "ɡ"]);

export type MouthSpeed = "normal" | "slow";

export const SPEED_LABEL: Record<MouthSpeed, string> = {
  normal: "正常",
  slow: "慢",
};

export const DEFAULT_SPEED: MouthSpeed = "slow";

/** 慢 is a clearly slower voice, still in the 0.5–0.6 range. */
export function speechRateFor(speed: MouthSpeed): number {
  return speed === "slow" ? 0.55 : 0.95;
}

const SPEED_KEY = "french-reflex-mouth-speed";

export function loadMouthSpeed(): MouthSpeed {
  try {
    const saved = localStorage.getItem(SPEED_KEY);
    if (saved === "normal" || saved === "slow") return saved;
  } catch {
    /* storage can be blocked */
  }
  return DEFAULT_SPEED;
}

export function saveMouthSpeed(speed: MouthSpeed): void {
  try {
    localStorage.setItem(SPEED_KEY, speed);
  } catch {
    /* ignore */
  }
}

export function phoneWeight(symbol: string): number {
  const phone = symbol.normalize("NFC");
  if (STOPS.has(phone)) return 0.72;
  if (VOWELS.has(phone)) return 1.25;
  return 1;
}

/** Start of each phoneme as a fraction of the whole utterance. */
export function phoneFractions(symbols: readonly string[]): number[] {
  const weights = symbols.map((symbol) => phoneWeight(symbol));
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const starts: number[] = [];
  let cursor = 0;
  for (const weight of weights) {
    starts.push(cursor / total);
    cursor += weight;
  }
  return starts;
}

/** Rough first-play length. Replaced by the measured utterance after one hearing. */
export function estimateUtteranceMs(charCount: number, rate: number): number {
  const chars = Math.max(1, charCount);
  return (chars / 9.2) * (1 / Math.max(0.4, rate)) * 1000;
}

const durationCache = new Map<string, number>();

export function durationKey(text: string, rate: number): string {
  return `${rate.toFixed(2)}|${text}`;
}

export function cachedDuration(text: string, rate: number): number | undefined {
  return durationCache.get(durationKey(text, rate));
}

export function rememberDuration(text: string, rate: number, ms: number): void {
  if (ms > 80 && ms < 20000) durationCache.set(durationKey(text, rate), ms);
}

function smoothstep(amount: number): number {
  const t = Math.min(1, Math.max(0, amount));
  return t * t * (3 - 2 * t);
}

/**
 * Fractional phone index inside an utterance.
 * The pose holds for the first 62% of its slice, then eases forward.
 */
export function indexAtFraction(progress: number, starts: readonly number[]): number {
  if (!starts.length) return 0;
  const time = Math.min(0.999, Math.max(0, progress));
  for (let i = 0; i < starts.length; i += 1) {
    const end = i + 1 < starts.length ? starts[i + 1] : 1;
    if (time <= end || i === starts.length - 1) {
      const span = end - starts[i] || 1;
      const local = (time - starts[i]) / span;
      if (local <= 0.62) return i;
      return i + smoothstep((local - 0.62) / 0.38);
    }
  }
  return starts.length - 1;
}

/** If this sound is made by two articulators touching, where to pulse. */
export function contactKind(symbol: string): "alveolar" | "lips" | "bite" | "velar" | null {
  const phone = symbol.normalize("NFC");
  if ("tdnl".includes(phone) && phone.length === 1) return "alveolar";
  if (phone === "p" || phone === "b" || phone === "m") return "lips";
  if (phone === "f" || phone === "v") return "bite";
  if (phone === "k" || phone === "g" || phone === "ɡ") return "velar";
  return null;
}
