import type { Locale } from "./locale";

/** Spelling rules she asked for: when n/m makes a nasal vowel, and when it doesn't. */

export type NasalHit = {
  letters: string;
  nasal: boolean;
  symbol: string;
  text: string;
};

const VOWELS = "aàâeéèêëiîïoôuùûüyœ";

const PATTERNS: { letters: string; symbol: string }[] = [
  { letters: "ain", symbol: "ɛ̃" },
  { letters: "ein", symbol: "ɛ̃" },
  { letters: "aim", symbol: "ɛ̃" },
  { letters: "im", symbol: "ɛ̃" },
  { letters: "in", symbol: "ɛ̃" },
  { letters: "yn", symbol: "ɛ̃" },
  { letters: "ym", symbol: "ɛ̃" },
  { letters: "un", symbol: "ɛ̃" },
  { letters: "um", symbol: "ɛ̃" },
  { letters: "om", symbol: "ɔ̃" },
  { letters: "on", symbol: "ɔ̃" },
  { letters: "am", symbol: "ɑ̃" },
  { letters: "an", symbol: "ɑ̃" },
  { letters: "em", symbol: "ɑ̃" },
  { letters: "en", symbol: "ɑ̃" },
];

function isVowel(char: string): boolean {
  return VOWELS.includes(char);
}

/**
 * Find vowel + n/m spellings in a word.
 * Nasal when the n/m ends the syllable: not followed by a vowel, and not nn/mm.
 */
export function findNasalSpellings(word: string, locale: Locale = "zh"): NasalHit[] {
  const cleaned = word.toLowerCase().replace(/[^a-zàâçéèêëîïôùûüœ']/g, "");
  const hits: NasalHit[] = [];
  let i = 0;
  while (i < cleaned.length) {
    let matched = false;
    for (const pattern of PATTERNS) {
      if (!cleaned.startsWith(pattern.letters, i)) continue;
      const after = cleaned[i + pattern.letters.length] ?? "";
      const nasalLetter = pattern.letters.at(-1) ?? "";
      const blocked = after !== "" && (isVowel(after) || after === nasalLetter);
      if (blocked) {
        hits.push({
          letters: pattern.letters + (after === nasalLetter ? after : ""),
          nasal: false,
          symbol: "",
          text:
            locale === "en"
              ? after === nasalLetter
                ? `${pattern.letters[0]} + ${nasalLetter}${nasalLetter} is not nasal. Say the ${nasalLetter}.`
                : `A vowel follows, so this is not nasal. Say the ${nasalLetter}.`
              : after === nasalLetter
                ? `${pattern.letters[0]}＋${nasalLetter}${nasalLetter}，不是鼻音，${nasalLetter} 要唸。`
                : `後面還有母音，不是鼻音，${nasalLetter} 要唸。`,
        });
        i += pattern.letters.length;
        matched = true;
        break;
      }
      hits.push({
        letters: pattern.letters,
        nasal: true,
        symbol: pattern.symbol,
        text:
          locale === "en"
            ? `${pattern.letters} → ${pattern.symbol}. Air through the nose. Don't add an n sound.`
            : `${pattern.letters} → ${pattern.symbol}，氣走鼻子，不要加 n。`,
      });
      i += pattern.letters.length;
      matched = true;
      break;
    }
    if (!matched) i += 1;
  }
  return hits;
}

export const PAIRS = [
  {
    id: "bon",
    nasal: { word: "bon", ipa: "bɔ̃", pose: "ɔ̃" },
    oral: { word: "bonne", ipa: "bɔn", pose: "ɔ" },
    note: "bonne 的 n 後面有 e，n 要唸。",
    noteEn: "bonne has an e after the n, so you pronounce the n.",
  },
  {
    id: "an",
    nasal: { word: "an", ipa: "ɑ̃", pose: "ɑ̃" },
    oral: { word: "Anne", ipa: "an", pose: "a" },
    note: "Anne 是 nn，不是鼻音。",
    noteEn: "Anne is nn, so it is not nasal.",
  },
  {
    id: "vin",
    nasal: { word: "vin", ipa: "vɛ̃", pose: "ɛ̃" },
    oral: { word: "vine", ipa: "vin", pose: "i" },
    note: "vine：n 後面有母音，n 要唸。",
    noteEn: "vine has a vowel after n, so you pronounce the n.",
  },
  {
    id: "plein",
    nasal: { word: "plein", ipa: "plɛ̃", pose: "ɛ̃" },
    oral: { word: "pleine", ipa: "plɛn", pose: "ɛ" },
    note: "pleine 的 n 要唸。",
    noteEn: "In pleine, you pronounce the n.",
  },
] as const;
