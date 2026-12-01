import { describe, expect, it } from "vitest";
import { addDays } from "../src/lib/dates";
import {
  applyGrade,
  isMastered,
  nextStreak,
  planRound,
  requeueMiss,
  visibleStreak,
} from "../src/lib/scheduler";

const today = "2026-12-01";

describe("scheduler", () => {
  it("promotes known cards through 1, 3, 7, 14, 30 days", () => {
    let state = undefined as ReturnType<typeof applyGrade> | undefined;
    const steps = [
      { box: 1, days: 1 },
      { box: 2, days: 3 },
      { box: 3, days: 7 },
      { box: 4, days: 14 },
      { box: 5, days: 30 },
    ];
    for (const step of steps) {
      state = applyGrade(state, "known", today);
      expect(state.box).toBe(step.box);
      expect(state.due).toBe(addDays(today, step.days));
    }
    expect(isMastered(state)).toBe(true);
    state = applyGrade(state, "known", today);
    expect(state.box).toBe(5);
    expect(state.due).toBe(addDays(today, 30));
  });

  it("brings a miss back tomorrow at box 0", () => {
    const missed = applyGrade({ box: 3, due: today, lapses: 0, seen: 3 }, "miss", today);
    expect(missed.box).toBe(0);
    expect(missed.due).toBe("2026-12-02");
    expect(missed.lapses).toBe(1);
  });

  it("does not promote a hesitant card", () => {
    const hard = applyGrade({ box: 3, due: today, lapses: 0, seen: 2 }, "hard", today);
    expect(hard.box).toBe(2);
    expect(hard.due).toBe(addDays(today, 1));
  });

  it("orders due reviews before new cards and skips the swear tab", () => {
    const phrases = [
      { id: "new", tab: "日常" },
      { id: "due", tab: "日常" },
      { id: "later", tab: "日常" },
      { id: "swear", tab: "髒話" },
    ];
    const progress = {
      due: { box: 1, due: today, lapses: 0, seen: 1 },
      later: { box: 2, due: "2026-12-20", lapses: 0, seen: 2 },
      swear: { box: 0, due: today, lapses: 1, seen: 1 },
    };
    const plan = planRound(phrases, progress, {
      today,
      limit: 10,
      excludeTabs: ["髒話"],
    });
    expect(plan.items.map((item) => item.id)).toEqual(["due", "new"]);
    expect(plan.reviewCount).toBe(1);
    expect(plan.newCount).toBe(1);
  });

  it("requeues a miss once, two cards ahead", () => {
    const upcoming = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const first = requeueMiss(upcoming, { id: "missed" }, new Set());
    expect(first.requeued).toBe(true);
    expect(first.upcoming.map((item) => item.id)).toEqual(["a", "b", "missed", "c"]);
    const second = requeueMiss(first.upcoming, { id: "missed" }, new Set(["missed"]));
    expect(second.requeued).toBe(false);
  });

  it("updates the streak from yesterday, today, or a gap", () => {
    expect(nextStreak(3, "2026-11-30", today)).toBe(4);
    expect(nextStreak(3, today, today)).toBe(3);
    expect(nextStreak(3, "2026-11-01", today)).toBe(1);
    expect(visibleStreak(4, "2026-11-30", today)).toBe(4);
    expect(visibleStreak(4, "2026-11-01", today)).toBe(0);
  });
});
