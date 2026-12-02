import { useEffect, useState } from "react";
import { nasalLines, soundFor } from "../lib/sounds";
import { useCopy, useLocale } from "./Locale";
import { MouthDiagram } from "./MouthDiagram";

export type SoundChip = {
  key: string;
  symbol: string;
  poseId: string;
  tip: string;
  example: string;
};

type Props = {
  chips: SoundChip[];
  showFigure?: boolean;
  onActivate: (chip: SoundChip, speak: boolean) => void;
};

export function SoundStage({ chips, showFigure = true, onActivate }: Props) {
  const [index, setIndex] = useState(0);
  const [playKey, setPlayKey] = useState(0);
  const [running, setRunning] = useState(false);
  const t = useCopy();
  const { locale } = useLocale();
  const lines = nasalLines(locale);
  const chip = chips[index] ?? chips[0];
  const sound = chip ? soundFor(chip.poseId) : undefined;

  useEffect(() => {
    setIndex(0);
    setPlayKey((value) => value + 1);
    setRunning(false);
  }, [chips.map((item) => item.key).join("|")]);

  useEffect(() => {
    if (!running) return undefined;
    if (index >= chips.length - 1) {
      setRunning(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setIndex((value) => value + 1);
      setPlayKey((value) => value + 1);
    }, 760);
    return () => window.clearTimeout(timer);
  }, [running, index, chips.length]);

  if (!chip) return null;

  const play = (next: number, speak: boolean) => {
    setRunning(false);
    setIndex(next);
    setPlayKey((value) => value + 1);
    if (chips[next]) onActivate(chips[next], speak);
  };

  return (
    <section className="stage">
      {showFigure ? <MouthDiagram poseId={chip.poseId} playKey={playKey} /> : null}
      <div className="chips" role="list">
        {chips.map((item, chipIndex) => (
          <button
            key={item.key}
            type="button"
            className={chipIndex === index ? "chip on" : "chip"}
            onClick={() => play(chipIndex, true)}
            role="listitem"
          >
            {item.symbol}
          </button>
        ))}
      </div>
      <p className="tip">{chip.tip}</p>
      {sound?.nasal ? <p className="rule">{lines.short}</p> : null}
      {sound?.id === "ʁ" ? <p className="rule">{lines.r}</p> : null}
      {chips.length > 1 ? (
        <button type="button" className="text-button" onClick={() => { setIndex(0); setPlayKey((value) => value + 1); setRunning(true); }}>
          {t.playChain}
        </button>
      ) : null}
    </section>
  );
}
