import { expect, test } from "vitest";
import { fresh, isDone, know, learn, nextWord, rollover } from "./progress";

test("skipped words do not count", () => {
  const s = fresh("2026-01-01"), w = nextWord(s)!;
  const after = know(s, w);
  expect(after.today.ar).toBe(0);
  expect(nextWord(after)!.id).not.toBe(w.id);
});
test("ten learned words finish the day, and only a later date resets", () => {
  let s = fresh("2026-01-02");
  for (let i = 0; i < 10; i++) s = learn(s, nextWord(s)!);
  expect(isDone(s)).toBe(true);
  expect(Object.keys(s.learned)).toHaveLength(10);
  expect(rollover(s, "2026-01-01")).toBe(s);
  expect(isDone(rollover(s, "2026-01-03"))).toBe(false);
});
