import { expect, test } from "vitest";
import { dueIds, fresh, isDone, know, learn, nextWord, review, rollover } from "./progress";

test("skipped words do not count and do not repeat", () => {
  const s = fresh("2026-01-01"), w = nextWord(s, "both")!, after = know(s, w);
  expect(after.today.ar).toBe(0);
  expect(nextWord(after, "both")!.id).not.toBe(w.id);
});
test("both mode needs 5 and 5, a single language needs 10", () => {
  let s = fresh("2026-01-02");
  for (let i = 0; i < 10; i++) s = learn(s, nextWord(s, "both")!, "both");
  expect([s.today.ar, s.today.en, isDone(s, "both")]).toEqual([5, 5, true]);
  let a = fresh("2026-01-02");
  for (let i = 0; i < 9; i++) a = learn(a, nextWord(a, "ar")!, "ar");
  expect(isDone(a, "ar")).toBe(false);
  expect(nextWord(a, "ar")!.lang).toBe("ar");
});
test("a learned word is never shown as new, and a finished day stays finished", () => {
  let s = fresh("2026-01-02");
  const w = nextWord(s, "both")!; s = learn(s, w, "both");
  expect(nextWord(s, "both")!.id).not.toBe(w.id);
  expect(learn(s, w, "both").today.ar).toBe(1);
  for (let i = 0; i < 9; i++) s = learn(s, nextWord(s, "both")!, "both");
  expect(isDone(s, "ar")).toBe(true);
});
test("only a later date resets the day", () => {
  const s = learn(fresh("2026-01-02"), nextWord(fresh("2026-01-02"), "both")!, "both");
  expect(rollover(s, "2026-01-01")).toBe(s);
  expect(rollover(s, "2026-01-03").today.ar).toBe(0);
});
test("learned words are due for review after 7 days, and reviews do not count", () => {
  const w = nextWord(fresh("2026-01-02"), "both")!;
  const s = learn(fresh("2026-01-02"), w, "both");
  expect(dueIds(rollover(s, "2026-01-08"))).toEqual([]);
  const later = rollover(s, "2026-01-09");
  expect(dueIds(later)).toEqual([w.id]);
  const again = review(later, w.id, true);
  expect(dueIds(again)).toEqual([]);
  expect(again.today).toEqual(later.today);
  expect(dueIds(rollover(review(later, w.id, false), "2026-01-10"))).toEqual([w.id]);
});
test("the start offset skips easier words", () => {
  const s = fresh("2026-01-02");
  const a = nextWord(s, "ar")!, b = nextWord(s, "ar", { ar: 500, en: 0 })!;
  expect(b.id).not.toBe(a.id);
  expect(b.lang).toBe("ar");
});
