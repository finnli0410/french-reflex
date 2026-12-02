/**
 * Mouth-shape tips from the IPA at the end of a 發音 cell.
 * One short line each, anchored to a sound she already knows.
 */

import type { Locale } from "./locale";
import { soundFor, type SoundPose } from "./sounds";
import { TIP_EN } from "./tipEn";

export type MouthTip = {
  symbol: string;
  text: string;
  poseId?: string;
};

const ORAL_VOWELS = new Set(["a", "e", "i", "o", "u", "y", "ɛ", "ɔ", "ə", "œ", "ø", "ɑ"]);

export function tokenizeIpa(ipa: string): string[] {
  const chars = [...ipa.normalize("NFD")];
  const tokens: string[] = [];
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === " ") {
      tokens.push(" ");
      continue;
    }
    if (ch === "." || ch === "ˈ" || ch === "ˌ" || ch === "'" || ch === "ʲ" || ch === "ʼ") continue;
    if (ch === "‿") {
      tokens.push("‿");
      continue;
    }
    if (ORAL_VOWELS.has(ch)) {
      let token = ch;
      if (chars[i + 1] === "\u0303") {
        token += "\u0303";
        i += 1;
      }
      tokens.push(token.normalize("NFC"));
      continue;
    }
    if (ch === "\u0303") continue;
    tokens.push(ch);
  }
  return tokens;
}

export function phonesOf(ipa: string): string[] {
  return tokenizeIpa(ipa).filter((token) => token !== " " && token !== "‿");
}

const VOWEL_LETTERS = new Set(["a", "e", "i", "o", "u", "y"]);

function stripMarks(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "");
}

function lastWord(expression: string): string {
  const cleaned = expression
    .replace(/\((?:e|es|s)\)/gi, "")
    .replace(/[«»"“”!?.,:;…()]/g, " ")
    .replace(/[+/／]/g, " ");
  const words = cleaned.split(/\s+/).filter(Boolean);
  return words[words.length - 1] ?? "";
}

function consonantSound(letter: string): string[] {
  switch (letter) {
    case "c":
    case "q":
    case "k":
      return ["k", "s"];
    case "g":
      return ["g", "ɡ", "ʒ"];
    case "s":
    case "x":
    case "z":
      return ["s", "z"];
    case "r":
      return ["ʁ", "r"];
    case "t":
    case "d":
    case "p":
    case "b":
    case "f":
    case "v":
    case "l":
    case "m":
    case "n":
      return [letter];
    default:
      return [];
  }
}

function ipaEndsWith(ipa: string, sounds: readonly string[]): boolean {
  const tokens = phonesOf(ipa);
  const last = tokens[tokens.length - 1];
  return !!last && sounds.includes(last);
}

function nasalSpelling(before: string, letter: string): boolean {
  if (letter !== "n" && letter !== "m") return false;
  return /(a|e|i|o|u|y|ai|ei|oi)$/.test(stripMarks(before));
}

function tipText(sound: SoundPose, locale: Locale): string {
  if (locale === "en") return TIP_EN[sound.id] ?? sound.tip;
  return sound.tip;
}

/** Silent letters and liaison, one short line each. */
export function endingTips(expression: string, ipa: string, locale: Locale = "zh"): MouthTip[] {
  const tips: MouthTip[] = [];
  const tokens = tokenizeIpa(ipa);
  if (tokens.includes("‿")) {
    tips.push({
      symbol: "‿",
      text: locale === "en" ? "Liaison: the final consonant links onto the next vowel." : "連音：字尾子音接到下一個母音。",
    });
  }

  const word = lastWord(expression);
  if (!word) return tips;
  const core = (word.split(/['’]/).pop() ?? word).normalize("NFC");
  const chars = [...core];
  const lower = chars.map((ch) => ch.toLowerCase());
  const plain = stripMarks(core).toLowerCase();
  if (!plain) return tips;

  let lastVowel = -1;
  lower.forEach((ch, index) => {
    if (VOWEL_LETTERS.has(stripMarks(ch))) lastVowel = index;
  });

  const functionE = /^(qu|[bcdfghjklmnpqrstvwxz])e$/.test(plain) || /^(es|les|des|ces|mes|tes|ses)$/.test(plain);
  const pronouncedSchwa = ipaEndsWith(ipa, ["ə", "œ"]);
  if (!functionE && !pronouncedSchwa && lastVowel >= 0) {
    const vowelChar = lower[lastVowel];
    const unaccentedE = vowelChar === "e";
    const after = stripMarks(lower.slice(lastVowel + 1).join(""));
    const before = lastVowel > 0 ? stripMarks(lower[lastVowel - 1]) : "";
    const consonantBefore = before !== "" && !VOWEL_LETTERS.has(before);
    if (unaccentedE && /^(s)?$/.test(after) && consonantBefore) {
      tips.push({ symbol: "e", text: locale === "en" ? "The final e is silent." : "字尾 e 不唸。" });
    }
  }

  const trailing = lastVowel >= 0 ? plain.slice(lastVowel + 1) : "";
  const silent: string[] = [];
  const before = plain.slice(0, lastVowel + 1);
  const nasalInIpa = tokens.some((token) => token.normalize("NFD").includes("\u0303"));
  for (const letter of trailing) {
    if (letter === "l" && /il(l)?$/.test(plain) && ipaEndsWith(ipa, ["j"])) continue;
    if (nasalSpelling(before, letter) && nasalInIpa) continue;
    const sounds = consonantSound(letter);
    if (!sounds.length) continue;
    if (!ipaEndsWith(ipa, sounds)) silent.push(letter);
  }
  if (silent.length) {
    const listed = [...new Set(silent)].join(locale === "en" ? ", " : "、");
    tips.push({
      symbol: listed,
      text: locale === "en" ? `The final ${listed} is silent.` : `字尾 ${listed} 不唸。`,
    });
  }

  if (/(^|['’])h/i.test(word) && !ipa.toLowerCase().includes("h")) {
    tips.push({ symbol: "h", text: locale === "en" ? "The h is silent." : "h 不發音。" });
  }
  return tips;
}

const MAX_SOUND_TIPS = 6;

export function soundTips(ipa: string, options?: { trickyOnly?: boolean; locale?: Locale }): MouthTip[] {
  const trickyOnly = options?.trickyOnly ?? true;
  const locale = options?.locale ?? "zh";
  const found: SoundPose[] = [];
  const seen = new Set<string>();
  for (const token of phonesOf(ipa)) {
    const sound = soundFor(token);
    if (!sound || seen.has(sound.id)) continue;
    if (trickyOnly && !sound.atlas) continue;
    seen.add(sound.id);
    found.push(sound);
  }
  found.sort((a, b) => a.priority - b.priority);
  return found.slice(0, MAX_SOUND_TIPS).map((sound) => ({
    symbol: sound.symbol,
    text: tipText(sound, locale),
    poseId: sound.id,
  }));
}

export function mouthTips(expression: string, ipa: string, locale: Locale = "zh"): MouthTip[] {
  const tricky = soundTips(ipa, { trickyOnly: true, locale });
  const extras = tricky.length
    ? []
    : soundTips(ipa, { trickyOnly: false, locale }).filter((tip) => "aeiouɛɔøœəɑ".includes(tip.symbol)).slice(0, 3);
  return [...tricky, ...extras, ...endingTips(expression, ipa, locale)];
}

/** One English line plus the IPA symbol, for the card in English mode. */
export function englishCue(ipa: string): string {
  const tricky = soundTips(ipa, { trickyOnly: true, locale: "en" });
  const order = phonesOf(ipa);
  const plain = soundTips(ipa, { trickyOnly: false, locale: "en" })
    .slice()
    .sort((a, b) => order.indexOf(a.symbol) - order.indexOf(b.symbol));
  const line = tricky[0] ?? plain[0];
  if (!line) return "Keep each vowel pure. Don't glide it.";
  return `${line.text} /${line.symbol}/`;
}

export function tipFor(symbol: string): string {
  return soundFor(symbol)?.tip ?? "";
}
