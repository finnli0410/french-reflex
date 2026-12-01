import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AccentInfo } from "../lib/accents";
import { alignPhones } from "../lib/align";
import { phonesOf } from "../lib/ipaTips";
import { indexAt, phoneClock } from "../lib/playback";
import { lerpPose, REST_POSE, soundFor, type PoseShape } from "../lib/sounds";
import { speakFrenchTracked, SPEECH_RATE, SLOW_RATE } from "../lib/speech";
import { FrenchText } from "./FrenchText";
import { MouthDiagram } from "./MouthDiagram";
import { SoundStage, type SoundChip } from "./SoundStage";

type Mode = { kind: "word"; rate: number } | { kind: "sound"; poseId: string; example: string };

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
  const symbols = useMemo(() => phonesOf(ipa), [ipa]);
  const spans = useMemo(() => alignPhones(text, symbols), [text, symbols]);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: "word", rate: SPEECH_RATE });
  const [soundKey, setSoundKey] = useState(0);
  const clock = useRef({ started: 0, total: 1, starts: [] as number[] });
  const frame = useRef(0);

  const stopClock = () => {
    cancelAnimationFrame(frame.current);
    setPlaying(false);
  };

  const playWord = (rate: number) => {
    stopClock();
    window.speechSynthesis?.cancel();
    setMode({ kind: "word", rate });
    const timing = phoneClock(symbols, rate < 0.75);
    clock.current = { started: performance.now(), total: timing.totalMs, starts: timing.starts };
    setPlaying(true);
    const tick = (now: number) => {
      const progress = Math.min(1, (now - clock.current.started) / clock.current.total);
      setCursor(indexAt(progress, clock.current.starts));
      if (progress < 1) frame.current = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    frame.current = requestAnimationFrame(tick);
    speakFrenchTracked(text, rate, voiceURI, {
      onboundary: (charIndex) => {
        const phone = spans.findIndex((span) => charIndex >= span.start && charIndex < span.end);
        if (phone < 0) return;
        const at = clock.current.starts[phone] ?? 0;
        clock.current.started = performance.now() - at * clock.current.total;
      },
      onend: () => {
        setCursor(Math.max(0, symbols.length - 1));
        stopClock();
      },
    });
  };

  useEffect(() => {
    if (autoPlay) playWord(SPEECH_RATE);
    return () => {
      cancelAnimationFrame(frame.current);
      window.speechSynthesis?.cancel();
    };
    // Replay when the phrase itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, ipa]);

  const step = (dir: number) => {
    stopClock();
    window.speechSynthesis?.cancel();
    setMode({ kind: "word", rate: mode.kind === "word" ? mode.rate : SPEECH_RATE });
    setCursor((value) => Math.max(0, Math.min(symbols.length - 1, Math.round(value) + dir)));
  };

  const replay = () => {
    if (mode.kind === "sound") {
      setSoundKey((value) => value + 1);
      speakFrenchTracked(mode.example, SPEECH_RATE, voiceURI, {});
      return;
    }
    playWord(mode.rate);
  };

  const active = spans[Math.round(Math.min(symbols.length - 1, cursor))] ?? null;
  const live = mode.kind === "word" ? shapeAt(symbols, cursor) : null;

  return (
    <div className="word-player">
      <h2 className="expression">
        <FrenchText text={text} onExplain={onExplain} active={active ? [active.start, active.end] : null} />
      </h2>
      {notice}
      <MouthDiagram
        poseId={mode.kind === "sound" ? mode.poseId : symbols[Math.round(cursor)] || "rest"}
        playKey={soundKey}
        live={live}
        onReplay={replay}
      />
      <div className="ipa-row" aria-label="音標">
        {symbols.map((symbol, index) => (
          <button
            key={`${symbol}-${index}`}
            type="button"
            className={Math.round(cursor) === index && mode.kind === "word" ? "on" : ""}
            onClick={() => {
              stopClock();
              window.speechSynthesis?.cancel();
              setMode({ kind: "word", rate: SPEECH_RATE });
              setCursor(index);
            }}
          >
            {symbol}
          </button>
        ))}
      </div>
      <div className="transport">
        <button type="button" className="audio" data-testid="word-play" onClick={() => playWord(SPEECH_RATE)}>整句</button>
        <button type="button" className="audio" data-testid="word-slow" onClick={() => playWord(SLOW_RATE)}>慢速</button>
        <button type="button" className="audio" onClick={() => step(-1)} aria-label="上一個音">上一個</button>
        <button type="button" className="audio" onClick={() => step(1)} aria-label="下一個音">下一個</button>
      </div>
      <input
        data-testid="word-scrub"
        className="scrub"
        type="range"
        min={0}
        max={Math.max(0, symbols.length - 1)}
        step={0.01}
        value={Math.min(symbols.length - 1, cursor)}
        aria-label="播放進度"
        onChange={(event) => {
          stopClock();
          window.speechSynthesis?.cancel();
          setMode({ kind: "word", rate: SPEECH_RATE });
          setCursor(Number(event.target.value));
        }}
      />
      <SoundStage
        chips={chips}
        showFigure={false}
        onActivate={(chip, speak) => {
          stopClock();
          window.speechSynthesis?.cancel();
          setMode({ kind: "sound", poseId: chip.poseId, example: chip.example });
          setSoundKey((value) => value + 1);
          if (speak) speakFrenchTracked(chip.example, SPEECH_RATE, voiceURI, {});
        }}
      />
      {playing ? <p className="hint">跟著嘴型一起唸</p> : null}
    </div>
  );
}
