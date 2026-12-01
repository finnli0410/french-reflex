import { tokenizeIpa } from "./ipaTips";

/** Same anchors as scripts/cue.py — a short 注音 reading, not a phonetic essay. */
const ZH: Record<string, string> = {
  "ɑ̃": "ㄤ",
  "ɔ̃": "ㄛ̃",
  "ɛ̃": "ㄝ̃",
  "œ̃": "ㄜ̃",
  œ: "圓ㄝ",
  ø: "圓ㄝ",
  ə: "ㄜ",
  ɛ: "ㄝ",
  ɔ: "ㄛ",
  ɑ: "ㄚ",
  a: "ㄚ",
  e: "ㄝ",
  i: "ㄧ",
  o: "ㄛ",
  u: "ㄨ",
  y: "ㄩ",
  ʃ: "ㄒ",
  ʒ: "ㄖ",
  ɲ: "ㄋㄧ",
  ʁ: "R",
  ŋ: "ㄥ",
  ɡ: "ㄍ",
  g: "ㄍ",
  k: "ㄍ",
  p: "ㄆ",
  b: "ㄅ",
  t: "ㄊ",
  d: "ㄉ",
  f: "ㄈ",
  v: "ㄪ",
  s: "ㄙ",
  z: "ㄗ",
  m: "ㄇ",
  n: "ㄋ",
  l: "ㄌ",
  j: "ㄧ",
  w: "ㄨ",
  ɥ: "ㄩ",
};

function zhFor(token: string): string {
  return ZH[token.normalize("NFC")] ?? "";
}

export function ipaToCue(ipa: string): string {
  const pieces: string[] = [];
  let buf = "";
  for (const token of tokenizeIpa(ipa)) {
    if (token === " ") {
      if (buf) pieces.push(buf);
      buf = "";
      continue;
    }
    if (token === "‿") {
      buf += "‿";
      continue;
    }
    buf += zhFor(token) || token;
  }
  if (buf) pieces.push(buf);
  return pieces.join(" ");
}
