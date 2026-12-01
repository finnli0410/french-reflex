/** How long each phone lasts, relative to the others, so stops are shorter than vowels. */

const VOWELS = new Set(["a", "ɑ", "e", "ɛ", "i", "o", "ɔ", "u", "y", "ə", "ø", "œ", "ɑ̃", "ɔ̃", "ɛ̃", "œ̃"]);
const STOPS = new Set(["p", "b", "t", "d", "k", "g", "ɡ"]);

export function phoneWeight(symbol: string): number {
  const phone = symbol.normalize("NFC");
  if (STOPS.has(phone)) return 0.62;
  if (VOWELS.has(phone)) return 1.35;
  if (phone === "m" || phone === "n" || phone === "l") return 0.85;
  return 1;
}

export function phoneClock(symbols: readonly string[], slow: boolean): { starts: number[]; totalMs: number } {
  const weights = symbols.map((symbol) => phoneWeight(symbol));
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const unit = slow ? 250 : 145;
  const starts: number[] = [];
  let cursor = 0;
  for (const weight of weights) {
    starts.push(cursor / total);
    cursor += weight;
  }
  return { starts, totalMs: total * unit };
}

/** Fractional phone index for a 0–1 progress through the weighted timeline. */
export function indexAt(progress: number, starts: readonly number[]): number {
  if (!starts.length) return 0;
  const clamped = Math.min(0.999, Math.max(0, progress));
  for (let i = 0; i < starts.length; i += 1) {
    const end = i + 1 < starts.length ? starts[i + 1] : 1;
    if (clamped >= starts[i] && clamped <= end) {
      const span = end - starts[i] || 1;
      return i + (clamped - starts[i]) / span;
    }
  }
  return starts.length - 1;
}
