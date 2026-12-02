import type { Phrase } from "../types";

export type Mcq = {
  direction: "fr-zh" | "zh-fr";
  prompt: string;
  choices: { id: string; label: string }[];
  answerId: string;
};

export type SessionCard = {
  id: string;
  phrase: Phrase;
  kind: "reflex" | "mcq";
  mcq?: Mcq;
};

function mix(seed: number): () => number {
  let value = seed || 1;
  return () => {
    value = Math.imul(value ^ (value >>> 15), 2246822507);
    value = Math.imul(value ^ (value >>> 13), 3266489909);
    return ((value ^= value >>> 16) >>> 0) / 4294967296;
  };
}

export function clipText(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 42 ? `${clean.slice(0, 40)}…` : clean;
}

function makeMcq(phrase: Phrase, pool: readonly Phrase[], index: number): Mcq {
  const direction: Mcq["direction"] = Math.floor(index / 3) % 2 === 0 ? "fr-zh" : "zh-fr";
  const labelOf = (item: Phrase) => (direction === "fr-zh" ? item.zh : item.expression);
  const answer = labelOf(phrase);
  const random = mix([...phrase.id].reduce((sum, char) => sum + char.charCodeAt(0), index + 1));
  const ranked = pool
    .filter((item) => item.id !== phrase.id && labelOf(item) && labelOf(item) !== answer)
    .slice()
    .sort((a, b) => {
      const tabBoost = Number(b.tab === phrase.tab) - Number(a.tab === phrase.tab);
      if (tabBoost) return tabBoost;
      return random() - 0.5;
    });
  const choices = [{ id: phrase.id, label: clipText(answer) }];
  const seen = new Set([answer]);
  for (const item of ranked) {
    const label = labelOf(item);
    if (seen.has(label)) continue;
    seen.add(label);
    choices.push({ id: item.id, label: clipText(label) });
    if (choices.length === 3) break;
  }
  choices.sort(() => random() - 0.5);
  return { direction, prompt: direction === "fr-zh" ? phrase.expression : phrase.zh, choices, answerId: phrase.id };
}

/** Reflex cards, with a multiple-choice card in every third slot. */
export function buildSession(round: readonly Phrase[], pool: readonly Phrase[]): SessionCard[] {
  return round.map((phrase, index) => {
    const kind = index % 3 === 2 ? "mcq" : "reflex";
    return {
      id: phrase.id,
      phrase,
      kind,
      mcq: kind === "mcq" ? makeMcq(phrase, pool, index) : undefined,
    };
  });
}

export function situation(phrase: Phrase): string {
  const meaning = phrase.zh.split(/[。！？]/)[0]?.trim() || phrase.zh;
  return `情境：你想說『${meaning}』，法文怎麼說？`;
}
