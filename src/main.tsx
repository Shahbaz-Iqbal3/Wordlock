import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "@fontsource/plus-jakarta-sans/latin-800.css";
import { BarChart3, BookOpen, Bookmark, CalendarCheck, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Crown, Flame, Globe, Home, Info, Keyboard, Lightbulb, Lock, Medal, NotebookText, PartyPopper, Play, RefreshCw, Rocket, Settings as Cog, Star, Timer, Trophy, Volume2 } from "lucide-react";
import { addDays, dueIds, fresh, isDone, know, learn, localDate, nextWord, review, rollover, setGoal, streak, TARGETS, type Mode, type State } from "./progress";
import AppIcon from "./AppIcon";
import { chime, confetti } from "./celebrate";
import { isNative, Native, type AppInfo, type Status } from "./native";
import { BY_ID, WORDS, type Lang, type Word } from "./words";
import "./style.css";

type Settings = { learnDelay: boolean; typeWord: boolean; lock: boolean; goal: number; start: { ar: number; en: number } };
const DEFAULTS: Settings = { learnDelay: false, typeWord: false, lock: true, goal: 10, start: { ar: 0, en: 0 } };
const loadSettings = (): Settings => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("settings") ?? "{}") }; } catch { return DEFAULTS; } };
const load = (): State => {
  try { const raw = localStorage.getItem("state"); if (raw) return rollover({ ...fresh(localDate()), ...JSON.parse(raw) }); } catch {}
  return fresh(localDate());
};
const loadMode = (): Mode => (["both", "ar", "en"].includes(localStorage.getItem("mode") ?? "") ? localStorage.getItem("mode") as Mode : "both");
const WAIT_MS = 3500;
const norm = (t: string) => t.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[\u0671\u0622\u0623\u0625]/g, "\u0627").trim().toLowerCase();
const dir = (w: Word) => (w.lang === "ar" ? "rtl" : "ltr");
let notify = (_m: string) => {};
// Uses the phone's own text-to-speech engine, which works offline. The WebView's version is unreliable.
const speak = (w: Word) => {
  const lang = w.lang === "ar" ? "ar" : "en";
  if (isNative) return void Native.speak({ text: w.word, lang }).catch((e: { message?: string }) => notify(e?.message || "Could not speak this word."));
  try { const u = new SpeechSynthesisUtterance(w.word); u.lang = w.lang === "ar" ? "ar-SA" : "en-US"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
};
const MODES: [Mode, string][] = [["ar", "Arabic"], ["both", "Both"], ["en", "English"]];
type Screen = "home" | "free" | "learn" | "done" | "review" | "practice" | "apps" | "settings" | "stats" | "history" | "ach";

const Defs = () => <svg width="0" height="0" style={{ position: "absolute" }}><defs>
  <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff7a93" /><stop offset="1" stopColor="#e8334f" /></linearGradient>
  <linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2fd49a" /><stop offset="1" stopColor="#079561" /></linearGradient>
  <linearGradient id="gy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd966" /><stop offset="1" stopColor="#f2a30f" /></linearGradient></defs></svg>;
const ShieldArt = ({ ok }: { ok?: boolean }) => <svg className="art" viewBox="0 0 64 64"><path d="M32 4 55 12v18c0 15-10 25-23 30C19 55 9 45 9 30V12Z" fill={ok ? "url(#gg)" : "url(#gr)"} />
  {ok ? <path d="M21 33l8 8 15-17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /> :
    <><rect x="22" y="29" width="20" height="16" rx="4" fill="#fff" /><path d="M26 29v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#fff" strokeWidth="4" /><circle cx="32" cy="37" r="2.5" fill="#e8334f" /></>}</svg>;
const TargetArt = () => <svg className="art" viewBox="0 0 64 64"><circle cx="30" cy="36" r="24" fill="url(#gr)" /><circle cx="30" cy="36" r="17" fill="#fff" /><circle cx="30" cy="36" r="11" fill="url(#gr)" /><circle cx="30" cy="36" r="5" fill="#fff" />
  <path d="M30 36 54 10" stroke="#3b5bdb" strokeWidth="4" strokeLinecap="round" /><path d="M48 6l10 0-4 10Z" fill="#3b5bdb" /></svg>;
const TrophyArt = () => <svg className="trophy" viewBox="0 0 96 96"><path d="M28 10h40v26c0 14-9 22-20 22S28 50 28 36Z" fill="url(#gy)" /><path d="M28 18H12c0 16 8 24 18 26M68 18h16c0 16-8 24-18 26" fill="none" stroke="url(#gy)" strokeWidth="6" />
  <rect x="42" y="56" width="12" height="14" fill="url(#gy)" /><rect x="30" y="70" width="36" height="10" rx="4" fill="url(#gy)" /><path d="M48 20l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z" fill="#fff6d8" /></svg>;
const UnlockArt = () => <svg className="unlock" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="#d4f5e6" /><circle cx="60" cy="60" r="44" fill="none" stroke="#5fdcab" strokeWidth="8" />
  <rect x="38" y="56" width="44" height="32" rx="8" fill="url(#gg)" /><path d="M46 56V44a14 14 0 0 1 27-5" fill="none" stroke="url(#gg)" strokeWidth="8" strokeLinecap="round" /><circle cx="60" cy="71" r="5" fill="#fff" /></svg>;
const Target2 = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>;
const Tile = ({ c, children }: { c: string; children: ReactNode }) => <span className={`tilei ${c}`}>{children}</span>;

const Ring = ({ value, max, size = 120, children }: { value: number; max: number; size?: number; children?: ReactNode }) => {
  const r = size / 2 - 10, c = 2 * Math.PI * r;
  return <div className="ring" style={{ width: size, height: size }}>
    <svg width={size} height={size}><circle cx={size / 2} cy={size / 2} r={r} className="rt" /><circle cx={size / 2} cy={size / 2} r={r} className="rv"
      strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value / max))} transform={`rotate(-90 ${size / 2} ${size / 2})`} /></svg>
    <div>{children}</div></div>;
};
const Toggle = ({ on, set, off }: { on: boolean; set: (v: boolean) => void; off?: boolean }) =>
  <button role="switch" aria-checked={on} disabled={off} className="sw" onClick={() => set(!on)}><i /></button>;

function App() {
  const [state, setState] = useState(load);
  const [mode, setMode] = useState(loadMode);
  const [settings, setSettings] = useState(loadSettings);
  setGoal(settings.goal);
  const [screen, setScreen] = useState<Screen>("home");
  const [list, setList] = useState<"all" | "wrong" | "marks">("all");
  const [status, setStatus] = useState<Status>({ enabled: false, blocked: [] });
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [wait, setWait] = useState(0);
  const [shown, setShown] = useState(false);
  const [typed, setTyped] = useState("");
  const [msg, setMsg] = useState("");
  const [free, setFree] = useState<Word | null>(null);
  const [freeShown, setFreeShown] = useState(false);
  const [plang, setPlang] = useState<Mode>("both");
  const canvas = useRef<HTMLCanvasElement>(null);
  notify = m => { setMsg(m); setTimeout(() => setMsg(""), 3500); };

  useEffect(() => {
    const refresh = () => { setState(s => rollover(s)); if (isNative) Native.getStatus().then(setStatus); };
    refresh();
    if (isNative) Native.getApps().then(r => setApps(r.apps));
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  const done = isDone(state, mode);
  const t = TARGETS[mode], goal = t.ar + t.en, total = done ? goal : Math.min(state.today.ar + state.today.en, goal);
  useEffect(() => {
    localStorage.setItem("state", JSON.stringify(state));
    localStorage.setItem("mode", mode);
    localStorage.setItem("settings", JSON.stringify(settings));
    if (isNative) { Native.setDone({ date: done ? state.date : "", count: total, goal }); Native.setEnabled({ enabled: settings.lock }); }
  }, [state, mode, done, settings, total, goal]);
  useEffect(() => { if (screen === "learn" && done) setScreen("done"); }, [screen, done]);
  useEffect(() => { if (screen !== "done") return; chime(); return canvas.current ? confetti(canvas.current) : undefined; }, [screen]);

  const word = nextWord(state, mode, settings.start);
  useEffect(() => {
    const end = Date.now() + WAIT_MS, tick = () => setWait(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    setTyped(""); tick(); const i = setInterval(tick, 250); return () => clearInterval(i);
  }, [word?.id]);

  const toggleApp = (id: string) => {
    const ids = status.blocked.includes(id) ? status.blocked.filter(x => x !== id) : [...status.blocked, id];
    setStatus({ ...status, blocked: ids }); Native.setBlocked({ ids });
  };
  const mark = (id: string) => setState(s => ({ ...s, bookmarks: s.bookmarks.includes(id) ? s.bookmarks.filter(x => x !== id) : [...s.bookmarks, id] }));
  const lookup = (ids: string[]) => ids.map(id => BY_ID.get(id)).filter(Boolean) as Word[];
  const learnedWords = lookup(Object.keys(state.learned)).reverse();
  const due = lookup(dueIds(state));
  const streakNow = streak(state), learnedCount = learnedWords.length;
  const week = Array.from({ length: 7 }, (_, i) => addDays(state.date, i - 6));
  const bestDay = Math.max(1, goal, ...week.map(d => state.days[d] ?? 0));
  const cycleGoal = () => setSettings(c => ({ ...c, goal: c.goal >= 30 ? 6 : c.goal + 2 }));
  const cycleLang = () => setMode(m => (m === "both" ? "ar" : m === "ar" ? "en" : "both"));
  const modeLabel = MODES.find(m => m[0] === mode)![1];

  // Free practice: random words you have already seen. It never counts toward the goal or changes review dates.
  const nextFree = (l: Mode = plang) => {
    const inLang = (w: Word) => l === "both" || w.lang === l;
    const seen = lookup([...Object.keys(state.learned), ...state.known]).filter(inLang);
    let pool = (seen.length ? seen : WORDS.filter(inLang)).filter(w => w.id !== free?.id);
    if (!pool.length) pool = WORDS.filter(inLang);
    setFree(pool[Math.floor(Math.random() * pool.length)] ?? null); setFreeShown(false);
  };
  const Pills = () => <nav className="pills">{([["home", BookOpen, "Words"], ["review", RefreshCw, "Review"], ["apps", Lock, "Apps"]] as const).map(([k, Ic, l]) =>
    <button key={k} aria-pressed={screen === k} onClick={() => setScreen(k)}><Ic size={19} />{l}</button>)}</nav>;
  const Bottom = () => <nav className="bottom">{([["home", Home, "Home"], ["stats", BarChart3, "Stats"], ["history", NotebookText, "History"], ["ach", Trophy, "Achievements"]] as const).map(([k, Ic, l]) =>
    <button key={k} aria-pressed={screen === k} onClick={() => setScreen(k)}><Ic size={26} />{l}</button>)}</nav>;
  const Top = ({ title, back = "home", right }: { title: string; back?: Screen; right?: ReactNode }) =>
    <div className="top"><button className="icon" aria-label="Back" onClick={() => setScreen(back)}><ChevronLeft size={28} /></button><b>{title}</b><span>{right}</span></div>;
  const WordRow = ({ w }: { w: Word }) => <li><b dir={dir(w)} lang={w.lang} className={w.lang === "ar" ? "ar" : ""}>{w.word}</b><span className="muted">{w.meaning.slice(0, 28)}</span>
    <button className="icon" aria-label="Pronounce" onClick={() => speak(w)}><Volume2 size={21} /></button>
    <button className="icon" aria-label="Bookmark" onClick={() => mark(w.id)}><Bookmark size={21} fill={state.bookmarks.includes(w.id) ? "currentColor" : "none"} /></button></li>;

  if (screen === "learn" && word) return <main className="learn"><Defs />{msg && <div className="toast" role="status">{msg}</div>}
    <Top title="Learn Vocabulary" right={<span className="chip">{total + 1 > goal ? goal : total + 1}/{goal}</span>} />
    <div className="bar"><i style={{ width: `${(total / goal) * 100}%` }} /></div>
    <section className="card tap" onClick={() => speak(word)} role="button" tabIndex={0} aria-label="Tap to hear the word" onKeyDown={e => e.key === "Enter" && speak(word)}>
      <div className="wordhead"><div><h1 dir={dir(word)} lang={word.lang}>{word.word}</h1>{word.say && <p className="muted">{word.say}</p>}</div>
        <button className="icon round" aria-label="Pronounce" onClick={e => { e.stopPropagation(); speak(word); }}><Volume2 size={21} /></button></div>
      <div className="meaning"><span className="bulb"><Lightbulb size={20} /></span><div><b>Meaning</b><p>{word.meaning}</p></div></div>
      {word.synonyms && <p className="muted">Similar: {word.synonyms}</p>}
      <p dir={dir(word)} className={word.lang === "ar" ? "ar" : "eg"}>{word.lang === "en" ? `“${word.example}”` : word.example}</p>
      {word.gloss && <p className="muted small">{word.gloss}</p>}
    </section>
    <h3>Do you know this word?</h3>
    {settings.typeWord && <input className="type" dir={dir(word)} lang={word.lang} value={typed} onChange={e => setTyped(e.target.value)}
      placeholder="Type the word to continue" autoCapitalize="none" autoCorrect="off" spellCheck={false} />}
    <footer>
      <button className="go" disabled={wait > 0} onClick={() => setState(s => know(rollover(s), word))}><Check size={20} strokeWidth={3} /> I Know{wait ? ` (${wait})` : ""}</button>
      <button className="soft" disabled={(settings.learnDelay && wait > 0) || (settings.typeWord && norm(typed) !== norm(word.word))}
        onClick={() => setState(s => learn(rollover(s), word, mode))}><RefreshCw size={18} /> I Learned{settings.learnDelay && wait ? ` (${wait})` : ""}</button>
    </footer>
    <div className="tip"><Star size={26} fill="#f5b50a" color="#f5b50a" /><div><b>Tip:</b><br />Try to remember this word for later use.</div></div>
  </main>;

  if (screen === "free") return <main className="learn"><Defs />{msg && <div className="toast" role="status">{msg}</div>}
    <Top title="Free Practice" right={<span className="chip">No limit</span>} />
    <div className="seg">{MODES.map(([m, l]) => <button key={m} aria-pressed={plang === m} onClick={() => { setPlang(m); nextFree(m); }}>{l}</button>)}</div>
    {free && <section className="card tap" onClick={() => speak(free)} role="button" tabIndex={0} aria-label="Tap to hear the word" onKeyDown={e => e.key === "Enter" && speak(free)}>
      <div className="wordhead"><div><h1 dir={dir(free)} lang={free.lang}>{free.word}</h1>{free.say && <p className="muted">{free.say}</p>}</div>
        <button className="icon round" aria-label="Pronounce" onClick={e => { e.stopPropagation(); speak(free); }}><Volume2 size={21} /></button></div>
      {freeShown ? <><div className="meaning"><span className="bulb"><Lightbulb size={20} /></span><div><b>Meaning</b><p>{free.meaning}</p></div></div>
        <p dir={dir(free)} className={free.lang === "ar" ? "ar" : "eg"}>{free.lang === "en" ? `“${free.example}”` : free.example}</p></> : <p className="muted">Try to recall the meaning first.</p>}
    </section>}
    <footer>{freeShown ? <button className="go" onClick={() => nextFree()}>Next word <ChevronRight size={20} /></button> : <button className="go" onClick={() => setFreeShown(true)}>Show meaning</button>}</footer>
    <p className="muted mid small">Practice as much as you like. It doesn’t change today’s goal.</p>
  </main>;

  if (screen === "done") return <main className="center"><Defs /><canvas ref={canvas} className="confetti" />
    <div className="party"><PartyPopper size={44} color="#f08a24" /></div><UnlockArt />
    <h1 className="big">Great Job!</h1><p><b>You learned all {goal} words today.</b></p>
    <div className="card row"><span className="tick"><Check size={26} strokeWidth={3.5} /></span><div><b>Apps Unlocked</b><p className="muted">You can now use your selected apps.</p></div></div>
    <button className="go wide" onClick={() => setScreen("home")}><Home size={20} /> Back to Home</button>
    <button className="link" onClick={() => setScreen("stats")}>View Details →</button>
  </main>;

  if (screen === "practice") return <main className="learn">
    <Top title="Review" back="review" right={<span className="chip">{due.length} due</span>} />
    {due.length ? <>
      <section className="card tap" onClick={() => speak(due[0])} role="button" tabIndex={0} aria-label="Tap to hear the word" onKeyDown={e => e.key === "Enter" && speak(due[0])}><div className="wordhead"><h1 dir={dir(due[0])} lang={due[0].lang}>{due[0].word}</h1><button className="icon round" onClick={e => { e.stopPropagation(); speak(due[0]); }}><Volume2 size={21} /></button></div>
        {shown ? <div className="meaning"><span className="bulb"><Lightbulb size={20} /></span><div><b>Meaning</b><p>{due[0].meaning}</p></div></div> : <p className="muted">Try to recall the meaning.</p>}</section>
      <footer>{shown ? <>
        <button className="soft" onClick={() => { setState(s => review(s, due[0].id, false)); setShown(false); }}>Again tomorrow</button>
        <button className="go" onClick={() => { setState(s => review(s, due[0].id, true)); setShown(false); }}>Remembered</button></> :
        <button className="go" onClick={() => setShown(true)}>Show meaning</button>}</footer>
    </> : <section className="card center2"><CheckCircle2 size={72} color="#0fa56e" /><h3>Nothing due. Words come back after 7 days.</h3></section>}
  </main>;

  const shownList = list === "all" ? learnedWords : list === "wrong" ? lookup(state.wrong) : lookup(state.bookmarks);
  return <main>
    <Defs />
    {msg && <div className="toast" role="status">{msg}</div>}
    {(screen === "home" || screen === "review" || screen === "apps" || screen === "settings") && <>
      <header><AppIcon width={56} height={56} className="logo" /><div><b>Word<em>Lock</em></b><p className="muted">Learn • Unlock • Grow</p></div>
        <button className="icon round" aria-label="Settings" onClick={() => setScreen("settings")}><Cog size={22} color="#3b4a6b" /></button></header>
      <Pills />
      {!status.enabled && isNative && <button className="warn" onClick={() => Native.openAccessibilitySettings()}>Blocking is off. Turn on WordLock in Accessibility settings.</button>}
    </>}

    {screen === "home" && <>
      <section className="card goal">
        <div><h2>Learn {goal} Words Today</h2><p className="muted">Build your vocabulary and unlock your apps</p>
          <span className="chip"><CalendarDays size={16} /> {modeLabel}</span></div>
        <Ring value={total} max={goal}><BookOpen size={22} color="#0fa56e" fill="#bff0d9" /><b className={`rn${String(total).length + String(goal).length > 3 ? " sm" : ""}`}>{total} / {goal}</b><small>Words</small></Ring>
        <button className="go wide" disabled={done} onClick={() => setScreen("learn")}>{done ? <><Check size={20} strokeWidth={3} /> Completed today</> : <><Play size={20} fill="#fff" /> Start Learning<ChevronRight size={22} className="end" /></>}</button>
      </section>
      <button className="soft wide practice" onClick={() => { nextFree(); setScreen("free"); }}><RefreshCw size={18} /> Practice anytime</button>
      <section className={`card row ${done ? "ok" : "lock"}`}><ShieldArt ok={done} />
        <div><b>{done ? "Apps Unlocked" : "Apps Locked"}</b><p className="muted">{done ? "Your selected apps are open until tomorrow." : `Complete today’s ${goal} words to unlock your apps`}</p></div></section>
      <section className="card row banner"><TargetArt /><div><b>Small Steps. Big Progress.</b><p className="muted">Learn {goal} words today, unlock your freedom!</p></div></section>
    </>}

    {screen === "review" && <>
      <div className="seg">{([["all", "All Words"], ["wrong", "Wrong"], ["marks", "Bookmarks"]] as const).map(([k, l]) => <button key={k} aria-pressed={list === k} onClick={() => setList(k)}>{l}</button>)}</div>
      <ul className="card">{shownList.length ? shownList.slice(0, 60).map(w => <WordRow key={w.id} w={w} />) : <li className="muted">Nothing here yet.</li>}</ul>
      <button className="go compact" onClick={() => { setShown(false); setScreen("practice"); }}><RefreshCw size={18} /> Start Review {due.length ? `(${due.length} due)` : ""}</button>
    </>}

    {screen === "apps" && <><h3>Blocked apps</h3>{!done && status.blocked.length > 0 && <p className="muted lockn"><Lock size={16} /> Blocked apps are locked until you finish today’s words. You can still add more.</p>}<ul className="card">{apps.map(a => <li key={a.id}><label><input type="checkbox" checked={status.blocked.includes(a.id)}
      disabled={!done && status.blocked.includes(a.id)} onChange={() => toggleApp(a.id)} />{a.name}</label></li>)}</ul></>}

    {screen === "settings" && <ul className="card settings">
      <li onClick={() => done && cycleGoal()} className={done ? "" : "off"}><Tile c="rd"><Target2 /></Tile><div><b>Daily Goal</b><p className="muted">{done ? `${goal} Words per Day` : "Locked until you finish today’s words"}</p></div><ChevronRight size={20} /></li>
      <li onClick={() => done && cycleLang()} className={done ? "" : "off"}><Tile c="bl"><Globe size={22} /></Tile><div><b>Learning language</b><p className="muted">{done ? "Tap to change" : "Locked until you finish today’s words"}</p></div><em>{modeLabel}</em></li>
      <li><Tile c="bl"><Lock size={22} /></Tile><div><b>App Lock</b><p className="muted">Lock selected apps until you finish today’s goal</p></div><Toggle on={settings.lock} off={!done && settings.lock} set={v => setSettings({ ...settings, lock: v })} /></li>
      <li><Tile c="gr"><Timer size={22} /></Tile><div><b>Pause “I Learned”</b><p className="muted">Wait 3.5 seconds on each word</p></div><Toggle on={settings.learnDelay} set={v => setSettings({ ...settings, learnDelay: v })} /></li>
      <li><Tile c="gr"><Keyboard size={22} /></Tile><div><b>Type the word</b><p className="muted">Type it before “I Learned” unlocks</p></div><Toggle on={settings.typeWord} set={v => setSettings({ ...settings, typeWord: v })} /></li>
      {(["ar", "en"] as Lang[]).map(l => <li key={l}><label className="col"><b>{l === "ar" ? "Arabic" : "English"} start at word {settings.start[l] + 1}</b>
        <input type="range" min={0} max={WORDS.filter(w => w.lang === l).length - 100} step={50} value={settings.start[l]}
          onChange={e => setSettings({ ...settings, start: { ...settings.start, [l]: +e.target.value } })} /></label></li>)}
      <li><Tile c="bl"><Info size={22} /></Tile><div><b>About WordLock</b><p className="muted">Version 0.3 · P2S Agency</p></div></li>
    </ul>}

    {screen === "stats" && <>
      <Top title="Stats" />
      <section className="card two"><div><Flame size={28} color="#f2641a" fill="#ffb347" /><b>{streakNow} Days</b><small>Current Streak</small></div><div><CalendarCheck size={28} color="#2f6bdc" /><b>{state.finished.length} Days</b><small>Total Days</small></div></section>
      <section className="card row"><Ring value={total} max={goal} size={110}><b>{Math.round((total / goal) * 100)}%</b></Ring>
        <div><small>Your Progress</small><h2 className="sm2">{total} / {goal}</h2><small>Words Today</small></div></section>
      <h3>Your Journey <small className="muted">Last 7 Days</small></h3>
      <section className="card weekbars">{week.map(d => { const n = state.days[d] ?? 0; return <div key={d}><span>{n >= goal ? <Check size={16} strokeWidth={3.5} /> : null}</span>
        <i style={{ height: `${Math.max(6, (n / bestDay) * 100)}px` }} /><small>{new Date(d + "T12:00:00").toLocaleDateString("en", { weekday: "short" })}</small></div>; })}</section>
      <section className="card row tip"><Star size={30} fill="#f5b50a" color="#f5b50a" /><div><b>Keep going!</b><p className="muted">You’re doing great!</p></div></section>
    </>}

    {screen === "history" && <><Top title="History" /><p className="muted">{learnedCount} words learned</p>
      <ul className="card">{learnedWords.slice(0, 200).map(w => <WordRow key={w.id} w={w} />)}</ul></>}

    {screen === "ach" && <>
      <Top title="Achievements" />
      <TrophyArt /><h2 className="mid">Your Achievements</h2><p className="muted mid">Build a learning habit and unlock more!</p>
      <div className="badges">{([[Flame, "3 Day Streak", streakNow >= 3, "#f2641a"], [CalendarDays, "7 Day Streak", streakNow >= 7, "#4a63d8"], [Star, "14 Day Streak", streakNow >= 14, "#e8a10c"],
        [Crown, "30 Day Streak", streakNow >= 30, "#e8a10c"], [BookOpen, "100 Words Learned", learnedCount >= 100, "#2f9e8f"], [Medal, "Top Learner", learnedCount >= 500, "#e07a1f"]] as const).map(([Ic, l, on, c]) =>
        <div key={l} className={on ? "on" : ""}><span><Ic size={34} color={c} fill={on ? c + "33" : "none"} /></span><small>{l}</small></div>)}</div>
      <section className="card row tip"><Rocket size={30} color="#5b5fd6" /><div><b>You’re on the right track!</b><p className="muted">Keep learning every day.</p></div></section>
    </>}
    {(screen === "home" || screen === "stats" || screen === "history" || screen === "ach") && <Bottom />}
  </main>;
}
createRoot(document.getElementById("root")!).render(<App />);
