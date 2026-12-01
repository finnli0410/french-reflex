import type { Phrase } from "../types";
import { g2pWord, latentFrom, liaise, splitWords, type WordPron } from "./g2p";
import { lookupLexicon } from "./lexicon";
import { findNasalSpellings, type NasalHit } from "./nasal";
import { ipaToCue } from "./zhuyin";

export type LookupSource = "deck" | "lexicon" | "rules" | "mixed";

export type LookupResult = {
  query: string;
  ipa: string;
  cue: string;
  source: LookupSource;
  guessed: boolean;
  nasal: NasalHit[];
  deck: Phrase | null;
};

const PRONOUNCED: Record<string, string> = {
  huit: "ɥit",
  sept: "sɛt",
};

export function normalizeText(value: string): string {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\((?:e|es|s)\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function findDeckPhrase(query: string, phrases: readonly Phrase[]): Phrase | null {
  const key = normalizeText(query);
  return phrases.find((phrase) => normalizeText(phrase.expression) === key) ?? null;
}

export async function lookupQuery(raw: string, phrases: readonly Phrase[]): Promise<LookupResult> {
  const query = raw.trim();
  const deck = findDeckPhrase(query, phrases);
  const nasal = findNasalSpellings(query);
  if (deck) {
    return {
      query,
      ipa: deck.ipa,
      cue: deck.cue || ipaToCue(deck.ipa),
      source: "deck",
      guessed: false,
      nasal,
      deck,
    };
  }

  const tokens = splitWords(query);
  let lexiconHits = 0;
  let guesses = 0;
  const words: WordPron[] = [];
  for (const token of tokens) {
    const key = token.normalize("NFC").toLowerCase().replace(/[’']/g, "'");
    try {
      const hit = await lookupLexicon(key);
      if (hit) {
        lexiconHits += 1;
        const ipa = PRONOUNCED[key] ?? hit.ipa;
        words.push({
          spelling: key,
          ipa,
          latent: latentFrom(key, ipa),
          aspire: hit.aspire || key === "huit",
          guessed: false,
        });
        continue;
      }
    } catch {
      /* The shard failed to load; the rule converter still answers. */
    }
    guesses += 1;
    words.push(g2pWord(token));
  }

  const ipa = liaise(words);
  const source: LookupSource = guesses && lexiconHits ? "mixed" : guesses ? "rules" : "lexicon";
  return {
    query,
    ipa,
    cue: ipaToCue(ipa),
    source,
    guessed: guesses > 0,
    nasal,
    deck: null,
  };
}
