"""Ids are a slug of tab + French expression, so re-imports keep progress."""

import sys
import unittest
from importlib.machinery import SourceFileLoader
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
mod = SourceFileLoader("phrase_import", str(ROOT / "scripts" / "import.py")).load_module()

# Frozen ids from the first 401-phrase deck. Later files must keep these.
LEGACY = {
    ("Réactions & potins", "Oh là là"): "reactions-potins--oh-la-la",
    ("Réactions & potins", "Mais arrête !"): "reactions-potins--mais-arrete",
    ("Gros mots & insultes ⚠️", "Putain !"): "gros-mots-insultes--putain",
    ("Boulangerie & quotidien", "Une baguette, s'il vous plaît"): "boulangerie-quotidien--une-baguette-s-il-vous-plait",
    ("Grammaire & oral", "C'est"): "grammaire-oral--c-est",
}


class StableIdTests(unittest.TestCase):
    def test_slug_does_not_depend_on_row_order_or_gloss(self):
        for (tab, expression), phrase_id in LEGACY.items():
            self.assertEqual(mod.stable_id(tab, expression), phrase_id)

    def test_latest_file_keeps_legacy_ids_and_adds_cards(self):
        data = mod.convert(mod.load_seed(ROOT / "data" / "phrases-latest.json"))
        self.assertEqual(len(data["phrases"]), 536)
        by_key = {(phrase["tab"], phrase["expression"]): phrase["id"] for phrase in data["phrases"]}
        self.assertEqual(len(by_key), 536)
        for key, phrase_id in LEGACY.items():
            self.assertEqual(by_key[key], phrase_id)
        self.assertEqual(
            by_key[("Réactions & potins", "Comment ça se fait ?")],
            "reactions-potins--comment-ca-se-fait",
        )
        self.assertTrue(all(phrase["cue"] for phrase in data["phrases"]))
        self.assertTrue(all(phrase["ipa"] for phrase in data["phrases"]))


if __name__ == "__main__":
    unittest.main()
