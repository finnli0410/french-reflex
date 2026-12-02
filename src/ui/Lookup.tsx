import { useState } from "react";
import type { Phrase } from "../types";
import type { AccentInfo } from "../lib/accents";
import { englishCue, phonesOf } from "../lib/ipaTips";
import { findNasalSpellings } from "../lib/nasal";
import { TIP_EN } from "../lib/tipEn";
import { lookupQuery, type LookupResult } from "../lib/lookup";
import { soundFor } from "../lib/sounds";
import { LanguageToggle, useCopy, useLocale } from "./Locale";
import type { SoundChip } from "./SoundStage";
import { WordPlayer } from "./WordPlayer";

type Props = {
  phrases: Phrase[];
  history: string[];
  voiceURI: string | null;
  onBack: () => void;
  onRemember: (query: string) => void;
  onPractice: (phrase: Phrase) => void;
};

function chipsFrom(ipa: string, locale: "zh" | "en", fallback: string): SoundChip[] {
  return phonesOf(ipa).map((token, index) => {
    const sound = soundFor(token);
    const tip = sound ? (locale === "en" ? TIP_EN[sound.id] ?? sound.tip : sound.tip) : fallback;
    return {
      key: `${token}-${index}`,
      symbol: sound?.symbol ?? token,
      poseId: sound?.id ?? "rest",
      tip,
      example: sound?.example ?? "",
    };
  });
}

export function Lookup({ phrases, history, voiceURI, onBack, onRemember, onPractice }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState("");
  const [explain, setExplain] = useState<AccentInfo | null>(null);
  const { locale } = useLocale();
  const t = useCopy();
  const sourceLabel = {
    deck: t.sourceDeck,
    lexicon: t.sourceLexicon,
    rules: t.sourceRules,
    mixed: t.sourceMixed,
  } as const;

  const run = async (query: string) => {
    const clean = query.trim();
    if (!clean) return;
    setBusy(true);
    setError("");
    setText(clean);
    try {
      const next = await lookupQuery(clean, phrases);
      setResult(next);
      onRemember(clean);
    } catch {
      setError("fail");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen lookup">
      <header className="top slim">
        <button type="button" className="icon-button" onClick={onBack}>{t.back}</button>
        <h1>{t.lookupTitle}</h1>
        <LanguageToggle />
      </header>
      <form
        className="search"
        onSubmit={(event) => {
          event.preventDefault();
          void run(text);
        }}
      >
        <input
          data-testid="lookup-input"
          value={text}
          lang="fr"
          placeholder={t.lookupPlaceholder}
          onChange={(event) => setText(event.target.value)}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <button type="submit" className="primary" data-testid="lookup-go">{t.lookupGo}</button>
      </form>
      {history.length ? (
        <div className="filters">
          {history.map((item) => (
            <button key={item} type="button" className="filter" onClick={() => void run(item)}>{item}</button>
          ))}
        </div>
      ) : null}
      {busy ? <p className="hint">{t.lookupBusy}</p> : null}
      {error ? <p className="trap">{t.lookupError}</p> : null}
      {result ? (
        <article className="lookup-result" data-testid="lookup-result">
          <p className="badge">{sourceLabel[result.source]}</p>
          {explain ? <p className="popover" role="status"><strong>{explain.title}</strong> {explain.text}</p> : null}
          <WordPlayer
            text={result.query}
            ipa={result.ipa}
            voiceURI={voiceURI}
            chips={chipsFrom(result.ipa, locale, t.relaxChip)}
            autoPlay
            onExplain={setExplain}
            notice={
              <>
                <p className="cue">{locale === "en" ? englishCue(result.ipa) : result.cue}</p>
                {result.deck ? (
                  <button type="button" className="secondary" onClick={() => onPractice(result.deck as Phrase)}>
                    {t.practiceThis}
                  </button>
                ) : null}
              </>
            }
          />
          {findNasalSpellings(result.query, locale).length ? (
            <div className="guide">
              {findNasalSpellings(result.query, locale).map((hit, index) => (
                <p key={`${hit.letters}-${index}`}>{hit.text}</p>
              ))}
            </div>
          ) : null}
        </article>
      ) : (
        <p className="lede">{t.lookupEmpty}</p>
      )}
    </div>
  );
}
