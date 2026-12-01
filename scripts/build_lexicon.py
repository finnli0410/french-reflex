#!/usr/bin/env python3
"""Build lazy-loaded French pronunciation shards from ipa-dict (MIT).

Source: https://github.com/open-dict-data/ipa-dict  fr_FR.txt
The upstream file is tab-separated `word<TAB>/ipa/`. Shards are written to
public/data/lexicon/<letter>.tsv so the app can fetch one letter at a time.

Usage:
  python3 scripts/build_lexicon.py data/fr_FR.txt
"""

from __future__ import annotations

import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "lexicon"
LICENSE = """French pronunciation lexicon
Source: ipa-dict fr_FR (https://github.com/open-dict-data/ipa-dict)
Copyright (c) 2016 dohliam
Licensed under the MIT License.
The MIT license text is in the ipa-dict repository. This copy is redistributed
with French Reflex so lookups work offline.
"""


def shard_letter(word: str) -> str:
    first = word[:1]
    folded = unicodedata.normalize("NFD", first)
    folded = "".join(ch for ch in folded if unicodedata.category(ch) != "Mn").lower()
    if len(folded) == 1 and "a" <= folded <= "z":
        return folded
    return "_"


def clean_ipa(raw: str) -> tuple[str, bool]:
    """Keep a citation form. If several are listed, prefer one that does not
    end in a liaison consonant (est → ɛ, not ɛst; chat → ʃa, not tʃat)."""
    alts: list[tuple[str, bool]] = []
    for part in raw.split(","):
        ipa = part.strip().strip("/")
        aspire = "ʼ" in ipa
        ipa = ipa.replace("ʼ", "").replace("ˈ", "").replace("ˌ", "")
        ipa = " ".join(ipa.split())
        if ipa:
            alts.append((ipa, aspire))
    if not alts:
        return "", False

    def ends_with_vowel(ipa: str) -> bool:
        last = ipa[-1:]
        return last in "aeiouyɛɔəœøɑ̃" or last == "\u0303"

    vocalic = [item for item in alts if ends_with_vowel(item[0])]
    return vocalic[0] if vocalic else alts[0]


def main() -> None:
    source = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/fr_FR.txt")
    buckets: dict[str, dict[str, str]] = {}
    seen = 0
    with source.open(encoding="utf-8") as handle:
        for line in handle:
            if "\t" not in line:
                continue
            word, ipa = line.split("\t", 1)
            key = unicodedata.normalize("NFC", word.strip().lower().replace("’", "'"))
            if not key or not ipa.strip():
                continue
            cleaned, aspire = clean_ipa(ipa)
            if not cleaned:
                continue
            stored = f"*{cleaned}" if aspire else cleaned
            bucket = buckets.setdefault(shard_letter(key), {})
            if key not in bucket:
                bucket[key] = stored
                seen += 1
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.tsv"):
        old.unlink()
    for letter, entries in sorted(buckets.items()):
        lines = [f"{word}\t{ipa}" for word, ipa in sorted(entries.items())]
        (OUT / f"{letter}.tsv").write_text("\n".join(lines) + "\n", encoding="utf-8")
    (OUT / "LICENSE.txt").write_text(LICENSE, encoding="utf-8")
    total_bytes = sum(path.stat().st_size for path in OUT.glob("*.tsv"))
    print(f"wrote {seen} entries in {len(buckets)} shards, {total_bytes} bytes → {OUT}")


if __name__ == "__main__":
    main()
