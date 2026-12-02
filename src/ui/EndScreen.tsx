import type { Phrase } from "../types";
import { speakFrench, SPEECH_RATE } from "../lib/speech";
import { LanguageToggle, useCopy, useLocale } from "./Locale";

type Props = {
  streak: number;
  known: number;
  hard: number;
  miss: number;
  misses: Phrase[];
  voiceURI: string | null;
  onAgain: () => void;
  onHome: () => void;
};

export function EndScreen({ streak, known, hard, miss, misses, voiceURI, onAgain, onHome }: Props) {
  const t = useCopy();
  const { locale } = useLocale();
  return (
    <div className="screen end" data-testid="end-screen">
      <div className="confetti" aria-hidden="true">
        <i /><i /><i /><i /><i />
      </div>
      <div className="top-actions"><LanguageToggle /></div>
      <p className="eyebrow">{t.endEyebrow}</p>
      <h1>{t.endTitle}</h1>
      <p className="streak">{t.streakEnd(streak)}</p>
      <p className="round-count">{t.endCounts(known, hard, miss)}</p>
      {misses.length ? (
        <section className="miss-list">
          <h2>{t.missesTitle}</h2>
          {misses.map((phrase) => (
            <article key={phrase.id}>
              <div>
                <strong lang="fr">{phrase.expression}</strong>
                <p lang={locale === "en" ? "en" : "zh-Hant"}>{locale === "en" ? phrase.en : phrase.zh}</p>
              </div>
              <button type="button" className="audio" onClick={() => speakFrench(phrase.expression, SPEECH_RATE, voiceURI)}>{t.listen}</button>
            </article>
          ))}
        </section>
      ) : (
        <p className="lede">{t.noMisses}</p>
      )}
      <div className="stack">
        <button type="button" className="primary" onClick={onAgain}>{t.again}</button>
        <button type="button" className="secondary" onClick={onHome}>{t.home}</button>
      </div>
    </div>
  );
}
