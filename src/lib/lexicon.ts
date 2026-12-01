/** Lazy per-letter shards of the French pronunciation lexicon. */

const cache = new Map<string, Map<string, string>>();

export function shardLetter(word: string): string {
  const folded = word
    .trim()
    .charAt(0)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
  return /^[a-z]$/.test(folded) ? folded : "_";
}

export async function lookupLexicon(key: string): Promise<{ ipa: string; aspire: boolean } | null> {
  const letter = shardLetter(key);
  let shard = cache.get(letter);
  if (!shard) {
    const response = await fetch(`/data/lexicon/${letter}.tsv`);
    if (!response.ok) throw new Error(`lexicon ${letter}`);
    const text = await response.text();
    shard = new Map();
    for (const line of text.split("\n")) {
      const tab = line.indexOf("\t");
      if (tab <= 0) continue;
      shard.set(line.slice(0, tab), line.slice(tab + 1));
    }
    cache.set(letter, shard);
  }
  const raw = shard.get(key);
  if (!raw) return null;
  const aspire = raw.startsWith("*");
  return { ipa: aspire ? raw.slice(1) : raw, aspire };
}
