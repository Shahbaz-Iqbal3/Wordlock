export type Lang = "ar" | "en";
export type Word = { id: string; lang: Lang; word: string; say?: string; meaning: string; example: string; gloss?: string };
const ar = (s: string): Word => { const [word, say, meaning, example, gloss] = s.split("|"); return { id: "ar:" + word, lang: "ar", word, say, meaning, example, gloss }; };
const en = (s: string): Word => { const [word, meaning, example] = s.split("|"); return { id: "en:" + word, lang: "en", word, meaning, example }; };
export const WORDS: Word[] = [
  ...[
    "كِتَابٌ|kitāb|book|هَذَا كِتَابٌ جَدِيدٌ|This is a new book.",
    "قَلَمٌ|qalam|pen|القَلَمُ عَلَى المَكْتَبِ|The pen is on the desk.",
    "بَيْتٌ|bayt|house|البَيْتُ كَبِيرٌ|The house is big.",
    "مَاءٌ|māʾ|water|المَاءُ بَارِدٌ|The water is cold.",
    "شَمْسٌ|shams|sun|الشَّمْسُ مُشْرِقَةٌ|The sun is shining.",
    "قَمَرٌ|qamar|moon|القَمَرُ جَمِيلٌ|The moon is beautiful.",
    "بَابٌ|bāb|door|البَابُ مَفْتُوحٌ|The door is open.",
    "طَالِبٌ|ṭālib|student|الطَّالِبُ مُجْتَهِدٌ|The student is hardworking.",
    "مَدْرَسَةٌ|madrasa|school|المَدْرَسَةُ قَرِيبَةٌ|The school is near.",
    "صَدِيقٌ|ṣadīq|friend|هُوَ صَدِيقِي|He is my friend.",
    "طَرِيقٌ|ṭarīq|road|الطَّرِيقُ طَوِيلٌ|The road is long.",
    "نَافِذَةٌ|nāfidha|window|النَّافِذَةُ صَغِيرَةٌ|The window is small."
  ].map(ar),
  ...[
    "diligent|showing steady, careful effort|She is diligent in her studies.",
    "candid|honest and direct|He gave a candid answer.",
    "brief|lasting a short time|We had a brief meeting.",
    "scarce|not enough of something|Water is scarce in the desert.",
    "humble|not proud|He stayed humble after winning.",
    "vivid|bright and clear|I have a vivid memory of that day.",
    "reluctant|not willing|She was reluctant to leave.",
    "sincere|truly meaning it|Please accept my sincere thanks.",
    "abundant|more than enough|The farm had abundant crops.",
    "resilient|able to recover quickly|Children are often resilient.",
    "concise|short and clear|Write a concise summary.",
    "tedious|boring and slow|Copying the list was tedious."
  ].map(en),
];
