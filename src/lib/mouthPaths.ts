/**
 * Fixed-topology outlines for the sagittal mouth.
 * Every pose uses the same number of anchors, so the cubic paths morph
 * instead of being redrawn as a different shape.
 */

import type { PoseShape } from "./sounds";

export type Pt = { x: number; y: number };

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function n(value: number): string {
  return value.toFixed(1);
}

/** Closed Catmull-Rom loop as cubics. One C segment per anchor. */
export function smoothClosed(points: readonly Pt[]): string {
  const count = points.length;
  const parts = [`M ${n(points[0].x)} ${n(points[0].y)}`];
  for (let i = 0; i < count; i += 1) {
    const p0 = points[(i - 1 + count) % count];
    const p1 = points[i];
    const p2 = points[(i + 1) % count];
    const p3 = points[(i + 2) % count];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    parts.push(`C ${n(c1x)} ${n(c1y)} ${n(c2x)} ${n(c2y)} ${n(p2.x)} ${n(p2.y)}`);
  }
  return `${parts.join(" ")} Z`;
}

export function commandCount(path: string): number {
  return path.match(/C /g)?.length ?? 0;
}

/** How far the jaw has dropped, in viewBox units. Lips meet when this is ~0. */
export function jawDrop(pose: PoseShape): number {
  const closed = pose.jaw < 0.1 ? pose.jaw * 4 : pose.jaw * 26;
  return Math.max(0, closed - pose.lipBite * 14);
}

/** Eight anchors: tip, blade, front, back, root, pharynx, floor, underside. */
export function tongueAnchors(pose: PoseShape): Pt[] {
  const drop = jawDrop(pose);
  const tipY = mix(156 + drop * 0.55, 108, pose.tongueTip);
  const bladeY = mix(148 + drop * 0.4, 100, Math.max(pose.tongueFront * 0.92, pose.tongueTip * 0.75));
  const frontY = mix(146 + drop * 0.32, 98, pose.tongueFront);
  const backY = mix(152 + drop * 0.22, 104, pose.tongueBack);
  const forward = pose.lipProtrude * 3;
  return [
    { x: 78 - forward, y: tipY },
    { x: 98, y: bladeY },
    { x: 124, y: frontY },
    { x: 150, y: backY },
    { x: 170, y: mix(backY + 16, 118, pose.tongueBack * 0.35) },
    { x: 184, y: 178 + drop * 0.12 },
    { x: 142, y: 198 + drop * 0.35 },
    { x: 96, y: 188 + drop * 0.5 },
  ];
}

export function tonguePath(pose: PoseShape): string {
  return smoothClosed(tongueAnchors(pose));
}

/** Five anchors. velum 0 is raised (nasal port shut); 1 hangs open. */
export function velumAnchors(pose: PoseShape): Pt[] {
  const open = pose.velum;
  return [
    { x: 162, y: 104 },
    { x: mix(186, 174, open), y: mix(92, 126, open) },
    { x: mix(198, 168, open), y: mix(108, 158, open) },
    { x: mix(180, 154, open), y: mix(124, 146, open) },
    { x: 158, y: 116 },
  ];
}

export function velumPath(pose: PoseShape): string {
  return smoothClosed(velumAnchors(pose));
}

export function uvulaPoint(pose: PoseShape): Pt {
  return velumAnchors(pose)[2];
}

/** Upper lip in profile, six anchors, shifts forward when rounded. */
export function upperLipAnchors(pose: PoseShape): Pt[] {
  const fwd = pose.lipProtrude * 7 + pose.lipRound * 2;
  return [
    { x: 46 - fwd * 0.2, y: 112 },
    { x: 28 - fwd, y: 120 },
    { x: 18 - fwd, y: 132 },
    { x: 22 - fwd * 0.8, y: 142 },
    { x: 40 - fwd * 0.3, y: 140 },
    { x: 52, y: 128 },
  ];
}

export function lowerLipAnchors(pose: PoseShape): Pt[] {
  const fwd = pose.lipProtrude * 7 + pose.lipRound * 2;
  const drop = jawDrop(pose);
  const bite = pose.lipBite * 16;
  return [
    { x: 50, y: 142 + drop * 0.15 - bite * 0.2 },
    { x: 34 - fwd * 0.4, y: 148 + drop * 0.35 - bite },
    { x: 20 - fwd, y: 158 + drop * 0.55 - bite },
    { x: 26 - fwd * 0.7, y: 172 + drop * 0.7 - bite * 0.3 },
    { x: 46 - fwd * 0.2, y: 168 + drop * 0.45 },
    { x: 58, y: 154 + drop * 0.2 },
  ];
}

export function upperLipPath(pose: PoseShape): string {
  return smoothClosed(upperLipAnchors(pose));
}

export function lowerLipPath(pose: PoseShape): string {
  return smoothClosed(lowerLipAnchors(pose));
}

/** Mandible outline, six anchors, drops with the jaw. */
export function jawAnchors(pose: PoseShape): Pt[] {
  const drop = jawDrop(pose);
  return [
    { x: 62, y: 150 + drop * 0.15 },
    { x: 48, y: 176 + drop * 0.7 },
    { x: 70, y: 208 + drop * 0.85 },
    { x: 118, y: 214 + drop * 0.4 },
    { x: 156, y: 200 + drop * 0.15 },
    { x: 70, y: 158 + drop * 0.2 },
  ];
}

export function jawPath(pose: PoseShape): string {
  return smoothClosed(jawAnchors(pose));
}

/** Front-view lips. Eight anchors each, same count for every pose. */
export function frontLips(pose: PoseShape): { upper: Pt[]; lower: Pt[] } {
  const cx = 120;
  const round = pose.lipRound;
  const width = 34 + pose.lipSpread * 22 - round * 16;
  const thick = 13 + round * 5 + pose.lipProtrude * 2;
  const open = jawDrop(pose) * 1.05 + round * 4;
  const upperY = 116;
  const peaks = upperY - thick;
  const dip = upperY - thick * 0.42;
  const upper: Pt[] = [
    { x: cx - width, y: upperY + 2 },
    { x: cx - width * 0.66, y: upperY - thick * 0.25 },
    { x: cx - width * 0.24, y: peaks },
    { x: cx - width * 0.06, y: dip },
    { x: cx + width * 0.06, y: dip },
    { x: cx + width * 0.24, y: peaks },
    { x: cx + width * 0.66, y: upperY - thick * 0.25 },
    { x: cx + width, y: upperY + 2 },
  ];
  const lowerY = upperY + 10 + open;
  const lower: Pt[] = [
    { x: cx - width * 0.92, y: lowerY },
    { x: cx - width * 0.68, y: lowerY + thick * 0.55 },
    { x: cx - width * 0.32, y: lowerY + thick },
    { x: cx - width * 0.08, y: lowerY + thick * 1.12 },
    { x: cx + width * 0.08, y: lowerY + thick * 1.12 },
    { x: cx + width * 0.32, y: lowerY + thick },
    { x: cx + width * 0.68, y: lowerY + thick * 0.55 },
    { x: cx + width * 0.92, y: lowerY },
  ];
  return { upper, lower };
}

export function frontLipPath(points: readonly Pt[], centerY: number, depth: number): string {
  const outer = points;
  const inner = [...points].reverse().map((point) => ({ x: point.x, y: centerY + (point.y - centerY) * 0.15 + depth }));
  return smoothClosed([...outer, ...inner]);
}
