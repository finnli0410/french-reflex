import { useMemo, useState } from "react";
import type { AccentInfo } from "../lib/accents";
import { mouthTips, phonesOf } from "../lib/ipaTips";
import { requeueMiss, type Grade } from "../lib/scheduler";
import { situation, type SessionCard } from "../lib/session";
import { soundFor } from "../lib/sounds";
import { speakFrench, SPEECH_RATE, SLOW_RATE } from "../lib/speech";
import { FrenchText } from "./FrenchText";
import { SoundStage, type SoundChip } from "./SoundStage";

type Props = {
  cards: SessionCard[];
  voiceURI: string | null;
  onExit: () => void;
  onGrade: (id: string, grade: Grade) => void;
  onDone: (events: { id: string; grade: Grade }[]) => void;
};

function chipsFor(card: SessionCard): SoundChip[] {
  const fromTips = mouthTips(card.phrase.expression, card.phrase.ipa).filter((tip) => tip.poseId);
  const source = fromTips.length
    ? fromTips
    : phonesOf(card.phrase.ipa).slice(0, 4).map((token) => {
        const sound = soundFor(token);
        return sound
          ? { symbol: sound.symbol, text: sound.tip, poseId: sound.id }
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

export function Practice({ cards, voiceURI, onExit, onGrade, onDone }: Props) {
  const [queue, setQueue] = useState(cards);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [events, setEvents] = useState<{ id: string; grade: Grade }[]>([]);
  const [requeued, setRequeued] = useState<Set<string>>(new Set());
  const [explain, setExplain] = useState<AccentInfo | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const card = queue[index];
  const chips = useMemo(() => (card ? chipsFor(card) : []), [card]);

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
    speakFrench(card.phrase.expression, SPEECH_RATE, voiceURI);
  };

  return (
    <div className="screen practice">
      <header className="top slim">
        <button type="button" className="icon-button" onClick={onExit}>離開</button>
        <p>{step} / {queue.length}</p>
        <p className="tab-name">{card.phrase.tabLabel}</p>
      </header>

      {card.kind === "reflex" && !revealed ? (
        <button type="button" className="front" data-testid="card-front" onClick={reveal}>
          <p className="situation">{situation(card.phrase)}</p>
          <h2 className="meaning">{card.phrase.zh}</h2>
          <Countdown key={card.id + index} />
          <p className="hint">先說出來，再點開</p>
        </button>
      ) : null}

      {card.kind === "reflex" && revealed ? (
        <article className="revealed" data-testid="card-revealed">
          <h2 className="expression">
            <FrenchText text={card.phrase.expression} onExplain={setExplain} />
          </h2>
          {explain ? <p className="popover" role="status"><strong>{explain.title}</strong> {explain.text}</p> : null}
          <div className="audio-row">
            <button type="button" className="audio" onClick={() => speakFrench(card.phrase.expression, SPEECH_RATE, voiceURI)}>再聽</button>
            <button type="button" className="audio" onClick={() => speakFrench(card.phrase.expression, SLOW_RATE, voiceURI)}>慢速</button>
          </div>
          {card.phrase.cue ? <p className="cue">{card.phrase.cue}</p> : null}
          <p className="ipa" lang="fr">[{card.phrase.ipa}]</p>
          {card.phrase.trap ? <p className="trap">⚠ {card.phrase.trap}</p> : null}
          <details className="more">
            <summary>更多</summary>
            <p>{card.phrase.pronunciation}</p>
          </details>
          <SoundStage chips={chips} onSpeak={(example) => speakFrench(example, SPEECH_RATE, voiceURI)} />
          {card.phrase.en ? <p className="meta"><span>英文</span> {card.phrase.en}</p> : null}
          {card.phrase.notes ? <p className="meta"><span>筆記</span> {card.phrase.notes}</p> : null}
          {card.phrase.example ? (
            <div className="example">
              <p lang="fr">{card.phrase.example}</p>
              <button type="button" className="audio" onClick={() => speakFrench(card.phrase.example, SPEECH_RATE, voiceURI)}>例句</button>
            </div>
          ) : null}
        </article>
      ) : null}

      {card.kind === "mcq" && card.mcq ? (
        <section className="mcq" data-testid="mcq">
          <p className="situation">{card.mcq.direction === "fr-zh" ? "聽法文，選中文" : "看中文，選法文"}</p>
          <div className="mcq-prompt">
            <h2 lang={card.mcq.direction === "fr-zh" ? "fr" : "zh-Hant"}>{card.mcq.prompt}</h2>
            {card.mcq.direction === "fr-zh" ? (
              <button type="button" className="audio" onClick={() => speakFrench(card.phrase.expression, SPEECH_RATE, voiceURI)}>再聽</button>
            ) : null}
          </div>
          <div className="choices">
            {card.mcq.choices.map((choice) => {
              const correct = picked && choice.id === card.mcq?.answerId;
              const wrong = picked === choice.id && choice.id !== card.mcq?.answerId;
              return (
                <button
                  key={choice.id}
                  type="button"
                  className={correct ? "choice good" : wrong ? "choice bad" : "choice"}
                  lang={card.mcq?.direction === "zh-fr" ? "fr" : "zh-Hant"}
                  onClick={() => answerMcq(choice.id)}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {card.kind === "reflex" && revealed ? (
        <div className="grades">
          <button type="button" className="grade miss" data-testid="grade-miss" onClick={() => gradeReflex("miss")}>不會</button>
          <button type="button" className="grade hard" data-testid="grade-hard" onClick={() => gradeReflex("hard")}>有點想不起來</button>
          <button type="button" className="grade known" data-testid="grade-known" onClick={() => gradeReflex("known")}>秒答</button>
        </div>
      ) : null}
    </div>
  );
}

function Countdown() {
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  return (
    <div className="ring on" style={{ ["--circ" as string]: `${circ}px` }}>
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle className="track" cx="36" cy="36" r={radius} />
        <circle className="bar" cx="36" cy="36" r={radius} style={{ strokeDasharray: circ }} />
      </svg>
      <span>說</span>
    </div>
  );
}
