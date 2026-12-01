import { useEffect, useState } from "react";
import { lerpPose, REST_POSE, soundFor, type Place, type PoseShape, type SoundPose } from "../lib/sounds";

type Props = {
  poseId: string;
  playKey: number;
};

function num(value: number): string {
  return value.toFixed(1);
}

function tonguePath(pose: PoseShape): string {
  const floor = 126 + pose.jaw * 18;
  const tipX = 70 - pose.lipProtrude * 4;
  const tipY = floor - 8 - pose.tongueTip * 42 - pose.tongueFront * 4;
  const frontX = 104;
  const frontY = Math.min(floor - 12, 118 - pose.tongueFront * 46 + pose.jaw * 3);
  const backX = 146;
  const backY = Math.min(floor - 8, 120 - pose.tongueBack * 48 + pose.jaw * 2);
  const rootX = 178;
  const rootY = floor - 2;
  return [
    `M ${num(tipX)} ${num(tipY)}`,
    `Q ${num(frontX - 16)} ${num(frontY + 8)} ${num(frontX)} ${num(frontY)}`,
    `Q ${num((frontX + backX) / 2)} ${num((frontY + backY) / 2 - 3)} ${num(backX)} ${num(backY)}`,
    `Q ${num(backX + 16)} ${num(backY + 18)} ${num(rootX)} ${num(rootY)}`,
    `L ${num(rootX)} ${num(floor + 8)}`,
    `L ${num(tipX + 8)} ${num(floor + 5)}`,
    "Z",
  ].join(" ");
}

function placePoint(place: Place, pose: PoseShape): { x: number; y: number } | null {
  if (place === "none") return null;
  if (place === "uvula") return { x: 162, y: 78 + pose.velum * 16 };
  if (place === "palate") return { x: 118, y: 66 };
  if (place === "alveolar") return { x: 80, y: 74 };
  if (place === "velum") return { x: 154, y: 56 };
  return { x: 44 - pose.lipProtrude * 8, y: 98 + pose.jaw * 6 };
}

export function MouthDiagram({ poseId, playKey }: Props) {
  const target: SoundPose = soundFor(poseId) ?? REST_POSE;
  const [shape, setShape] = useState<PoseShape>(REST_POSE);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduce) {
      setShape(target);
      setSettled(true);
      return;
    }
    const started = performance.now();
    let frame = 0;
    setSettled(false);
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 700);
      const eased = 1 - (1 - t) ** 3;
      setShape(lerpPose(REST_POSE, target, eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setSettled(true);
    };
    setShape(REST_POSE);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playKey, target]);

  const point = settled ? placePoint(target.place, shape) : null;
  const lipX = 40 - shape.lipProtrude * 10;
  const lowerLipY = 112 + shape.jaw * 16 - shape.lipBite * 16 - shape.lipRound * 3;
  const holeX = 8 + shape.lipSpread * 7 - shape.lipRound * 4.2;
  const holeY = Math.max(1.4, 2.2 + shape.jaw * 6.5 - shape.lipRound * 1.6);
  const lipRx = 12 + shape.lipRound * 3 + shape.lipProtrude * 1.5;
  const lipRy = 8 + shape.jaw * 2;

  return (
    <svg className="mouth" viewBox="0 0 300 176" role="img" aria-label="嘴型側面圖">
      <rect x="1" y="1" width="208" height="174" rx="18" className="mouth-panel" />
      <text x="14" y="20" className="mouth-label">側面</text>
      <path
        d="M48 54 C78 36 124 34 156 44 L170 56 C136 64 92 66 62 66 C52 64 46 60 48 54 Z"
        className="nasal-cavity"
      />
      <path d="M36 46 C46 40 54 46 50 56 C44 62 38 58 36 46 Z" className="nostril" />
      <path d="M34 92 C52 74 86 66 128 64 C156 64 172 74 184 90" className="palate" />
      <rect x="60" y="68" width="9" height="14" rx="2" className="tooth" />
      <path d="M190 48 C198 70 200 110 196 150" className="palate" />
      <path d={tonguePath(shape)} className="tongue" />
      <g transform={`rotate(${num(shape.velum * 40 - 8)} 156 62)`}>
        <path d="M156 62 Q170 70 166 92 Q158 102 150 92 Q146 76 156 62 Z" className="velum" />
      </g>
      <rect x="62" y={lowerLipY - 8} width="9" height="12" rx="2" className="tooth" />
      <ellipse cx={lipX} cy="90" rx={8 + shape.lipRound * 2} ry="7" className="lip" />
      <ellipse cx={lipX - shape.lipProtrude * 2} cy={lowerLipY} rx={8 + shape.lipRound * 2} ry="7" className="lip" />
      <path
        d="M152 50 C118 42 86 46 52 54"
        className="air nasal-air"
        style={{ opacity: shape.nasalAir }}
      />
      <path
        d="M168 104 C128 98 92 102 48 108"
        className="air oral-air"
        style={{ opacity: Math.max(0, shape.oralAir) }}
      />
      {point ? <circle cx={point.x} cy={point.y} r="9" className="place-glow" /> : null}

      <rect x="216" y="8" width="76" height="160" rx="18" className="mouth-panel" />
      <text x="230" y="28" className="mouth-label">正面</text>
      <circle cx="254" cy="96" r="28" className="face" />
      <ellipse cx="254" cy={98 + shape.jaw * 2} rx={lipRx} ry={lipRy} className="lip" />
      <ellipse cx="254" cy={98 + shape.jaw * 2} rx={Math.max(1.6, holeX)} ry={holeY} className="lip-hole" />
    </svg>
  );
}
