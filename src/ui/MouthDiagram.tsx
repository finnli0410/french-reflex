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
  voiced?: boolean;
  showLabels?: boolean;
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

export function MouthDiagram({ poseId, playKey, live, voiced = false, showLabels = false, onReplay }: Props) {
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
  const oralAir = `M 184 206 C 176 186 172 ${tongue[5].y - 8} ${tongue[3].x + 6} ${tongue[3].y - 18} C ${tongue[1].x} ${tongue[1].y - 16} 70 ${128 + drop * 0.15} 28 ${142 + drop * 0.2}`;
  const nasalAir = `M 176 118 C 168 96 150 78 96 70 C 64 66 40 74 26 84`;
  const glow = (live ? target.place === "uvula" : settled && target.place === "uvula");
  const place = target.place;
  const lips = frontLips(drawn);
  const upperFront = frontLipPath(lips.upper, 108, 8);
  const lowerFront = frontLipPath(lips.lower, 108 + 18 + drop * 1.15, -6);
  const open = Math.max(2, drop * 1.2);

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
          <path d="M58 122 C86 104 132 98 166 112 L170 120 C138 108 92 114 62 132 Z" className="hard-palate" />
          <path d="M58 124 C78 108 108 98 140 100 C158 102 166 108 168 112" className="palate-line" />
          <path d="M64 124 C76 116 90 118 98 128 C88 132 72 132 64 128 Z" className="gum" />
          <path d="M70 116 C80 108 92 110 96 118 C88 122 76 122 70 116 Z" className="ridge" />
          <path d="M206 78 C214 110 216 150 208 186 C204 206 198 222 190 230" className="pharynx-wall" />
          <path d={jawPath(drawn)} className="jaw-bone" />
          <path d={tonguePath(drawn)} className="tongue" />
          <path d={velumPath(drawn)} className="velum" />
          <circle cx={uvula.x} cy={uvula.y} r="7" className={glow ? "uvula glow" : "uvula"} />
          <path d={upperLipPath(drawn)} className="lip" />
          <path d={lowerLipPath(drawn)} className="lip" />
          <path d="M52 126 L60 150 L48 152 L44 128 Z" className="incisor" />
          <path d="M50 124 L62 124 L60 132 L48 132 Z" className="gum" />
          <path d={`M54 ${150 + drop * 0.2} L62 ${168 + drop * 0.55} L50 ${170 + drop * 0.55} L46 ${152 + drop * 0.2} Z`} className="incisor" />
          <path d={`M46 ${168 + drop * 0.55} L64 ${166 + drop * 0.55} L62 ${174 + drop * 0.55} L48 ${176 + drop * 0.55} Z`} className="gum" />
          <g className={voiced ? "folds vibrating" : "folds"}>
            <path d="M174 206 Q186 200 198 206" />
            <path d="M174 214 Q186 220 198 214" />
          </g>
          <path d={nasalAir} className="air-stream" style={{ opacity: 0.35 * drawn.nasalAir }} />
          <path d={nasalAir} className="air-particles nasal-air" markerEnd={`url(#${marker}-n)`} style={{ opacity: drawn.nasalAir }} />
          <path d={oralAir} className="air-stream" style={{ opacity: 0.35 * Math.max(0, drawn.oralAir) }} />
          <path d={oralAir} className="air-particles oral-air" markerEnd={`url(#${marker}-o)`} style={{ opacity: Math.max(0, drawn.oralAir) }} />
          <g className="legend">
            <line x1="12" y1="222" x2="32" y2="222" className="air-particles" />
            <text x="36" y="226">氣流</text>
          </g>
          {showLabels ? (
            <g className="labels">
              <text x="78" y="62">鼻腔</text>
              <text x="108" y="94">硬顎</text>
              <text x="150" y={uvula.y - 10}>軟顎</text>
              <text x="40" y="118">齒</text>
              <text x="86" y="140">牙齦</text>
              <text x="118" y={tongue[2].y + 16}>舌</text>
              <text x="148" y="200">聲帶</text>
            </g>
          ) : null}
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
          <defs>
            <clipPath id={`${marker}-gap`}>
              <ellipse cx="120" cy={122 + open * 0.15} rx={34 + drawn.lipSpread * 8 - drawn.lipRound * 10} ry={Math.max(1.4, open * 0.62)} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${marker}-gap)`}>
            <rect x="70" y="96" width="100" height="90" className="mouth-hole" />
            <g className="front-teeth">
              {[
                [86, 10, 15, 108],
                [98, 12, 17, 106],
                [112, 14, 20, 104],
                [126, 14, 20, 104],
                [140, 12, 17, 106],
                [154, 10, 15, 108],
              ].map(([x, w, h, y]) => (
                <path key={`u-${x}`} className="incisor" d={`M ${x} ${y + 4} Q ${x + w / 2} ${y} ${x + w} ${y + 4} L ${x + w - 1} ${y + h} L ${x + 1} ${y + h} Z`} />
              ))}
              {[
                [90, 10, 13],
                [102, 12, 14],
                [116, 14, 15],
                [130, 14, 15],
                [144, 12, 14],
                [156, 10, 13],
              ].map(([x, w, h]) => (
                <path key={`l-${x}`} className="incisor" d={`M ${x} ${138 + drop * 0.35} L ${x + w} ${138 + drop * 0.35} L ${x + w - 1} ${138 + drop * 0.35 + h} Q ${x + w / 2} ${142 + drop * 0.35 + h} ${x + 1} ${138 + drop * 0.35 + h} Z`} />
              ))}
            </g>
            <ellipse cx="120" cy={132 + open * 0.45} rx={24 + drawn.tongueFront * 4} ry={7 + drawn.jaw * 5} className="front-tongue" />
          </g>
          <path d={upperFront} className="lip" />
          <path d={lowerFront} className="lip" />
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
