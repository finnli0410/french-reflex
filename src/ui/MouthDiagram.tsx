import { useEffect, useId, useState } from "react";
import {
  frontLipPath,
  frontLips,
  jawDrop,
  jawPath,
  lowerLipPath,
  tongueAnchors,
  tonguePath,
  upperLipPath,
  uvulaPoint,
  velumPath,
} from "../lib/mouthPaths";
import { lerpPose, REST_POSE, soundFor, type PoseShape, type SoundPose } from "../lib/sounds";

type Props = {
  poseId: string;
  playKey: number;
  /** When set, the figure shows this exact shape instead of animating to poseId. */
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
    const next = Number(localStorage.getItem(HINT_KEY) || "0") + 1;
    localStorage.setItem(HINT_KEY, String(next));
  } catch {
    /* private mode can block storage */
  }
}

export function MouthDiagram({ poseId, playKey, live, onReplay }: Props) {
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
      const amount = Math.min(1, (now - started) / 720);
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
  const uvula = uvulaPoint(drawn);
  const tongue = tongueAnchors(drawn);
  const drop = jawDrop(drawn);
  const airway = `M ${tongue[5].x - 8} ${tongue[5].y - 28} C ${tongue[3].x} ${tongue[3].y - 16} ${tongue[1].x} ${tongue[1].y - 14} ${30} ${146 + drop * 0.25}`;
  const glow = (live ? target.place === "uvula" : settled && target.place === "uvula");
  const place = target.place;
  const lips = frontLips(drawn);
  const upperFront = frontLipPath(lips.upper, 108, 8);
  const lowerFront = frontLipPath(lips.lower, 108 + 18 + drop * 1.15, -6);
  const open = Math.max(2, drop * 1.2);
  const showTeeth = open > 8;
  const showTongue = open > 14;

  const replay = () => {
    if (!onReplay) return;
    consumeHint();
    setHint(hintVisible());
    onReplay();
  };

  return (
    <div className="mouth-figures" data-testid="mouth-diagram">
      <figure className="mouth-panel-fig">
        <svg viewBox="0 0 240 240" role="img" aria-label="嘴的側面">
          <defs>
            <marker id={`${marker}-n`} markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
              <path d="M0 0 L6 3 L0 6 Z" className="nasal-head" />
            </marker>
            <marker id={`${marker}-o`} markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
              <path d="M0 0 L6 3 L0 6 Z" className="oral-head" />
            </marker>
          </defs>
          <rect width="240" height="240" className="figure-bg" />
          <path
            d="M128 14 C96 12 70 24 54 42 C42 56 30 62 18 78 C26 88 40 90 48 86 C36 98 24 112 18 128 C14 140 22 150 36 152 C28 168 34 190 52 206 C78 226 118 232 156 226 L188 230 C214 226 228 196 226 160 C224 112 220 78 206 56 C190 32 160 16 128 14 Z"
            className="head-fill"
          />
          <path
            d="M46 84 C70 66 112 54 156 58 C176 60 192 74 188 90 C176 82 150 78 118 82 C86 86 64 96 52 106 C44 98 40 90 46 84 Z"
            className="nasal-cavity"
          />
          <path d="M22 78 C30 70 40 74 42 84 C36 90 26 90 22 82 Z" className="nostril" />
          <path
            d="M58 124 C78 108 108 98 140 100 C158 102 166 108 168 112"
            className="palate-line"
          />
          <path d="M70 116 C80 108 92 110 96 118 C88 122 76 122 70 116 Z" className="ridge" />
          <path d="M206 78 C214 110 216 150 208 186 C204 206 198 222 190 230" className="pharynx-wall" />
          <path d={jawPath(drawn)} className="jaw-bone" />
          <path d={tonguePath(drawn)} className="tongue" />
          <path d={velumPath(drawn)} className="velum" />
          <circle cx={uvula.x} cy={uvula.y} r="7" className={glow ? "uvula glow" : "uvula"} />
          <path d={upperLipPath(drawn)} className="lip" />
          <path d={lowerLipPath(drawn)} className="lip" />
          <path d={`M64 ${128} L70 ${146} L58 ${148} L54 ${130} Z`} className="tooth" />
          <path d={`M66 ${152 + drop * 0.25} L72 ${168 + drop * 0.55} L60 ${170 + drop * 0.55} L56 ${154 + drop * 0.25} Z`} className="tooth" />
          <path d="M196 214 C188 208 176 210 170 218 C178 226 192 226 200 218 C202 214 200 212 196 214 Z" className="folds" />
          <path d="M188 218 L178 222" className="glottis" />
          <path
            d="M176 86 C140 74 96 78 48 92"
            className="air nasal-air"
            markerEnd={`url(#${marker}-n)`}
            style={{ opacity: drawn.nasalAir }}
          />
          <path
            d={airway}
            className="air oral-air"
            markerEnd={`url(#${marker}-o)`}
            style={{ opacity: Math.max(0, drawn.oralAir) }}
          />
          {place === "alveolar" && (live || settled) ? <circle cx="84" cy="114" r="7" className="place-glow" /> : null}
          {place === "palate" && (live || settled) ? <circle cx="124" cy="102" r="7" className="place-glow" /> : null}
          {place === "velum" && (live || settled) ? <circle cx={uvula.x - 6} cy={uvula.y - 8} r="7" className="place-glow" /> : null}
          {place === "lips" && (live || settled) ? <circle cx="30" cy={140 + drop * 0.2} r="7" className="place-glow" /> : null}
          {onReplay ? (
            <rect x="0" y="0" width="240" height="240" className="hit" onClick={replay} />
          ) : null}
        </svg>
        <figcaption>側面</figcaption>
      </figure>
      <figure className="mouth-panel-fig">
        <svg viewBox="0 0 240 240" role="img" aria-label="嘴的正面">
          <rect width="240" height="240" className="figure-bg" />
          <ellipse cx="120" cy="128" rx="78" ry="86" className="face-skin" />
          <path d="M112 78 L108 96 M128 78 L132 96" className="philtrum" />
          <path d="M96 100 C108 94 132 94 144 100" className="nose-base" />
          <path d={upperFront} className="lip" />
          <path d={lowerFront} className="lip" />
          <ellipse cx="120" cy={118 + open * 0.45} rx={28 + drawn.lipSpread * 10 - drawn.lipRound * 8} ry={Math.max(1.5, open * 0.55)} className="mouth-hole" />
          {showTeeth ? (
            <g className="front-teeth">
              <rect x="100" y={112} width="12" height="12" rx="2" />
              <rect x="114" y={110} width="12" height="14" rx="2" />
              <rect x="128" y={112} width="12" height="12" rx="2" />
              <rect x="104" y={122 + open * 0.35} width="11" height="9" rx="2" />
              <rect x="118" y={124 + open * 0.4} width="12" height="10" rx="2" />
              <rect x="132" y={122 + open * 0.35} width="11" height="9" rx="2" />
            </g>
          ) : null}
          {showTongue ? (
            <ellipse
              cx="120"
              cy={128 + open * 0.55}
              rx={22 + drawn.tongueFront * 6}
              ry={8 + drawn.jaw * 6}
              className="front-tongue"
            />
          ) : null}
          {onReplay ? (
            <rect x="0" y="0" width="240" height="240" className="hit" onClick={replay} />
          ) : null}
        </svg>
        <figcaption>正面</figcaption>
      </figure>
      {onReplay && hint ? <p className="replay-hint">點圖重播</p> : null}
    </div>
  );
}
