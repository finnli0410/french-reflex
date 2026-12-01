/** Best-effort map from IPA phones back onto the French spelling, for the moving highlight. */

export type PhoneSpan = { phone: string; start: number; end: number };

const GRAPHEMES: Record<string, string[]> = {
  "ɑ̃": ["an", "am", "en", "em"],
  "ɔ̃": ["on", "om"],
  "ɛ̃": ["ain", "ein", "im", "in", "yn", "ym", "un", "um"],
  "œ̃": ["un", "um"],
  ø: ["eu", "oeu"],
  œ: ["oeu", "oe", "eu"],
  ə: ["e"],
  ɛ: ["ai", "ei", "ê", "è", "e"],
  e: ["ez", "er", "ed", "é", "e"],
  o: ["eau", "au", "ô", "o"],
  ɔ: ["o"],
  u: ["ou"],
  y: ["u", "û", "ù"],
  a: ["à", "â", "a"],
  ɑ: ["â", "a"],
  i: ["ï", "î", "i", "y"],
  ʃ: ["sch", "ch"],
  ʒ: ["ge", "gi", "j"],
  ɲ: ["gn"],
  ʁ: ["rr", "r"],
  j: ["ill", "ll", "i", "y"],
  w: ["ou", "w"],
  ɥ: ["u"],
  k: ["qu", "c", "k", "q"],
  s: ["ss", "ç", "c", "s"],
  z: ["s", "z"],
  g: ["gu", "g"],
  ɡ: ["gu", "g"],
  b: ["b"],
  p: ["p"],
  d: ["d"],
  t: ["t"],
  f: ["f"],
  v: ["v"],
  m: ["mm", "m"],
  n: ["nn", "n"],
  l: ["ll", "l"],
};

function foldChar(char: string): string {
  return char.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function fold(value: string): string {
  return [...value].map(foldChar).join("");
}

function isGap(char: string): boolean {
  return /[\s'’-]/.test(char);
}

/**
 * Walk the spelling once. Each phone consumes the longest matching grapheme
 * at the cursor. Silent h, spaces, and apostrophes are skipped, not highlighted.
 */
export function alignPhones(text: string, phones: readonly string[]): PhoneSpan[] {
  const chars = [...text];
  let index = 0;
  const spans: PhoneSpan[] = [];

  const skipGaps = () => {
    while (index < chars.length && isGap(chars[index])) index += 1;
  };

  for (const phone of phones) {
    skipGaps();
    const options = [...(GRAPHEMES[phone.normalize("NFC")] ?? []), phone].sort((a, b) => fold(b).length - fold(a).length);
    let matched = 0;
    const tryMatch = () => {
      for (const grapheme of options) {
        const size = [...grapheme].length;
        const slice = chars.slice(index, index + size).map(foldChar).join("");
        if (slice && slice === fold(grapheme)) {
          matched = size;
          return;
        }
      }
    };
    tryMatch();
    if (!matched && index < chars.length && foldChar(chars[index]) === "h") {
      index += 1;
      skipGaps();
      tryMatch();
    }
    if (!matched && index < chars.length && !isGap(chars[index])) matched = 1;
    spans.push({ phone, start: index, end: index + matched });
    index += matched;
  }
  return spans;
}
