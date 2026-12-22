import { WORDS, type Lang, type Word } from "./words";
export type Mode = "both" | "ar" | "en";
export const TARGETS: Record<Mode, Record<Lang, number>> = { both: { ar: 5, en: 5 }, ar: { ar: 10, en: 0 }, en: { ar: 0, en: 10 } };
export function setGoal(n: number) {
  const h = Math.ceil(n / 2);
  TARGETS.both = { ar: h, en: n - h }; TARGETS.ar = { ar: n, en: 0 }; TARGETS.en = { ar: 0, en: n };
}
export const REVIEW_DAYS = 7;
// learned maps word id to the day it was last learned or reviewed
export type State = { date: string; done: boolean; today: Record<Lang, number>; learned: Record<string, string>; known: string[]; skipped: string[]; days: Record<string, number>; finished: string[]; wrong: string[]; bookmarks: string[] };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const localDate = (d = new Date()) => iso(d);
const dayNumber = (s: string) => Date.parse(s + "T00:00:00Z") / 864e5;
export const addDays = (s: string, n: number) => iso(new Date((dayNumber(s) + n) * 864e5 + new Date().getTimezoneOffset() * 6e4));

export const fresh = (date: string, old?: State): State =>
  ({ date, done: false, today: { ar: 0, en: 0 }, learned: old?.learned ?? {}, known: old?.known ?? [], skipped: [], days: old?.days ?? {}, finished: old?.finished ?? [], wrong: old?.wrong ?? [], bookmarks: old?.bookmarks ?? [] });

// Only a later date starts a new challenge, so moving the clock or timezone back does not.
export const rollover = (s: State, date = localDate()) => (date > s.date ? fresh(date, s) : s);

const met = (s: State, m: Mode) => s.today.ar >= TARGETS[m].ar && s.today.en >= TARGETS[m].en;
// Once finished, the day stays finished even if the language mode changes later.
export const isDone = (s: State, m: Mode) => s.done || met(s, m);

export type Offsets = Record<Lang, number>;
// Words are stored easiest first; the offset lets you start further along each list.
export function nextWord(s: State, m: Mode, off: Offsets = { ar: 0, en: 0 }): Word | undefined {
  if (isDone(s, m)) return;
  const lang: Lang = s.today.ar < TARGETS[m].ar ? "ar" : "en";
  const list = WORDS.filter(w => w.lang === lang), open = list.filter(w => !s.learned[w.id]);
  const pool = list.slice(off[lang]).filter(w => !s.learned[w.id]);
  // Unseen words first. Known or skipped ones only come back if the bank runs out.
  return pool.find(w => !s.known.includes(w.id) && !s.skipped.includes(w.id)) ?? pool[0] ?? open[0];
}

export const know = (s: State, w: Word): State =>
  ({ ...s, known: [...new Set([...s.known, w.id])], skipped: [...s.skipped, w.id] });

export function learn(s: State, w: Word, m: Mode): State {
  if (s.learned[w.id]) return s;
  const next = { ...s, today: { ...s.today, [w.lang]: s.today[w.lang] + 1 }, learned: { ...s.learned, [w.id]: s.date }, days: { ...s.days, [s.date]: (s.days[s.date] ?? 0) + 1 } };
  const done = met(next, m) || s.done;
  return { ...next, done, finished: done && !s.finished.includes(s.date) ? [...s.finished, s.date] : s.finished };
}

export const dueIds = (s: State) =>
  Object.keys(s.learned).filter(id => dayNumber(s.date) - dayNumber(s.learned[id]) >= REVIEW_DAYS).sort((a, b) => s.learned[a].localeCompare(s.learned[b]));

// Reviews never count toward today's goal. A miss comes back tomorrow.
export const review = (s: State, id: string, remembered: boolean): State =>
  ({ ...s, wrong: remembered ? s.wrong.filter(x => x !== id) : [...new Set([...s.wrong, id])], learned: { ...s.learned, [id]: remembered ? s.date : addDays(s.date, 1 - REVIEW_DAYS) } });

// Consecutive finished days, counting back from today (or yesterday if today is not finished yet).
export function streak(s: State): number {
  let d = s.finished.includes(s.date) ? s.date : addDays(s.date, -1), n = 0;
  while (s.finished.includes(d)) { n++; d = addDays(d, -1); }
  return n;
}
