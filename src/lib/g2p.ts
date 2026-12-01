/**
 * Rule-based French grapheme-to-phoneme fallback.
 * Results are guesses: the lookup screen marks them 推測.
 * A lexicon hit always wins over these rules.
 */

import { phonesOf } from "./ipaTips";

export type WordPron = {
  spelling: string;
  ipa: string;
  latent: string | null;
  aspire: boolean;
  guessed: boolean;
};

const VOWELS = "aàâeéèêëiîïoôuùûüyœ";

const ELISION: Record<string, string> = {
  j: "ʒ",
  l: "l",
  c: "s",
  d: "d",
  n: "n",
  m: "m",
  t: "t",
  s: "s",
  qu: "k",
};

const EXCEPTIONS: Record<string, { ipa: string; latent?: string }> = {
  et: { ipa: "e" },
  est: { ipa: "ɛ", latent: "t" },
  es: { ipa: "ɛ" },
  ai: { ipa: "e" },
  a: { ipa: "a" },
  à: { ipa: "a" },
  y: { ipa: "i" },
  un: { ipa: "ɛ̃", latent: "n" },
  une: { ipa: "yn" },
  le: { ipa: "lə" },
  la: { ipa: "la" },
  les: { ipa: "le", latent: "z" },
  de: { ipa: "də" },
  des: { ipa: "de", latent: "z" },
  je: { ipa: "ʒə" },
  tu: { ipa: "ty" },
  il: { ipa: "il" },
  elle: { ipa: "ɛl" },
  elles: { ipa: "ɛl" },
  on: { ipa: "ɔ̃" },
  nous: { ipa: "nu", latent: "z" },
  vous: { ipa: "vu", latent: "z" },
  ils: { ipa: "il", latent: "z" },
  en: { ipa: "ɑ̃" },
  au: { ipa: "o" },
  aux: { ipa: "o", latent: "z" },
  eau: { ipa: "o" },
  ou: { ipa: "u" },
  où: { ipa: "u" },
  oui: { ipa: "wi" },
  que: { ipa: "kə" },
  me: { ipa: "mə" },
  te: { ipa: "tə" },
  se: { ipa: "sə" },
  ce: { ipa: "sə" },
  ne: { ipa: "nə" },
  du: { ipa: "dy" },
  eu: { ipa: "y" },
  femme: { ipa: "fam" },
  monsieur: { ipa: "məsjø" },
  fils: { ipa: "fis" },
  oeil: { ipa: "œj" },
  œil: { ipa: "œj" },
  oeuf: { ipa: "œf" },
  œuf: { ipa: "œf" },
  soixante: { ipa: "swasɑ̃t" },
  six: { ipa: "sis" },
  dix: { ipa: "dis" },
  sept: { ipa: "sɛt" },
  huit: { ipa: "ɥit" },
  neuf: { ipa: "nœf" },
  cinq: { ipa: "sɛ̃k" },
};

const VERB_ENT = new Set([
  "parlent", "aiment", "finissent", "mangent", "attendent", "entendent",
  "viennent", "tiennent", "prennent", "voient", "croient", "disent",
  "veulent", "peuvent", "doivent", "savent", "connaissent", "mettent",
  "lisent", "écrivent", "ecrivent", "regardent", "trouvent", "donnent",
  "pensent", "passent", "laissent", "semblent", "suivent", "ouvrent",
  "vivent", "boivent", "sortent", "partent", "restent", "tombent",
  "perdent", "vendent", "demandent", "comprennent", "apprennent",
  "appellent", "commencent", "travaillent", "habitent", "écoutent",
  "ecoutent", "jouent", "montrent", "portent", "arrêtent", "arretent",
  "répondent", "repondent", "choisissent", "réussissent", "reussissent",
]);

const NON_ER = new Set([
  "hiver", "enfer", "cancer", "amer", "super", "inter", "hyper",
  "cuiller", "leader", "hamburger", "poker", "scooter", "gangster", "manager",
]);

const ASPIRE = new Set(
  [
    "huit", "ha", "hache", "haie", "haine", "hair", "haler", "halle", "hanche",
    "handicap", "haricot", "hasard", "haut", "haute", "hors", "heros", "heron",
    "hibou", "hideux", "homard", "honte", "horreur", "hurler", "hutte",
  ].map((word) => fold(word)),
);

const TRIGGERS = new Set([
  "les", "des", "ces", "mes", "tes", "ses", "nos", "vos", "leurs",
  "un", "mon", "ton", "son", "aux", "en", "on", "nous", "vous", "ils", "elles",
  "est", "sont", "ont", "suis", "es", "ai", "très", "tres", "bien", "dans",
  "plus", "quand", "dont", "sous", "c'est", "cet",
  "bon", "ancien", "gros", "petit", "grand", "tout", "long", "prochain",
  "certain", "premier", "dernier", "aucun",
]);

const NASAL: [string, string][] = [
  ["oin", "wɛ̃"],
  ["ien", "jɛ̃"],
  ["aim", "ɛ̃"],
  ["ain", "ɛ̃"],
  ["ein", "ɛ̃"],
  ["ym", "ɛ̃"],
  ["yn", "ɛ̃"],
  ["um", "ɛ̃"],
  ["un", "ɛ̃"],
  ["im", "ɛ̃"],
  ["in", "ɛ̃"],
  ["om", "ɔ̃"],
  ["on", "ɔ̃"],
  ["am", "ɑ̃"],
  ["an", "ɑ̃"],
  ["em", "ɑ̃"],
  ["en", "ɑ̃"],
];

function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "");
}

function isVowel(char: string | undefined): boolean {
  return !!char && VOWELS.includes(char);
}

export function splitWords(input: string): string[] {
  return input
    .replace(/[’']/g, "'")
    .split(/[\s,;:!?]+/)
    .map((word) => word.replace(/^[«"“.(]+|[»"”.),]+$/g, ""))
    .filter(Boolean);
}

/** Latent liaison consonant that the citation IPA does not already pronounce. */
export function latentFrom(spelling: string, ipa: string): string | null {
  const word = spelling.toLowerCase().replace(/[’']/g, "'");
  const lastLetter = word.at(-1) ?? "";
  const last = phonesOf(ipa).at(-1) ?? "";
  const nasal = last.normalize("NFD").includes("\u0303");
  if ("sxz".includes(lastLetter) && last !== "s" && last !== "z") return "z";
  if ((lastLetter === "t" || lastLetter === "d") && last !== "t") return "t";
  if (lastLetter === "n" && nasal) return "n";
  if (lastLetter === "m" && nasal) return "m";
  return null;
}

export function shouldLiaise(spelling: string): boolean {
  const word = spelling.toLowerCase().replace(/[’']/g, "'");
  if (word === "et" || word === "pas") return false;
  if (TRIGGERS.has(word)) return true;
  return /(?:^|')est$/.test(word);
}

function vowelStart(ipa: string): boolean {
  const first = phonesOf(ipa)[0];
  if (!first) return false;
  const token = first.normalize("NFC");
  return "aeiouyɛɔəœøɑɑ̃ɔ̃ɛ̃œ̃".includes(token) || first.normalize("NFD").includes("\u0303");
}

export function liaise(words: readonly WordPron[]): string {
  let out = "";
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    if (!word.ipa) continue;
    const next = words[i + 1];
    const link = Boolean(
      next &&
        word.latent &&
        shouldLiaise(word.spelling) &&
        !next.aspire &&
        vowelStart(next.ipa),
    );
    if (out && !out.endsWith("‿")) out += " ";
    out += link ? `${word.ipa}${word.latent}‿` : word.ipa;
  }
  return out;
}

function openRounded(after: string): "ø" | "œ" {
  let rest = after;
  if (rest.endsWith("es")) rest = rest.slice(0, -2);
  else if (rest.endsWith("e")) rest = rest.slice(0, -1);
  rest = rest.replace(/[stxzpdg]+$/g, "");
  return rest ? "œ" : "ø";
}

function oQuality(after: string): "o" | "ɔ" {
  if (/^s[aeiouyàâéèêëîïôùûüœ]/.test(after)) return "o";
  let rest = after;
  if (rest.endsWith("es")) rest = rest.slice(0, -2);
  else if (rest.endsWith("e")) rest = rest.slice(0, -1);
  rest = rest.replace(/[stxzpdg]+$/g, "");
  return rest ? "ɔ" : "o";
}

function isInfinitive(word: string): boolean {
  const bare = word.endsWith("ers") ? word.slice(0, -1) : word;
  return bare.endsWith("er") && bare.length >= 5 && !NON_ER.has(bare);
}

function isSilentEnt(word: string): boolean {
  if (word.endsWith("issent")) return true;
  return VERB_ENT.has(word);
}

type Scan = { ipa: string; latent: string | null };

function scan(word: string): Scan {
  const chars = [...word];
  const n = chars.length;
  let i = 0;
  let latent: string | null = null;
  const out: string[] = [];
  const illIsIl = /^(mill|vill|tranquill|distill|oscill)/.test(word);

  const pushNasal = (grapheme: string, ipa: string) => {
    out.push(ipa);
    const after = chars.slice(i + grapheme.length).join("");
    if (!after) latent = grapheme.endsWith("m") ? "m" : "n";
    i += grapheme.length;
  };

  while (i < n) {
    const rest = chars.slice(i).join("");
    const c = rest[0];

    if (c === "h" || c === "'") {
      i += 1;
      continue;
    }

    if (i === 0 && (rest.startsWith("enn") || rest.startsWith("emm")) && isVowel(rest[3])) {
      out.push("ɑ̃", rest[2] === "m" ? "m" : "n");
      i += 3;
      continue;
    }

    if (rest.startsWith("tion") || rest.startsWith("sion")) {
      const voiced = rest.startsWith("sion");
      const after = rest.slice(4);
      const hard = /question|gestion|stion/.test(word) && !voiced;
      if (!after || !isVowel(after[0])) {
        out.push(hard ? "tjɔ̃" : voiced ? "zjɔ̃" : "sjɔ̃");
        i += 4;
        continue;
      }
      out.push(hard ? "tjɔ" : voiced ? "zjɔ" : "sjɔ");
      i += 3;
      continue;
    }

    if (rest.startsWith("ouille")) {
      out.push("uj");
      i += 6;
      continue;
    }
    if (rest.startsWith("ouil")) {
      out.push("uj");
      i += 4;
      continue;
    }
    if (rest.startsWith("euille") || rest.startsWith("œil")) {
      out.push("œj");
      i += rest.startsWith("œil") ? 3 : 6;
      continue;
    }
    if (rest.startsWith("euil")) {
      out.push("œj");
      i += 4;
      continue;
    }
    if (rest.startsWith("eille")) {
      out.push("ɛj");
      i += 5;
      continue;
    }
    if (rest.startsWith("eil")) {
      out.push("ɛj");
      i += 3;
      continue;
    }
    if (rest.startsWith("aille")) {
      out.push("aj");
      i += 5;
      continue;
    }
    if (rest.startsWith("ail")) {
      out.push("aj");
      i += 3;
      continue;
    }
    if (rest.startsWith("ill")) {
      out.push(illIsIl ? "il" : "ij");
      i += 3;
      continue;
    }

    if ((rest === "er" || rest === "ers") && isInfinitive(word)) {
      out.push("e");
      break;
    }

    if (rest.startsWith("ion") && !isVowel(rest[3])) {
      out.push("jɔ̃");
      i += 3;
      if (!rest.slice(3)) latent = "n";
      continue;
    }

    let nasal: [string, string] | undefined;
    for (const pattern of NASAL) {
      if (!rest.startsWith(pattern[0])) continue;
      const after = rest[pattern[0].length];
      const mark = pattern[0].at(-1);
      if (after && (isVowel(after) || after === mark)) break;
      nasal = pattern;
      break;
    }
    if (nasal) {
      pushNasal(nasal[0], nasal[1]);
      continue;
    }

    if (rest.startsWith("eau")) {
      out.push("o");
      i += 3;
      continue;
    }
    if (rest.startsWith("œu") || rest.startsWith("oeu")) {
      const len = rest.startsWith("œu") ? 2 : 3;
      out.push(openRounded(rest.slice(len)));
      i += len;
      continue;
    }
    if (rest.startsWith("eu")) {
      out.push(openRounded(rest.slice(2)));
      i += 2;
      continue;
    }
    if (rest.startsWith("ou")) {
      out.push(isVowel(rest[2]) ? "w" : "u");
      i += 2;
      continue;
    }
    if (rest.startsWith("oy")) {
      out.push("waj");
      i += 2;
      continue;
    }
    if (rest.startsWith("oi")) {
      out.push("wa");
      i += 2;
      continue;
    }
    if (rest.startsWith("ai") || rest.startsWith("ei")) {
      out.push("ɛ");
      i += 2;
      continue;
    }
    if (rest.startsWith("au")) {
      out.push("o");
      i += 2;
      continue;
    }
    if (rest.startsWith("ph")) {
      out.push("f");
      i += 2;
      continue;
    }
    if (rest.startsWith("ch")) {
      out.push("ʃ");
      i += 2;
      continue;
    }
    if (rest.startsWith("gn")) {
      out.push("ɲ");
      i += 2;
      continue;
    }
    if (rest.startsWith("qu")) {
      out.push("k");
      i += 2;
      continue;
    }
    if (rest.startsWith("gu") && isVowel(rest[2])) {
      out.push("g");
      i += 2;
      continue;
    }

    if (/^[stxzpdg]+$/.test(rest)) {
      const last = rest.at(-1) ?? "";
      if ("sxz".includes(last)) latent = "z";
      else if (last === "t" || last === "d") latent = "t";
      break;
    }

    if (c === "e") {
      const after = rest.slice(1);
      if (after === "" || after === "s") break;
      out.push(/^[bcdfghjklmnpqrstvwxz][aeiouyàâéèêëîïôùûüœh]/.test(after) ? "ə" : "ɛ");
      i += 1;
      continue;
    }
    if (c === "é") {
      out.push("e");
      i += 1;
      continue;
    }
    if ("èêë".includes(c)) {
      out.push("ɛ");
      i += 1;
      continue;
    }
    if ("aàâ".includes(c)) {
      out.push("a");
      i += 1;
      continue;
    }
    if (c === "o" || c === "ô") {
      out.push(c === "ô" ? "o" : oQuality(rest.slice(1)));
      i += 1;
      continue;
    }
    if (rest.startsWith("ui")) {
      out.push("ɥi");
      i += 2;
      continue;
    }
    if ("uùû".includes(c)) {
      out.push("y");
      i += 1;
      continue;
    }
    if ("iîï".includes(c)) {
      out.push(isVowel(rest[1]) ? "j" : "i");
      i += 1;
      continue;
    }
    if (c === "y") {
      const glide = (i > 0 && isVowel(chars[i - 1]) && isVowel(rest[1])) || (i === 0 && isVowel(rest[1]));
      out.push(glide ? "j" : "i");
      i += 1;
      continue;
    }
    if (c === "œ") {
      out.push("œ");
      i += 1;
      continue;
    }
    if (c === "ç") {
      out.push("s");
      i += 1;
      continue;
    }
    if (c === "c") {
      out.push("eiyéèêë".includes(rest[1] ?? "") ? "s" : "k");
      i += 1;
      continue;
    }
    if (c === "g") {
      out.push("eiyéèêë".includes(rest[1] ?? "") ? "ʒ" : "g");
      i += 1;
      continue;
    }
    if (c === "s") {
      if (rest.startsWith("ss")) {
        out.push("s");
        i += 2;
        continue;
      }
      if (i > 0 && isVowel(chars[i - 1]) && isVowel(rest[1])) out.push("z");
      else out.push("s");
      i += 1;
      continue;
    }
    if (c === "x") {
      if (i > 0 && isVowel(chars[i - 1]) && isVowel(rest[1])) out.push("gz");
      else out.push("ks");
      i += 1;
      continue;
    }
    if ("j".includes(c)) {
      out.push("ʒ");
      i += 1;
      continue;
    }
    if (c === "r") {
      out.push("ʁ");
      if (rest[1] === "r") i += 1;
      i += 1;
      continue;
    }
    if ("bpdtfvlmn".includes(c)) {
      out.push(c === "n" || c === "m" || c === "l" || c === "f" || c === "v" || c === "b" || c === "p" || c === "d" || c === "t" ? c : c);
      if (rest[1] === c) i += 1;
      i += 1;
      continue;
    }
    if (c === "k" || c === "w" || c === "z") {
      out.push(c);
      i += 1;
      continue;
    }
    i += 1;
  }

  return { ipa: out.join(""), latent };
}

function speakCore(word: string): Omit<WordPron, "spelling" | "guessed"> {
  const aspire = ASPIRE.has(fold(word)) || word.startsWith("h") && ASPIRE.has(fold(word));
  if (word.endsWith("aient") && word.length > 5) {
    const stem = scan(`${word.slice(0, -5)}e`);
    return { ipa: `${stem.ipa}ɛ`, latent: null, aspire };
  }
  if (isSilentEnt(word)) {
    const stem = scan(`${word.slice(0, -3)}e`);
    return { ipa: stem.ipa, latent: "t", aspire };
  }
  const known = EXCEPTIONS[word];
  if (known) return { ipa: known.ipa, latent: known.latent ?? null, aspire: aspire || word === "huit" };
  const spoken = scan(word);
  return { ipa: spoken.ipa, latent: spoken.latent, aspire };
}

export function g2pWord(raw: string): WordPron {
  const spelling = raw.normalize("NFC").toLowerCase().replace(/[’']/g, "'");
  if (!spelling) return { spelling: raw, ipa: "", latent: null, aspire: false, guessed: true };
  if (spelling.includes("-")) {
    const parts = spelling.split("-").filter(Boolean).map((part) => g2pWord(part));
    return {
      spelling,
      ipa: parts.map((part) => part.ipa).join(""),
      latent: parts.at(-1)?.latent ?? null,
      aspire: parts.some((part) => part.aspire),
      guessed: true,
    };
  }
  if (spelling.includes("'")) {
    const bits = spelling.split("'").filter(Boolean);
    const ipa: string[] = [];
    let latent: string | null = null;
    let aspire = false;
    bits.forEach((bit, index) => {
      if (index < bits.length - 1 && ELISION[bit]) ipa.push(ELISION[bit]);
      else {
        const spoken = speakCore(bit);
        ipa.push(spoken.ipa);
        latent = spoken.latent;
        aspire = aspire || spoken.aspire;
      }
    });
    return { spelling, ipa: ipa.join(""), latent, aspire, guessed: true };
  }
  const spoken = speakCore(spelling);
  return { spelling, ...spoken, guessed: true };
}

export function g2pPhrase(text: string): { ipa: string; words: WordPron[] } {
  const words = splitWords(text).map((word) => g2pWord(word));
  return { ipa: liaise(words), words };
}
