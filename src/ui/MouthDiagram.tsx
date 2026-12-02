import { useEffect, useId, useState } from "react";
import { contactKind } from "../lib/playback";
import { jawDrop, smoothClosed, tongueAnchors, tonguePath, type Pt } from "../lib/mouthPaths";
import { lerpPose, REST_POSE, soundFor, type PoseShape, type SoundPose } from "../lib/sounds";
import { useCopy } from "./Locale";

type Props = {
  poseId: string;
  playKey: number;
  live?: PoseShape | null;
  onReplay?: () => void;
};

const HINT_KEY = "french-reflex-tap-hint";

function hintVisible(): boolean {
  try {
    return Number(localStorage.getItem(HINT_KEY) || "0") < 3;
  } catch {
    return false;
  }
}

function consumeHint(): void {
  try {
    localStorage.setItem(HINT_KEY, String(Number(localStorage.getItem(HINT_KEY) || "0") + 1));
  } catch {
    /* private mode */
  }
}

/** Where two articulators meet, in the side-view box. */
function contactAt(kind: ReturnType<typeof contactKind>, drop: number): { x: number; y: number } | null {
  if (kind === "alveolar") return { x: 64, y: 126 };
  if (kind === "lips") return { x: 26, y: 146 + drop * 0.15 };
  if (kind === "bite") return { x: 48, y: 134 };
  if (kind === "velar") return { x: 156, y: 108 };
  return null;
}

export function MouthDiagram({ poseId, playKey, live, onReplay }: Props) {
  const t = useCopy();
  const target: SoundPose = soundFor(poseId) ?? REST_POSE;
  const [shape, setShape] = useState<PoseShape>(REST_POSE);
  const [settled, setSettled] = useState(false);
  const [hint, setHint] = useState(hintVisible);
  const marker = useId().replace(/:/g, "");

  useEffect(() => {
    if (live) return undefined;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduce) {
      setShape(target);
      setSettled(true);
      return undefined;
    }
    const started = performance.now();
    let frame = 0;
    setSettled(false);
    const tick = (now: number) => {
      const amount = Math.min(1, (now - started) / 520);
      const eased = 1 - (1 - amount) ** 3;
      setShape(lerpPose(REST_POSE, target, eased));
      if (amount < 1) frame = requestAnimationFrame(tick);
      else setSettled(true);
    };
    setShape(REST_POSE);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playKey, target, live]);

  const drawn = live ?? shape;
  const drop = jawDrop(drawn);
  const tongue = tongueAnchors(drawn);
  const showContact = live ? true : settled;
  const hit = showContact ? contactAt(contactKind(poseId), drop) : null;
  const half = 32 + drawn.lipSpread * 16 - drawn.lipRound * 12;
  const gapH = Math.max(1.8, drop * 0.9);
  const thick = 12 + drawn.lipRound * 2;
  const samples = [0, 1, 2, 3, 4, 5, 6, 7];
  const row = (lift: number): Pt[] => samples.map((step) => {
    const t = step / 7;
    const arch = Math.sin(t * Math.PI);
    return { x: 120 + (t - 0.5) * 2 * half, y: 128 + lift * arch };
  });
  const topIn = row(-gapH);
  const botIn = row(gapH * 0.92 - drawn.lipBite * 7);
  const topOut = topIn.map((point, index) => {
    const t = index / 7;
    const bow = Math.abs(t - 0.5) < 0.08 ? 2.5 : Math.abs(t - 0.5) < 0.22 ? -1.5 : 0;
    return { x: point.x, y: point.y - thick * (0.4 + 0.6 * Math.sin(t * Math.PI)) + bow };
  });
  const botOut = botIn.map((point, index) => {
    const t = index / 7;
    return { x: point.x, y: point.y + thick * (0.45 + 0.55 * Math.sin(t * Math.PI)) };
  });
  const upperLip = smoothClosed([...topOut, ...[...topIn].reverse()]);
  const lowerLip = smoothClosed([...botOut, ...[...botIn].reverse()]);
  const gap = smoothClosed([...topIn, ...[...botIn].reverse()]);

  const replay = () => {
    if (!onReplay) return;
    consumeHint();
    setHint(hintVisible());
    onReplay();
  };

  return (
    <div className="mouth-figures" data-testid="mouth-diagram">
      <figure className="mouth-panel-fig">
        <svg viewBox="0 0 240 240" role="img" aria-label={t.sideAria}>
          <defs>
            <marker id={`${marker}-air`} markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
              <path d="M0 0 L7 3.5 L0 7 Z" className="air-head" />
            </marker>
          </defs>
          <rect width="240" height="240" className="figure-bg" />
          <path d="M96 28 C72 34 52 52 42 74 C54 68 74 66 92 74" className="outline" />
          <path d="M46 118 C78 96 132 92 188 114" className="jaw-line" />
          <path d="M50 114 L62 114 L58 142 L46 140 Z" className="incisor" />
          <path d={`M44 ${148 + drop * 0.35} C78 ${196 + drop} 150 ${204 + drop * 0.6} 188 ${156 + drop * 0.2}`} className="jaw-line" />
          <path d={`M52 ${150 + drop * 0.25} L64 ${150 + drop * 0.25} L60 ${170 + drop * 0.55} L48 ${168 + drop * 0.55} Z`} className="incisor" />
          <path d={tonguePath(drawn)} className="tongue" />
          {drawn.oralAir > 0.2 ? (
            <path
              d={`M ${tongue[4].x - 6} ${tongue[4].y - 22} C ${tongue[2].x} ${tongue[2].y - 18} 90 ${132 + drop * 0.1} 36 ${146 + drop * 0.2}`}
              className="air-arrow"
              markerEnd={`url(#${marker}-air)`}
            />
          ) : null}
          {drawn.nasalAir > 0.2 ? (
            <path d="M70 96 C62 78 52 70 40 66" className="air-arrow" markerEnd={`url(#${marker}-air)`} />
          ) : null}
          {hit ? <circle key={`${poseId}-${playKey}`} cx={hit.x} cy={hit.y} r="7" className="contact-once" /> : null}
          {onReplay ? <rect x="0" y="0" width="240" height="240" className="hit" onClick={replay} /> : null}
        </svg>
        <figcaption>{t.side}</figcaption>
      </figure>
      <figure className="mouth-panel-fig">
        <svg viewBox="0 0 240 240" role="img" aria-label={t.frontAria}>
          <rect width="240" height="240" className="figure-bg" />
          <ellipse cx="120" cy="132" rx="74" ry="78" className="face-skin" />
          <path d="M114 86 L112 102 M126 86 L128 102" className="outline" />
          <defs>
            <clipPath id={`${marker}-gap`}>
              <path d={gap} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${marker}-gap)`}>
            <rect x="60" y="90" width="120" height="100" className="mouth-hole" />
            <g className="front-teeth">
              {[
                [78, 11, 16, 112],
                [91, 12, 18, 110],
                [105, 15, 20, 108],
                [120, 15, 20, 108],
                [135, 12, 18, 110],
                [149, 11, 16, 112],
              ].map(([x, w, h, y]) => (
                <path key={`u-${x}`} className="incisor" d={`M ${x} ${y + 3} Q ${x + w / 2} ${y} ${x + w} ${y + 3} L ${x + w - 1} ${y + h} L ${x + 1} ${y + h} Z`} />
              ))}
              {[
                [82, 11, 14],
                [95, 12, 15],
                [109, 14, 16],
                [123, 14, 16],
                [137, 12, 15],
                [151, 11, 14],
              ].map(([x, w, h]) => (
                <path
                  key={`l-${x}`}
                  className="incisor"
                  d={`M ${x} ${134 + gapH * 0.35} L ${x + w} ${134 + gapH * 0.35} L ${x + w - 1} ${134 + gapH * 0.35 + h} Q ${x + w / 2} ${138 + gapH * 0.35 + h} ${x + 1} ${134 + gapH * 0.35 + h} Z`}
                />
              ))}
            </g>
            <ellipse cx="120" cy={138 + gapH * 0.35} rx={half * 0.55} ry={6 + drawn.tongueTip * 3} className="front-tongue" />
          </g>
          <path d={upperLip} className="lip" />
          <path d={lowerLip} className="lip" />
          {onReplay ? <rect x="0" y="0" width="240" height="240" className="hit" onClick={replay} /> : null}
        </svg>
        <figcaption>{t.front}</figcaption>
      </figure>
      {onReplay && hint ? <p className="replay-hint">{t.tapReplay}</p> : null}
    </div>
  );
}
