/** Text prepared for speechSynthesis. French stays French; noise is removed. */

const GENDER_MARK = /\((?:e|es|s)\)/gi;

export function speechText(input: string): string {
  const withoutGender = input.replace(GENDER_MARK, "");
  const withoutEmoji = withoutGender
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[\u200d\ufe0f]/g, "");
  const withoutCensor = withoutEmoji.replace(/\S*\*+\S*/g, " ").replace(/\*+/g, "");
  return withoutCensor
    .replace(/[()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type VoiceLike = { name: string; lang: string; voiceURI?: string; localService?: boolean };

const PREFERRED_NAMES = [
  "amélie",
  "amelie",
  "thomas",
  "audrey",
  "aurélie",
  "aurelie",
  "marie",
  "daniel",
  "google français",
  "google francais",
];

function foldLang(lang: string): string {
  return lang.toLowerCase().replace(/_/g, "-");
}

/** Prefer a metropolitan French voice, then any French voice. Amélie / Thomas rank highest. */
export function pickFrenchVoice<T extends VoiceLike>(voices: readonly T[], preferredURI?: string | null): T | null {
  if (preferredURI) {
    const chosen = voices.find((voice) => voice.voiceURI === preferredURI);
    if (chosen) return chosen;
  }
  const french = voices.filter((voice) => foldLang(voice.lang).startsWith("fr"));
  if (!french.length) return null;
  const france = french.filter((voice) => foldLang(voice.lang).startsWith("fr-fr"));
  const pool = france.length ? france : french;

  const scored = pool.map((voice) => {
    const name = voice.name.toLowerCase();
    let score = france.includes(voice) ? 10 : 0;
    PREFERRED_NAMES.forEach((preferred, index) => {
      if (name.includes(preferred)) score += 80 - index;
    });
    if (voice.localService) score += 3;
    return { voice, score };
  });
  scored.sort((a, b) => b.score - a.score || a.voice.name.localeCompare(b.voice.name));
  return scored[0]?.voice ?? null;
}

export const SPEECH_RATE = 0.95;
export const SLOW_RATE = 0.6;
