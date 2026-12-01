# French Reflex 法語反射

A small offline-first PWA for one learner. It turns saved everyday French phrases into spoken reflexes: the app leads, she answers out loud, then grades herself.

UI copy is Traditional Chinese. French stays French.

## Run

```bash
npm install
npm test
npm run dev
```

Production build (static files in `dist/`):

```bash
npm run build
npm run preview
```

## Add phrases later

The source file is `data/phrases-latest.json`: tab name → rows. The first row of each tab is

`# | Expression (français) | 發音 | 中文意思 | English | Notes | Source | Exemple`

```bash
python3 scripts/import.py
```

That rewrites `public/data/phrases.json`. Each card id is a slug of the **tab name plus the French expression** (for example `reactions-potins--oh-la-la`). Progress in `localStorage` is stored under that id.

- Re-importing keeps ids when the tab and French expression stay the same, so existing progress still matches. New expressions show up as new cards.
- Editing pronunciation, Chinese, English, notes, or the example does not change the id.
- Changing the French wording, or moving a phrase to another tab, creates a new id.

Short lines (`cue`, one `trap`) are generated at import time. The full 發音 text stays behind 更多. To keep a hand edit across re-imports, put it in `data/cue-overrides.json`:

```json
{ "reactions-potins--oh-la-la": { "cue": "ㄛ ㄌㄚ ㄌㄚ", "trap": "Oh 是ㄛ，不是 ow" } }
```

## Lookup dictionary

查發音 loads [ipa-dict](https://github.com/open-dict-data/ipa-dict) French (`fr_FR`) one letter at a time from `public/data/lexicon/`. Copyright (c) 2016 dohliam, MIT License. See `public/data/lexicon/LICENSE.txt`.

Words missing from that list are converted with the built-in French rules and marked 推測. Rebuild the shards with:

```bash
python3 scripts/build_lexicon.py path/to/fr_FR.txt
```

## Deploy

`render.yaml` is a Render static site. Build command `npm ci && npm run build`, publish directory `dist`, with an SPA rewrite to `index.html`. Phrase data and the lexicon are network-first in the service worker, so a new `phrases.json` is not stuck behind an old cache.
