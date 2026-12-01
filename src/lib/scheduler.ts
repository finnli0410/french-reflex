import { addDays, isYesterday } from "./dates";

/**
 * Leitner boxes. The box index is how well the phrase is known.
 * Intervals, in days, after a confident recall ("秒答"):
 *   new → 1 → 3 → 7 → 14 → 30.
 * Box 5 is ✨ mastered. A miss returns to box 0 and is due tomorrow
 * (the session also shows it again in the same round).
 * "有點想不起來" steps back one box and is due tomorrow, without a same-round replay.
 */
export const BOX_INTERVALS = [0, 1, 3, 7, 14, 30] as const;
export const MASTERED_BOX = 5;

export type Grade = "miss" | "hard" | "known";

export type CardState = {
  box: number;
  due: string;
  lapses: number;
  seen: number;
};

export function isMastered(state: CardState | undefined): boolean {
  return !!state && state.box >= MASTERED_BOX;
}

export function applyGrade(prev: CardState | undefined, grade: Grade, today: string): CardState {
  const box = prev?.box ?? 0;
  const seen = (prev?.seen ?? 0) + 1;
  const lapses = prev?.lapses ?? 0;

  if (grade === "miss") {
    return { box: 0, due: addDays(today, 1), lapses: lapses + 1, seen };
  }

  if (grade === "hard") {
    return {
      box: prev ? Math.max(0, box - 1) : 0,
      due: addDays(today, 1),
      lapses,
      seen,
    };
  }

  const nextBox = Math.min(MASTERED_BOX, box + 1);
  return {
    box: nextBox,
    due: addDays(today, BOX_INTERVALS[nextBox]),
    lapses,
    seen,
  };
}

export type RoundItem = { id: string; tab: string };

export type RoundPlan<T extends RoundItem> = {
  items: T[];
  reviewCount: number;
  newCount: number;
};

/**
 * Today's round: due reviews first (weaker boxes first), then unseen cards,
 * capped at `limit`. Future reviews and excluded tabs stay out.
 */
export function planRound<T extends RoundItem>(
  phrases: readonly T[],
  progress: Readonly<Record<string, CardState | undefined>>,
  options: { today: string; limit: number; tab?: string | null; excludeTabs?: readonly string[] },
): RoundPlan<T> {
  const excluded = new Set(options.excludeTabs ?? []);
  const pool = phrases.filter((phrase) => {
    if (excluded.has(phrase.tab)) return false;
    if (options.tab && phrase.tab !== options.tab) return false;
    return true;
  });

  const due: T[] = [];
  const fresh: T[] = [];
  for (const phrase of pool) {
    const state = progress[phrase.id];
    if (!state) fresh.push(phrase);
    else if (state.due <= options.today) due.push(phrase);
  }

  due.sort((a, b) => {
    const left = progress[a.id]!;
    const right = progress[b.id]!;
    if (left.box !== right.box) return left.box - right.box;
    return left.due.localeCompare(right.due);
  });

  const items: T[] = [];
  for (const phrase of due) {
    if (items.length >= options.limit) break;
    items.push(phrase);
  }
  const reviewCount = items.length;
  for (const phrase of fresh) {
    if (items.length >= options.limit) break;
    items.push(phrase);
  }

  return { items, reviewCount, newCount: items.length - reviewCount };
}

/** Insert a missed card a couple of places ahead, and only once per round. */
export function requeueMiss<T extends { id: string }>(
  upcoming: readonly T[],
  card: T,
  alreadyRequeued: ReadonlySet<string>,
): { upcoming: T[]; requeued: boolean } {
  if (alreadyRequeued.has(card.id)) {
    return { upcoming: upcoming.slice(), requeued: false };
  }
  const next = upcoming.slice();
  const at = Math.min(2, next.length);
  next.splice(at, 0, card);
  return { upcoming: next, requeued: true };
}

export function visibleStreak(streak: number, lastPracticeDate: string | null, today: string): number {
  if (!lastPracticeDate) return 0;
  if (lastPracticeDate === today || isYesterday(lastPracticeDate, today)) return streak;
  return 0;
}

export function nextStreak(streak: number, lastPracticeDate: string | null, today: string): number {
  if (lastPracticeDate === today) return Math.max(1, streak);
  if (lastPracticeDate && isYesterday(lastPracticeDate, today)) return streak + 1;
  return 1;
}
