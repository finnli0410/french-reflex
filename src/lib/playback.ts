/**
 * Mouth-animation clock. It is independent of how fast the voice speaks.
 * Each phoneme holds its pose, then eases into the next one.
 *
 * 正常 is about 2.5× the old per-phoneme time (close to the previous 慢速).
 * 慢 is about twice that. 超慢 is about twice again, and holds every pose
 * for more than a second before the transition.
 */

const VOWELS = new Set(["a", "ɑ", "e", "ɛ", "i", "o", "ɔ", "u", "y", "ə", "ø", "œ", "ɑ̃", "ɔ̃", "ɛ̃", "œ̃"]);
const STOPS = new Set(["p", "b", "t", "d", "k", "g", "ɡ"]);
const VOICELESS = new Set(["p", "t", "k", "f", "s", "ʃ"]);

export type MouthSpeed = "normal" | "slow" | "xslow";

export const SPEED_LABEL: Record<MouthSpeed, string> = {
  normal: "正常",
  slow: "慢",
  xslow: "超慢",
};

export const DEFAULT_SPEED: MouthSpeed = "slow";

const SPEED_KEY = "french-reflex-mouth-speed";

export function loadMouthSpeed(): MouthSpeed {
  try {
    const saved = localStorage.getItem(SPEED_KEY);
    if (saved === "normal" || saved === "slow" || saved === "xslow") return saved;
  } catch {
    /* storage can be blocked */
  }
  return DEFAULT_SPEED;
}

export function saveMouthSpeed(speed: MouthSpeed): void {
  try {
    localStorage.setItem(SPEED_KEY, speed);
  } catch {
    /* ignore */
  }
}

export function phoneWeight(symbol: string): number {
  const phone = symbol.normalize("NFC");
  if (STOPS.has(phone)) return 0.85;
  if (VOWELS.has(phone)) return 1.15;
  return 1;
}

export function isVoiced(symbol: string): boolean {
  return !VOICELESS.has(symbol.normalize("NFC"));
}

/** Hold, then transition. 超慢 holds at least 1.1s on every sound. */
export function phoneTiming(symbol: string, speed: MouthSpeed): { hold: number; transition: number } {
  const weight = phoneWeight(symbol);
  if (speed === "xslow") return { hold: 1100, transition: 420 };
  if (speed === "slow") return { hold: Math.round(560 * weight), transition: Math.round(220 * weight) };
  return { hold: Math.round(270 * weight), transition: Math.round(110 * weight) };
}

export type PhoneSchedule = {
  holds: number[];
  transitions: number[];
  durations: number[];
  startsMs: number[];
  totalMs: number;
};

export function phoneSchedule(symbols: readonly string[], speed: MouthSpeed): PhoneSchedule {
  const holds: number[] = [];
  const transitions: number[] = [];
  const durations: number[] = [];
  const startsMs: number[] = [];
  let cursor = 0;
  for (const symbol of symbols) {
    const timing = phoneTiming(symbol, speed);
    startsMs.push(cursor);
    holds.push(timing.hold);
    transitions.push(timing.transition);
    const duration = timing.hold + timing.transition;
    durations.push(duration);
    cursor += duration;
  }
  return { holds, transitions, durations, startsMs, totalMs: cursor || 1 };
}

function smoothstep(amount: number): number {
  const t = Math.min(1, Math.max(0, amount));
  return t * t * (3 - 2 * t);
}

/**
 * Fractional phone index. The fraction stays at 0 while the pose is held,
 * then rises smoothly across the transition into the next pose.
 */
export function indexAtMs(elapsed: number, schedule: PhoneSchedule): number {
  if (!schedule.durations.length) return 0;
  const time = Math.max(0, elapsed);
  for (let i = 0; i < schedule.durations.length; i += 1) {
    const local = time - schedule.startsMs[i];
    if (local <= schedule.durations[i] || i === schedule.durations.length - 1) {
      const hold = schedule.holds[i];
      if (local <= hold) return i;
      const span = schedule.transitions[i] || 1;
      return i + smoothstep((local - hold) / span);
    }
  }
  return schedule.durations.length - 1;
}
