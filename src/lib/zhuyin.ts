import { tokenizeIpa } from "./ipaTips";

/** Mixed 注音 + English anchors. Same rules as scripts/cue.py. */
const PLAIN: Record<string, string> = {
  p: "ㄆ", b: "ㄅ", t: "ㄊ", d: "ㄉ", k: "ㄎ", g: "ㄍ", ɡ: "ㄍ",
  f: "ㄈ", v: "ㄪ", s: "ㄙ", z: "ㄗ", m: "ㄇ", n: "ㄋ", l: "ㄌ",
  a: "ㄚ", ɑ: "ㄚ", i: "ㄧ", o: "ㄛ", ɔ: "ㄛ", j: "ㄧ",
};
const VOWELS = new Set(["a", "ɑ", "e", "ɛ", "i", "o", "ɔ", "u", "y", "ə", "ø", "œ", "ɑ̃", "ɔ̃", "ɛ̃", "œ̃"]);
const GLIDES = new Set(["w", "ɥ"]);
const CORE = new Set(["y", "ʁ", "ʒ", "ʃ", "ɲ", "ø", "œ", "ɥ", "ɑ̃", "ɔ̃", "ɛ̃", "œ̃"]);
const LONG: Record<string, string> = {
  y: "ㄩ, 嘴唇圓說 ee",
  u: "ㄨ, oo 像 food",
  ø: "圓唇ㄝ, nurse 不帶 r",
  œ: "開圓唇ㄝ",
  ə: "輕ㄜ",
  e: "閉ㄝ, say 不滑",
  ɛ: "開ㄝ, 像 bed",
  ʁ: "喉嚨漱口",
  "ɑ̃": "ㄤ鼻音, song 不唱 g",
  "ɔ̃": "圓唇鼻音, mon 不唱 n",
  "ɛ̃": "鼻音ㄝ, vin 不唱 n",
  "œ̃": "圓鼻音, 像 un",
  ʒ: "像 vision 的 s",
  ʃ: "英文 sh",
  ɥ: "短ㄩ",
  w: "像 w",
  ɲ: "ny, 像你",
};
const SHORT: Record<string, string> = {
  y: "ㄩ", u: "ㄨ", ø: "圓ㄝ", œ: "圓ㄝ", ə: "ㄜ",
  e: "ㄝ", ɛ: "ㄝ", ʁ: "R",
  "ɑ̃": "ㄤ鼻", "ɔ̃": "ㄛ鼻", "ɛ̃": "ㄝ鼻", "œ̃": "圓鼻",
  ʒ: "J", ʃ: "sh", ɥ: "ㄩ", w: "w", ɲ: "ny",
};
const HEAD: Record<string, string> = { ʁ: "R", ʒ: "J", ʃ: "sh", ɲ: "ny" };

function note(token: string, seen: Set<string>, allowSoft: boolean): string {
  if (!(token in LONG)) return PLAIN[token] ?? token;
  const core = CORE.has(token);
  if (seen.has(token) || (!core && !allowSoft)) return SHORT[token];
  seen.add(token);
  if (token in HEAD) return `${HEAD[token]}(${LONG[token]})`;
  if (token === "ə") return "輕ㄜ";
  return `(${LONG[token]})`;
}

type Syl = { onset: string[]; glide: string | null; vowel: string | null; coda: string[] };

function syllables(tokens: string[]): Syl[] {
  const syls: Syl[] = [];
  let i = 0;
  while (i < tokens.length) {
    if (tokens[i] === "‿") {
      syls.push({ onset: ["‿"], glide: null, vowel: null, coda: [] });
      i += 1;
      continue;
    }
    const onset: string[] = [];
    while (i < tokens.length && !VOWELS.has(tokens[i]) && !GLIDES.has(tokens[i]) && tokens[i] !== "‿") {
      onset.push(tokens[i]);
      i += 1;
    }
    let glide: string | null = null;
    if (i < tokens.length && GLIDES.has(tokens[i])) {
      glide = tokens[i];
      i += 1;
    }
    let vowel: string | null = null;
    if (i < tokens.length && VOWELS.has(tokens[i])) {
      vowel = tokens[i];
      i += 1;
    }
    const coda: string[] = [];
    while (i < tokens.length && !VOWELS.has(tokens[i]) && !GLIDES.has(tokens[i]) && tokens[i] !== "‿") {
      const nxt = tokens[i + 1] ?? "";
      if (VOWELS.has(nxt) || GLIDES.has(nxt)) break;
      coda.push(tokens[i]);
      i += 1;
    }
    syls.push({ onset, glide, vowel, coda });
  }
  return syls;
}

function renderWord(tokens: string[], seen: Set<string>, allowSoft: boolean): string {
  let out = "";
  let started = false;
  for (const syl of syllables(tokens)) {
    if (syl.onset.length === 1 && syl.onset[0] === "‿") {
      out += seen.has("‿") ? "‿" : "‿(連)";
      seen.add("‿");
      started = true;
      continue;
    }
    const bridge = syl.onset.length === 1 && syl.onset[0] === "ʁ" && started;
    let piece = bridge ? "-" : "";
    for (const phone of syl.onset) piece += note(phone, seen, allowSoft);
    let vowelText = "";
    let vowel = syl.vowel;
    if (syl.glide === "w" && vowel === "a" && !seen.has("w")) {
      seen.add("w");
      vowelText = "ㄨㄚ(像 wa)";
      vowel = null;
    } else if (syl.glide === "w" && vowel) {
      vowelText = "ㄨ";
      seen.add("w");
    } else if (syl.glide === "ɥ") {
      vowelText = note("ɥ", seen, allowSoft);
    }
    if (vowel) vowelText += note(vowel, seen, allowSoft);
    if (bridge && vowelText && !vowelText.startsWith("(")) piece += "-";
    piece += vowelText;
    for (const phone of syl.coda) piece += note(phone, seen, allowSoft);
    out += piece;
    started = true;
  }
  return out;
}

/** One short line: 注音, plus an English anchor the first time a fuzzy sound appears. */
export function ipaToCue(ipa: string): string {
  const grouped: string[][] = [[]];
  for (const token of tokenizeIpa(ipa)) {
    if (token === " ") {
      if (grouped[grouped.length - 1].length) grouped.push([]);
      continue;
    }
    grouped[grouped.length - 1].push(token);
  }
  const words = grouped.filter((word) => word.length);
  const build = (allowSoft: boolean, plus: boolean) => {
    const seen = new Set<string>();
    return words.map((word) => renderWord(word, seen, allowSoft)).join(plus ? " + " : " ");
  };
  const shortPhrase = words.length <= 4;
  const full = build(shortPhrase, shortPhrase);
  return full.length <= 72 ? full : build(false, false);
}
