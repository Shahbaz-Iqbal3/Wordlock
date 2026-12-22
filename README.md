# WordLock

Blocks the apps you choose until you learn 5 Arabic and 5 English words each day.

## Install
Download `wordlock-debug` from the latest Actions run, extract, install. Then App info > Allow restricted settings, and enable WordLock in Accessibility.

## Done
Multi-app blocking, language choice (Arabic, English or both), 3,475-word offline bank (1,846 Arabic, 1,629 English), 3-second pause before "I know", 7-day review, learned list.

## Not yet
SQLite (progress is in WebView localStorage), settings page for daily target, strict mode.

Not a device lock: it can be disabled in Settings or uninstalled.

## Word bank (src/words.json, built by scripts\/build_words.py)
- Arabic, 1,846 words: Quranic vocabulary after the 300 most frequent, easiest first. Forms and lemmas: Quranic Arabic Corpus (GPL), word meanings: quran.com word-by-word, verse text: Tanzil Uthmani (unmodified), verse translation: Pickthall (public domain). Via github.com/Aschimi/Quran and fawazahmed0/quran-api.
- English, 1,629 words (frequency rank 6,000 to 50,000): Princeton WordNet 3.1 definitions, examples and synonyms, ordered by hermitdave/FrequencyWords (CC BY-SA). Not hand-checked; report odd entries.
