# WordLock

Blocks the apps you choose until you learn 5 Arabic and 5 English words each day.

## Install
Download `wordlock-debug` from the latest Actions run, extract, install. Then App info > Allow restricted settings, and enable WordLock in Accessibility.

## Done
Multi-app blocking, language choice (Arabic, English or both), 2,000-word offline bank, 3-second pause before "I know", 7-day review, learned list.

## Not yet
SQLite (progress is in WebView localStorage), settings page for daily target, strict mode.

Not a device lock: it can be disabled in Settings or uninstalled.

## Word bank (src/words.json, built by scripts\/build_words.py)
- Arabic, 1,000 words: Quranic vocabulary, most frequent first. Forms and lemmas: Quranic Arabic Corpus (GPL), word meanings: quran.com word-by-word, verse text: Tanzil Uthmani (unmodified), verse translation: Pickthall (public domain). Via github.com/Aschimi/Quran and fawazahmed0/quran-api.
- English, 1,000 words: Princeton WordNet 3.1 definitions, examples and synonyms, ordered by hermitdave/FrequencyWords (CC BY-SA). Not hand-checked; report odd entries.
