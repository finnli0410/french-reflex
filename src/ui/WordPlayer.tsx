import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AccentInfo } from "../lib/accents";
import { alignPhones } from "../lib/align";
import { phonesOf } from "../lib/ipaTips";
import {
  cachedDuration,
  estimateUtteranceMs,
  indexAtFraction,
  loadMouthSpeed,
  phoneFractions,
  rememberDuration,
  saveMouthSpeed,
  speechRateFor,
  type MouthSpeed,
} from "../lib/playback";
import { lerpPose, REST_POSE, soundFor, type PoseShape } from "../lib/sounds";
import { speechText, SPEECH_RATE } from "../lib/speechText";
import { speakFrenchTracked } from "../lib/speech";
import { FrenchText } from "./FrenchText";
import { useCopy } from "./Locale";
import { MouthDiagram } from "./MouthDiagram";
import { SoundStage, type SoundChip } from "./SoundStage";

type Mode = { kind: "word"; speed: MouthSpeed } | { kind: "sound"; poseId: string; example: string };

type Props = {
  text: string;
  ipa: string;
  voiceURI: string | null;
  chips: SoundChip[];
  autoPlay?: boolean;
  onExplain: (info: AccentInfo) => void;
  notice?: ReactNode;
};

function shapeAt(symbols: readonly string[], cursor: number): PoseShape {
  if (!symbols.length) return REST_POSE;
  const index = Math.max(0, Math.min(symbols.length - 1, cursor));
  const left = Math.floor(index);
  const right = Math.min(symbols.length - 1, left + 1);
  const blend = index - left;
  const from = soundFor(symbols[left]) ?? REST_POSE;
  const to = soundFor(symbols[right]) ?? from;
  return lerpPose(from, to, blend);
}

export function WordPlayer({ text, ipa, voiceURI, chips, autoPlay, onExplain, notice }: Props) {
  const t = useCopy();
  const speedLabel: Record<MouthSpeed, string> = { normal: t.speedNormal, slow: t.speedSlow };
  const symbols = useMemo(() => phonesOf(ipa), [ipa]);
  const spans = useMemo(() => alignPhones(text, symbols), [text, symbols]);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<MouthSpeed>(() => loadMouthSpeed());
  const [mode, setMode] = useState<Mode>({ kind: "word", speed: "slow" });
  const [soundKey, setSoundKey] = useState(0);
  const frame = useRef(0);
  const runId = useRef(0);
  const clock = useRef({ started: 0, total: 1 });

  const stopClock = () => {
    cancelAnimationFrame(frame.current);
    setPlaying(false);
  };

  const fractions = useMemo(() => phoneFractions(symbols), [symbols]);

  const playWord = (chosen: MouthSpeed) => {
    stopClock();
    runId.current += 1;
    const token = runId.current;
    window.speechSynthesis?.cancel();
    setSpeed(chosen);
    saveMouthSpeed(chosen);
    setMode({ kind: "word", speed: chosen });
    setCursor(0);
    const rate = speechRateFor(chosen);
    const spoken = speechText(text);
    const total = cachedDuration(spoken, rate) ?? estimateUtteranceMs([...spoken].length, rate);
    const armed = performance.now();
    clock.current = { started: 0, total };
    setPlaying(true);
    const tick = (now: number) => {
      if (runId.current !== token) return;
      if (!clock.current.started) {
        if (now - armed > 400) clock.current.started = now;
        else {
          frame.current = requestAnimationFrame(tick);
          return;
        }
      }
      const elapsed = now - clock.current.started;
      const progress = elapsed / clock.current.total;
      setCursor(indexAtFraction(progress, fractions));
      if (progress < 1.02) frame.current = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    frame.current = requestAnimationFrame(tick);
    speakFrenchTracked(text, rate, voiceURI, {
      onstart: () => {
        if (runId.current !== token) return;
        clock.current.started = performance.now();
      },
      onboundary: (charIndex, elapsed) => {
        if (runId.current !== token || elapsed < 30) return;
        const phone = spans.findIndex((span) => charIndex >= span.start && charIndex < Math.max(span.end, span.start + 1));
        if (phone <= 0) return;
        const mark = fractions[phone];
        if (mark > 0.04) clock.current.total = elapsed / mark;
        setCursor(phone);
      },
      onend: () => {
        if (runId.current !== token || !clock.current.started) return;
        const actual = performance.now() - clock.current.started;
        rememberDuration(spoken, rate, actual);
        clock.current.total = actual;
      },
    });
  };

  useEffect(() => {
    if (autoPlay) playWord(loadMouthSpeed());
    return () => {
      cancelAnimationFrame(frame.current);
      window.speechSynthesis?.cancel();
    };
    // Replay when the phrase itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, ipa]);

  const step = (dir: number) => {
    stopClock();
    runId.current += 1;
    window.speechSynthesis?.cancel();
    setMode({ kind: "word", speed });
    setCursor((value) => Math.max(0, Math.min(symbols.length - 1, Math.round(value) + dir)));
  };

  const replay = () => {
    if (mode.kind === "sound") {
      setSoundKey((value) => value + 1);
      speakFrenchTracked(mode.example, SPEECH_RATE, voiceURI, {});
      return;
    }
    playWord(speed);
  };

  const phoneIndex = Math.max(0, Math.min(symbols.length - 1, Math.round(cursor)));
  const active = spans[phoneIndex] ?? null;
  const currentSymbol = symbols[phoneIndex] ?? "rest";
  const live = mode.kind === "word" ? shapeAt(symbols, cursor) : null;

  return (
    <div className="word-player">
      <h2 className="expression">
        <FrenchText text={text} onExplain={onExplain} active={active ? [active.start, active.end] : null} />
      </h2>
      {notice}
      <MouthDiagram
        poseId={mode.kind === "sound" ? mode.poseId : currentSymbol}
        playKey={soundKey}
        live={live}
        onReplay={replay}
      />
      <div className="ipa-row" aria-label={t.ipaAria}>
        {symbols.map((symbol, index) => (
          <button
            key={`${symbol}-${index}`}
            type="button"
            className={phoneIndex === index && mode.kind === "word" ? "on" : ""}
            onClick={() => {
              stopClock();
              runId.current += 1;
              window.speechSynthesis?.cancel();
              setMode({ kind: "word", speed });
              setCursor(index);
            }}
          >
            {symbol}
          </button>
        ))}
      </div>
      <div className="transport" data-testid="speed-controls">
        {(Object.keys(speedLabel) as MouthSpeed[]).map((id) => (
          <button
            key={id}
            type="button"
            className={speed === id ? "audio on" : "audio"}
            data-testid={`speed-${id}`}
            onClick={() => playWord(id)}
          >
            {speedLabel[id]}
          </button>
        ))}
        <button type="button" className="audio" onClick={() => step(-1)} aria-label={t.prevAria}>{t.prev}</button>
        <button type="button" className="audio" onClick={() => step(1)} aria-label={t.nextAria}>{t.next}</button>
      </div>
      <input
        data-testid="word-scrub"
        className="scrub"
        type="range"
        min={0}
        max={Math.max(0, symbols.length - 1)}
        step={0.01}
        value={Math.min(symbols.length - 1, cursor)}
        aria-label={t.scrubAria}
        onChange={(event) => {
          stopClock();
          runId.current += 1;
          window.speechSynthesis?.cancel();
          setMode({ kind: "word", speed });
          setCursor(Number(event.target.value));
        }}
      />
      <SoundStage
        chips={chips}
        showFigure={false}
        onActivate={(chip, speak) => {
          stopClock();
          runId.current += 1;
          window.speechSynthesis?.cancel();
          setMode({ kind: "sound", poseId: chip.poseId, example: chip.example });
          setSoundKey((value) => value + 1);
          if (speak) speakFrenchTracked(chip.example, SPEECH_RATE, voiceURI, {});
        }}
      />
      {playing ? <p className="hint">{t.followMouth}</p> : null}
    </div>
  );
}
