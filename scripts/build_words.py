"""Builds src/words.json. Usage: python3 build_words.py <Aschimi data/raw> <wordnet dict> <en_50k.txt> <pickthall.json>"""
import collections, glob, json, re, sys
raw, wn, freq, pick = sys.argv[1:]

# Arabic: Quranic vocabulary, most frequent lemmas first
segs = collections.defaultdict(list)
for line in open(f"{raw}/words/quran-morphology.txt", encoding="utf8"):
    loc, _, pos, feat = line.rstrip("\n").split("\t")
    s, a, w, _ = loc.split(":"); segs[(int(s), int(a), int(w))].append((pos, feat.split("|")))
words = {}
for f in glob.glob(f"{raw}/words/quran-com/*.json"):
    for v in json.load(open(f, encoding="utf8"))["verses"]:
        s, a = map(int, v["verse_key"].split(":"))
        for w in v["words"]:
            if w["char_type_name"] == "word": words[(s, a, w["position"])] = w
ayah = {(int(s), int(a)): t for s, a, t in (l.strip().split("|") for l in open(f"{raw}/tanzil-uthmani.txt", encoding="utf8") if l[:1].isdigit())}
tr = {(x["chapter"], x["verse"]): x["text"] for x in json.load(open(pick))["quran"]}
count, clean, where = collections.Counter(), {}, collections.defaultdict(list)
for loc in sorted(segs):
    stems = [(p, f) for p, f in segs[loc] if "PREF" not in f and "SUFF" not in f]
    if len(stems) != 1 or stems[0][0] not in "NV" or {"PN", "PRON", "REL", "DEM", "COND"} & set(stems[0][1]): continue
    lem = next((x[4:] for x in stems[0][1] if x.startswith("LEM:")), None)
    if not lem: continue
    count[lem] += 1
    if all("SUFF" not in f and ("PREF" not in f or "DET" in f) for _, f in segs[loc]): where[lem].append(loc)
MAXW = 14
ar = []
for lem, _ in count.most_common()[300:]:  # skip the 300 most frequent, which a Quran reader already knows
    # word form, meaning and example all come from one verse, so they match
    ex = [l for l in where[lem] if l[1] > 1 and l in words and 4 <= len(ayah[l[:2]].split()) <= MAXW]
    if not ex: continue
    loc = min(ex, key=lambda l: len(ayah[l[:2]])); k = loc[:2]; w = words[loc]
    ar.append({"id": "ar:" + lem, "lang": "ar", "word": re.sub("[\u06D6-\u06DC\u06E2\u06ED]", "", w["text_uthmani"]).strip(), "say": w["transliteration"]["text"],
               "meaning": w["translation"]["text"], "example": ayah[k], "gloss": f"{tr[k]} (Quran {k[0]}:{k[1]})"})
    if len(ar) == 2000: break

# English: WordNet words that have an example and synonyms, common but not basic
rank = {l.split()[0]: i for i, l in enumerate(open(freq, encoding="utf8"))}
bad = re.compile(r"sex|erotic|genital|breast|penis|vagin|prostit|rape|suicid|kill|murder|drug|liquor|drunk|alcohol|beer|wine|gambl|god|church|christ|jew|muslim|negro|vulgar|slang|obscen|naked|nude", re.I)
found = {}
for pos in ("adj", "verb", "noun"):
    data = {l[:8]: l for l in open(f"{wn}/data.{pos}") if l[0].isdigit()}
    for l in open(f"{wn}/index.{pos}"):
        if l.startswith(" "): continue
        p = l.split(); w = p[0]
        if w in found or not w.isalpha() or len(w) < 5 or not 6000 <= rank.get(w, 10**6) < 50000: continue
        head, _, gloss = data[p[-int(p[2])]].partition("|")
        h = head.split(); syn = [re.sub(r"\(.*?\)", "", x).replace("_", " ") for x in h[4:4 + 2 * int(h[3], 16):2]]
        if w not in syn: continue  # skips proper nouns
        syn = [x for x in syn if x != w and rank.get(x, 10**6) < 100000][:3]
        if pos == "adj" and w.endswith(("ed", "ing")): continue
        ex = next((e for e in re.findall(r'"([^"]+)"', gloss) if re.search(rf"\b{w}", e, re.I)), None)
        meaning = gloss.split(';')[0].strip()
        if not ex or not syn or bad.search(f"{w} {meaning} {ex} {syn}"): continue
        found[w] = (head[:8] + pos, {"id": "en:" + w, "lang": "en", "word": w, "meaning": meaning, "example": ex, "synonyms": ", ".join(syn)})
en, seen = [], set()
for w in sorted(found, key=rank.get):
    key, entry = found[w]
    if key not in seen: seen.add(key); en.append(entry)
    if len(en) == 2000: break
json.dump(ar + en, open("src/words.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(len(ar), len(en))
