# french-reflex

Daily French phrase reflex practice (PWA).

## Phrase data

The source file is `data/phrases-latest.json`: an object of tab name → rows. The first row of each tab is the header `# | Expression (français) | 發音 | 中文意思 | English | Notes | Source | Exemple`.

Regenerate the deck with:

```bash
python3 scripts/import.py
```

That rewrites `public/data/phrases.json`. Each card id is a slug of the **tab name plus the French expression** (for example `reactions-potins--oh-la-la`). Progress is stored under that id.

- Re-running the import, or replacing `phrases-latest.json` with a newer export of the same shape, **keeps ids** for phrases whose tab and French expression did not change. Saved progress still matches.
- A new expression appears as a new card.
- Editing pronunciation, Chinese, English, notes, or the example does not change the id.
- Changing the French wording, or moving a phrase to another tab, creates a new id. The old progress stays on the old id and is no longer shown.

Short pronunciation lines (`cue`, `trap`) are generated at import time. To keep a hand edit across re-imports, add it to `data/cue-overrides.json` keyed by phrase id.
