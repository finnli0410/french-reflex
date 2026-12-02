#!/usr/bin/env python3
"""Regenerate public/data/phrases.json from the phrase workbook export.

The source is a JSON object: tab name -> rows. The first row of each tab is the
header `# | Expression (français) | 發音 | 中文意思 | English | Notes | Source | Exemple`.

Phrase ids are a stable slug of the tab name plus the French expression. Editing
pronunciation, Chinese, English, notes, or the example keeps the same id, so
existing localStorage progress still matches. Changing the expression text (or
moving the phrase to another tab) produces a new id and the phrase shows up as
a new card.

Each phrase also gets a short `cue` (注音) and at most one `trap` line, generated
from the IPA and the ⚠️ note. To keep a hand edit across re-imports, put it in
data/cue-overrides.json keyed by phrase id: {"id": {"cue": "...", "trap": "..."}}.

Usage:
  python3 scripts/import.py
  python3 scripts/import.py path/to/phrases-latest.json
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cue import concise_pair, ipa_to_cue  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INPUT = ROOT / "data" / "phrases-latest.json"
OUTPUT = ROOT / "public" / "data" / "phrases.json"
OVERRIDES = ROOT / "data" / "cue-overrides.json"
EXAMPLE_EN = ROOT / "data" / "example-en.json"
TRAP_EN = ROOT / "data" / "trap-en.json"
EXTRA = ROOT / "data" / "extra-phrases.json"

HEADER = ["#", "Expression (français)", "發音", "中文意思", "English", "Notes", "Source", "Exemple"]

TAB_LABELS = {
    "Réactions & potins": "反應與八卦",
    "Flirt & sentiments": "曖昧與心情",
    "Désaccord & répliques": "反駁與回嘴",
    "Argot & familier": "俚語口語",
    "Exagérations & sensations": "誇張與感覺",
    "Gros mots & insultes ⚠️": "髒話",
    "Soirée & sorties": "派對與出門",
    "Quotidien & politesse": "日常與禮貌",
    "Boulangerie & quotidien": "麵包店與日常",
    "Vocabulaire thématique": "主題詞彙",
    "Grammaire & oral": "文法與口說",
}


def slugify(value: str) -> str:
    text = unicodedata.normalize("NFKD", value)
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.replace("œ", "oe").replace("Œ", "oe").replace("æ", "ae").replace("Æ", "ae")
    text = text.lower()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    text = re.sub(r"-+", "-", text).strip("-")
    return text or "phrase"


def stable_id(tab: str, expression: str) -> str:
    base = f"{slugify(tab)}--{slugify(expression)}"
    if len(base) <= 80:
        return base
    digest = hashlib.sha1(f"{tab}\n{expression}".encode("utf-8")).hexdigest()[:8]
    return f"{base[:70].rstrip('-')}-{digest}"


def extract_ipa(pronunciation: str) -> str:
    groups = re.findall(r"\[([^\[\]]+)\]", pronunciation or "")
    for group in reversed(groups):
        if not re.search(r"[\u4e00-\u9fff]", group):
            return re.sub(r"\s+", " ", group).strip()
    return ""


def is_swear_tab(name: str) -> bool:
    folded = name.lower()
    return "gros mots" in folded or "insult" in folded or "髒話" in name


def cell(row: list, index: int) -> str:
    if index >= len(row) or row[index] is None:
        return ""
    return str(row[index]).strip()


def load_seed(path: Path) -> dict:
    with path.open(encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data, dict):
        raise SystemExit(f"{path} must be an object of tab name -> rows")
    return data


def convert(data: dict) -> dict:
    tabs = []
    phrases = []
    seen: dict[str, str] = {}

    for tab_name, rows in data.items():
        if not isinstance(rows, list) or not rows:
            raise SystemExit(f"Tab {tab_name!r} has no rows")
        header = [cell(rows[0], i) for i in range(len(HEADER))]
        if header != HEADER:
            raise SystemExit(f"Tab {tab_name!r} header is {header!r}, expected {HEADER!r}")

        tab_id = slugify(tab_name)
        label = TAB_LABELS.get(tab_name, tab_name)
        swear = is_swear_tab(tab_name)
        tabs.append({"id": tab_id, "name": tab_name, "label": label, "swear": swear})

        for index, row in enumerate(rows[1:], start=1):
            expression = cell(row, 1)
            zh = cell(row, 3)
            if not expression or not zh:
                print(f"skip {tab_name} row {index}: missing expression or Chinese", file=sys.stderr)
                continue
            phrase_id = stable_id(tab_name, expression)
            if phrase_id in seen:
                digest = hashlib.sha1(f"{tab_name}\n{expression}\n{index}".encode("utf-8")).hexdigest()[:6]
                phrase_id = f"{phrase_id}-{digest}"
                print(
                    f"warning: duplicate slug in {tab_name!r} for {expression!r}; using {phrase_id}",
                    file=sys.stderr,
                )
            seen[phrase_id] = expression
            pronunciation = cell(row, 2)
            ipa = extract_ipa(pronunciation)
            cue, trap = concise_pair(pronunciation, ipa)
            phrases.append(
                {
                    "id": phrase_id,
                    "tab": tab_name,
                    "tabId": tab_id,
                    "tabLabel": label,
                    "swear": swear,
                    "expression": expression,
                    "pronunciation": pronunciation,
                    "cue": cue,
                    "trap": trap,
                    "ipa": ipa,
                    "zh": zh,
                    "en": cell(row, 4),
                    "notes": cell(row, 5),
                    "source": cell(row, 6),
                    "example": cell(row, 7),
                }
            )

    missing_ipa = [p["expression"] for p in phrases if not p["ipa"]]
    if missing_ipa:
        print(f"warning: {len(missing_ipa)} phrases have no IPA", file=sys.stderr)

    apply_overrides(phrases)
    attach_english(phrases)
    built = {"version": 1, "tabs": tabs, "phrases": phrases}
    merge_extra(built)
    return built


def apply_overrides(phrases: list[dict]) -> None:
    """Hand edits in data/cue-overrides.json survive a re-import."""
    if not OVERRIDES.exists():
        return
    overrides = json.loads(OVERRIDES.read_text(encoding="utf-8"))
    if not isinstance(overrides, dict):
        raise SystemExit("data/cue-overrides.json must be an object keyed by phrase id")
    for phrase in phrases:
        patch = overrides.get(phrase["id"])
        if not isinstance(patch, dict):
            continue
        if isinstance(patch.get("cue"), str):
            phrase["cue"] = patch["cue"]
        if isinstance(patch.get("trap"), str):
            phrase["trap"] = patch["trap"]


def attach_english(phrases: list[dict]) -> None:
    """Static English glosses for the example sentence and the one trap line."""
    examples = json.loads(EXAMPLE_EN.read_text(encoding="utf-8")) if EXAMPLE_EN.exists() else {}
    traps = json.loads(TRAP_EN.read_text(encoding="utf-8")) if TRAP_EN.exists() else {}
    for phrase in phrases:
        phrase["exampleEn"] = examples.get(phrase["id"], "")
        phrase["trapEn"] = traps.get(phrase["trap"], "")


def merge_extra(data: dict) -> None:
    """Workplace and renting packs live beside the sheet and survive a re-import."""
    if not EXTRA.exists():
        return
    extra = json.loads(EXTRA.read_text(encoding="utf-8"))
    known_tabs = {tab["id"] for tab in data["tabs"]}
    for tab in extra.get("tabs", []):
        if tab["id"] not in known_tabs:
            data["tabs"].append(tab)
            known_tabs.add(tab["id"])
    known_ids = {phrase["id"] for phrase in data["phrases"]}
    for phrase in extra.get("phrases", []):
        if phrase["id"] in known_ids:
            continue
        row = dict(phrase)
        if row.get("ipa"):
            row["cue"] = ipa_to_cue(row["ipa"])
        data["phrases"].append(row)
        known_ids.add(row["id"])


def main() -> None:
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_INPUT
    if not source.is_absolute():
        source = (Path.cwd() / source).resolve()
    data = convert(load_seed(source))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    swear = sum(1 for p in data["phrases"] if p["swear"])
    print(f"wrote {len(data['phrases'])} phrases ({swear} in the swear tab) across {len(data['tabs'])} tabs")
    print(f"→ {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
