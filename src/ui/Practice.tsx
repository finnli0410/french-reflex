import { useMemo, useState } from "react";
import type { Phrase } from "../types";
import type { AccentInfo } from "../lib/accents";
import { tabLabel } from "../lib/copy";
import { englishCue, mouthTips, phonesOf } from "../lib/ipaTips";
import { requeueMiss, type Grade } from "../lib/scheduler";
import { clipText, situation, type SessionCard } from "../lib/session";
import { soundFor } from "../lib/sounds";
import { TIP_EN } from "../lib/tipEn";
import { speakFrench, SPEECH_RATE } from "../lib/speech";
import { LanguageToggle, useCopy, useLocale } from "./Locale";
import { WordPlayer } from "./WordPlayer";
import type { SoundChip } from "./SoundStage";

type Props = {
  cards: SessionCard[];
  phrases: Phrase[];
  voiceURI: string | null;
  onExit: () => void;
  onGrade: (id: string, grade: Grade) => void;
  onDone: (events: { id: string; grade: Grade }[]) => void;
};

function chipsFor(card: SessionCard, locale: "zh" | "en"): SoundChip[] {
  const fromTips = mouthTips(card.phrase.expression, card.phrase.ipa, locale).filter((tip) => tip.poseId);
  const source = fromTips.length
    ? fromTips
    : phonesOf(card.phrase.ipa).slice(0, 4).map((token) => {
        const sound = soundFor(token);
        return sound
          ? { symbol: sound.symbol, text: locale === "en" ? TIP_EN[sound.id] ?? sound.tip : sound.tip, poseId: sound.id }
          : null;
      }).filter((tip): tip is { symbol: string; text: string; poseId: string } => !!tip);
  return source.map((tip, index) => ({
    key: `${card.id}-${tip.poseId}-${index}`,
    symbol: tip.symbol,
    poseId: tip.poseId ?? "rest",
    tip: tip.text,
    example: soundFor(tip.poseId ?? "")?.example || card.phrase.expression,
  }));
}

export function Practice({ cards, phrases, voiceURI, onExit, onGrade, onDone }: Props) {
  const [queue, setQueue] = useState(cards);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [events, setEvents] = useState<{ id: string; grade: Grade }[]>([]);
  const [requeued, setRequeued] = useState<Set<string>>(new Set());
  const [explain, setExplain] = useState<AccentInfo | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const { locale } = useLocale();
  const t = useCopy();
  const card = queue[index];
  const chips = useMemo(() => (card ? chipsFor(card, locale) : []), [card, locale]);
  const byId = useMemo(() => new Map(phrases.map((phrase) => [phrase.id, phrase])), [phrases]);

  if (!card) return null;
  const step = Math.min(index + 1, queue.length);

  const go = (grade: Grade, nextQueue: SessionCard[], nextIndex: number) => {
    const nextEvents = [...events, { id: card.id, grade }];
    setEvents(nextEvents);
    onGrade(card.id, grade);
    if (nextIndex >= nextQueue.length) {
      onDone(nextEvents);
      return;
    }
    setLocked(false);
    setRevealed(false);
    setExplain(null);
    setPicked(null);
    setQueue(nextQueue);
    setIndex(nextIndex);
    const upcoming = nextQueue[nextIndex];
    if (upcoming?.kind === "mcq" && upcoming.mcq?.direction === "fr-zh") {
      speakFrench(upcoming.phrase.expression, SPEECH_RATE, voiceURI);
    }
  };

  const gradeReflex = (grade: Grade) => {
    if (locked) return;
    setLocked(true);
    if (grade === "miss") {
      const inserted = requeueMiss(queue.slice(index + 1), { ...card, kind: "reflex", mcq: undefined }, requeued);
      if (inserted.requeued) setRequeued(new Set(requeued).add(card.id));
      const nextQueue = [...queue.slice(0, index + 1), ...inserted.upcoming];
      go(grade, nextQueue, index + 1);
      return;
    }
    go(grade, queue, index + 1);
  };

  const answerMcq = (choiceId: string) => {
    if (picked || !card.mcq) return;
    setPicked(choiceId);
    const grade: Grade = choiceId === card.mcq.answerId ? "known" : "miss";
    window.setTimeout(() => gradeReflex(grade), 700);
  };

  const reveal = () => {
    setRevealed(true);
  };

  return (
    <div className="screen practice">
      <header className="top slim">
        <button type="button" className="icon-button" onClick={onExit}>{t.leave}</button>
        <p>{step} / {queue.length}</p>
        <p className="tab-name">{tabLabel(card.phrase.tabId, card.phrase.tabLabel, locale)}</p>
        <LanguageToggle />
      </header>

      {card.kind === "reflex" && !revealed ? (
        <button type="button" className="front" data-testid="card-front" onClick={reveal}>
          <p className="situation">{locale === "en" ? t.situation(card.phrase.en) : situation(card.phrase)}</p>
          <h2 className="meaning" lang={locale === "en" ? "en" : "zh-Hant"}>{locale === "en" ? card.phrase.en : card.phrase.zh}</h2>
          <Countdown key={card.id + index} label={t.say} />
          <p className="hint">{t.sayFirst}</p>
        </button>
      ) : null}

      {card.kind === "reflex" && revealed ? (
        <article className="revealed" data-testid="card-revealed">
          {explain ? <p className="popover" role="status"><strong>{explain.title}</strong> {explain.text}</p> : null}
          <WordPlayer
            text={card.phrase.expression}
            ipa={card.phrase.ipa}
            voiceURI={voiceURI}
            chips={chips}
            autoPlay
            onExplain={setExplain}
            notice={
              locale === "en" ? (
                <>
                  <p className="cue">{englishCue(card.phrase.ipa)}</p>
                  <p className="ipa">[{card.phrase.ipa}]</p>
                  {card.phrase.trapEn ? <p className="trap">⚠ {card.phrase.trapEn}</p> : null}
                </>
              ) : (
                <>
                  {card.phrase.cue ? <p className="cue">{card.phrase.cue}</p> : null}
                  <p className="ipa" lang="fr">[{card.phrase.ipa}]</p>
                  {card.phrase.trap ? <p className="trap">⚠ {card.phrase.trap}</p> : null}
                  <details className="more">
                    <summary>更多</summary>
                    <p>{card.phrase.pronunciation}</p>
                  </details>
                </>
              )
            }
          />
          {locale === "en" ? (
            <p className="meta"><span>{t.meaning}</span> {card.phrase.en}</p>
          ) : (
            <>
              {card.phrase.en ? <p className="meta"><span>英文</span> {card.phrase.en}</p> : null}
              {card.phrase.notes ? <p className="meta"><span>筆記</span> {card.phrase.notes}</p> : null}
            </>
          )}
          {card.phrase.example ? (
            <div className="example">
              <p lang="fr">{card.phrase.example}</p>
              {locale === "en" && card.phrase.exampleEn ? <p>{card.phrase.exampleEn}</p> : null}
              <button type="button" className="audio" onClick={() => speakFrench(card.phrase.example, SPEECH_RATE, voiceURI)}>{t.example}</button>
            </div>
          ) : null}
        </article>
      ) : null}

      {card.kind === "mcq" && card.mcq ? (
        <section className="mcq" data-testid="mcq">
          <p className="situation">{card.mcq.direction === "fr-zh" ? t.mcqHear : t.mcqRead}</p>
          <div className="mcq-prompt">
            <h2 lang={card.mcq.direction === "fr-zh" ? "fr" : locale === "en" ? "en" : "zh-Hant"}>
              {card.mcq.direction === "fr-zh" ? card.mcq.prompt : locale === "en" ? card.phrase.en : card.mcq.prompt}
            </h2>
            {card.mcq.direction === "fr-zh" ? (
              <button type="button" className="audio" onClick={() => speakFrench(card.phrase.expression, SPEECH_RATE, voiceURI)}>{t.hearAgain}</button>
            ) : null}
          </div>
          <div className="choices">
            {card.mcq.choices.map((choice) => {
              const correct = picked && choice.id === card.mcq?.answerId;
              const wrong = picked === choice.id && choice.id !== card.mcq?.answerId;
              const meaning = card.mcq?.direction === "fr-zh" && locale === "en" ? clipText(byId.get(choice.id)?.en || choice.label) : choice.label;
              return (
                <button
                  key={choice.id}
                  type="button"
                  className={correct ? "choice good" : wrong ? "choice bad" : "choice"}
                  lang={card.mcq?.direction === "zh-fr" ? "fr" : locale === "en" ? "en" : "zh-Hant"}
                  onClick={() => answerMcq(choice.id)}
                >
                  {meaning}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {card.kind === "reflex" && revealed ? (
        <div className="grades">
          <button type="button" className="grade miss" data-testid="grade-miss" onClick={() => gradeReflex("miss")}>{t.gradeMiss}</button>
          <button type="button" className="grade hard" data-testid="grade-hard" onClick={() => gradeReflex("hard")}>{t.gradeHard}</button>
          <button type="button" className="grade known" data-testid="grade-known" onClick={() => gradeReflex("known")}>{t.gradeKnown}</button>
        </div>
      ) : null}
    </div>
  );
}

function Countdown({ label }: { label: string }) {
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  return (
    <div className="ring on" style={{ ["--circ" as string]: `${circ}px` }}>
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle className="track" cx="36" cy="36" r={radius} />
        <circle className="bar" cx="36" cy="36" r={radius} style={{ strokeDasharray: circ }} />
      </svg>
      <span>{label}</span>
    </div>
  );
}
