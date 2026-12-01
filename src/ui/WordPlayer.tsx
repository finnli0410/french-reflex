import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AccentInfo } from "../lib/accents";
import { alignPhones } from "../lib/align";
import { phonesOf } from "../lib/ipaTips";
import { indexAtMs, isVoiced, loadMouthSpeed, phoneSchedule, saveMouthSpeed, SPEED_LABEL, type MouthSpeed } from "../lib/playback";
import { lerpPose, REST_POSE, soundFor, type PoseShape } from "../lib/sounds";
import { speakFrenchTracked, SPEECH_RATE, SLOW_RATE } from "../lib/speech";
import { FrenchText } from "./FrenchText";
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
  const symbols = useMemo(() => phonesOf(ipa), [ipa]);
  const spans = useMemo(() => alignPhones(text, symbols), [text, symbols]);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<MouthSpeed>(() => loadMouthSpeed());
  const [labels, setLabels] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: "word", speed: "slow" });
  const [soundKey, setSoundKey] = useState(0);
  const frame = useRef(0);
  const runId = useRef(0);

  const stopClock = () => {
    cancelAnimationFrame(frame.current);
    setPlaying(false);
  };

  const runAnimation = (chosen: MouthSpeed, token: number) => {
    const schedule = phoneSchedule(symbols, chosen);
    const started = performance.now();
    let spokenPhone = -1;
    setPlaying(true);
    setCursor(0);
    const tick = (now: number) => {
      if (runId.current !== token) return;
      const elapsed = now - started;
      setCursor(indexAtMs(elapsed, schedule));
      if (chosen === "xslow") {
        const phone = Math.min(symbols.length - 1, Math.floor(indexAtMs(elapsed, schedule)));
        if (phone !== spokenPhone) {
          spokenPhone = phone;
          const span = spans[phone];
          const piece = span ? [...text].slice(span.start, span.end).join("") : "";
          if (piece.trim()) speakFrenchTracked(piece, SLOW_RATE, voiceURI, { queue: true });
        }
      }
      if (elapsed < schedule.totalMs) frame.current = requestAnimationFrame(tick);
      else {
        setCursor(Math.max(0, symbols.length - 1));
        setPlaying(false);
      }
    };
    frame.current = requestAnimationFrame(tick);
  };

  const playWord = (chosen: MouthSpeed) => {
    stopClock();
    runId.current += 1;
    const token = runId.current;
    window.speechSynthesis?.cancel();
    setSpeed(chosen);
    saveMouthSpeed(chosen);
    setMode({ kind: "word", speed: chosen });
    setCursor(0);
    const rate = chosen === "normal" ? SPEECH_RATE : SLOW_RATE;
    speakFrenchTracked(text, rate, voiceURI, {
      onend: () => {
        if (runId.current !== token) return;
        runAnimation(chosen, token);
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
        voiced={isVoiced(mode.kind === "sound" ? mode.poseId : currentSymbol)}
        showLabels={labels}
        onReplay={replay}
      />
      <div className="ipa-row" aria-label="音標">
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
        {(Object.keys(SPEED_LABEL) as MouthSpeed[]).map((id) => (
          <button
            key={id}
            type="button"
            className={speed === id ? "audio on" : "audio"}
            data-testid={`speed-${id}`}
            onClick={() => playWord(id)}
          >
            {SPEED_LABEL[id]}
          </button>
        ))}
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
          runId.current += 1;
          window.speechSynthesis?.cancel();
          setMode({ kind: "word", speed });
          setCursor(Number(event.target.value));
        }}
      />
      <button type="button" className={labels ? "text-button on" : "text-button"} data-testid="label-toggle" onClick={() => setLabels((value) => !value)}>
        {labels ? "隱藏標示" : "標示"}
      </button>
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
      {playing ? <p className="hint">跟著嘴型一起唸</p> : null}
    </div>
  );
}
