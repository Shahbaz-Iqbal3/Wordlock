import data from "./words.json";
export type Lang = "ar" | "en";
export type Word = { id: string; lang: Lang; word: string; say?: string; meaning: string; example: string; gloss?: string; synonyms?: string };
export const WORDS = data as Word[];
export const BY_ID = new Map(WORDS.map(w => [w.id, w]));
