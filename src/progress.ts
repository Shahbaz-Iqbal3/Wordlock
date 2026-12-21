import { WORDS, type Lang, type Word } from "./words";
export const TARGET: Record<Lang, number> = { ar: 5, en: 5 };
export type State = { date: string; today: Record<Lang, number>; learned: Record<string, string>; known: string[]; skipped: string[] };

export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const fresh = (date: string, old?: State): State =>
  ({ date, today: { ar: 0, en: 0 }, learned: old?.learned ?? {}, known: old?.known ?? [], skipped: [] });

// Only a later date starts a new challenge, so moving the clock or timezone back does not.
export const rollover = (s: State, date = localDate()) => (date > s.date ? fresh(date, s) : s);

export const isDone = (s: State) => s.today.ar >= TARGET.ar && s.today.en >= TARGET.en;

export function nextWord(s: State): Word | undefined {
  const lang: Lang = s.today.ar < TARGET.ar ? "ar" : "en";
  if (isDone(s)) return;
  const open = WORDS.filter(w => w.lang === lang && !s.learned[w.id]);
  // Unseen first. If they run out, repeat skipped or known words so nobody gets stuck.
  return open.find(w => !s.known.includes(w.id) && !s.skipped.includes(w.id))
    ?? open.sort((a, b) => s.skipped.lastIndexOf(a.id) - s.skipped.lastIndexOf(b.id))[0]
    ?? WORDS.find(w => w.lang === lang);
}

export const know = (s: State, w: Word): State =>
  ({ ...s, known: [...new Set([...s.known, w.id])], skipped: [...s.skipped, w.id] });

export const learn = (s: State, w: Word): State =>
  ({ ...s, today: { ...s.today, [w.lang]: s.today[w.lang] + 1 }, learned: { ...s.learned, [w.id]: s.date } });
