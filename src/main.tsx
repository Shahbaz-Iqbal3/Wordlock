import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import { addDays, dueIds, fresh, isDone, know, learn, localDate, nextWord, review, rollover, setGoal, streak, TARGETS, type Mode, type State } from "./progress";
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
const speak = (w: Word) => { try { const u = new SpeechSynthesisUtterance(w.word); u.lang = w.lang === "ar" ? "ar-SA" : "en-US"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} };
const MODES: [Mode, string][] = [["ar", "Arabic"], ["both", "Both"], ["en", "English"]];
type Screen = "home" | "learn" | "done" | "review" | "practice" | "apps" | "settings" | "stats" | "history" | "ach";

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

  const Pills = () => <nav className="pills">{([["home", "📖", "Words"], ["review", "🔄", "Review"], ["apps", "🔒", "Apps"], ["settings", "⚙️", "Settings"]] as const).map(([k, i, l]) =>
    <button key={k} aria-pressed={screen === k} onClick={() => setScreen(k)}><span>{i}</span>{l}</button>)}</nav>;
  const Bottom = () => <nav className="bottom">{([["home", "🏠", "Home"], ["stats", "📊", "Stats"], ["history", "📚", "History"], ["ach", "🏆", "Achievements"]] as const).map(([k, i, l]) =>
    <button key={k} aria-pressed={screen === k} onClick={() => setScreen(k)}><span>{i}</span>{l}</button>)}</nav>;
  const Top = ({ title, back = "home", right }: { title: string; back?: Screen; right?: ReactNode }) =>
    <div className="top"><button className="icon" aria-label="Back" onClick={() => setScreen(back)}>‹</button><b>{title}</b><span>{right}</span></div>;
  const WordRow = ({ w }: { w: Word }) => <li><b dir={dir(w)} lang={w.lang} className={w.lang === "ar" ? "ar" : ""}>{w.word}</b><span className="muted">{w.meaning.slice(0, 28)}</span>
    <button className="icon" aria-label="Pronounce" onClick={() => speak(w)}>🔊</button>
    <button className="icon" aria-label="Bookmark" onClick={() => mark(w.id)}>{state.bookmarks.includes(w.id) ? "🔖" : "🏷️"}</button></li>;

  if (screen === "learn" && word) return <main className="learn">
    <Top title="Learn Vocabulary" right={<span className="chip">{total + 1 > goal ? goal : total + 1}/{goal}</span>} />
    <div className="bar"><i style={{ width: `${(total / goal) * 100}%` }} /></div>
    <section className="card">
      <div className="wordhead"><div><h1 dir={dir(word)} lang={word.lang}>{word.word}</h1>{word.say && <p className="muted">{word.say}</p>}</div>
        <button className="icon round" aria-label="Pronounce" onClick={() => speak(word)}>🔊</button></div>
      <div className="meaning"><span>💡</span><div><b>Meaning</b><p>{word.meaning}</p></div></div>
      {word.synonyms && <p className="muted">Similar: {word.synonyms}</p>}
      <p dir={dir(word)} className={word.lang === "ar" ? "ar" : "eg"}>{word.lang === "en" ? `“${word.example}”` : word.example}</p>
      {word.gloss && <p className="muted small">{word.gloss}</p>}
    </section>
    <h3>Do you know this word?</h3>
    {settings.typeWord && <input className="type" dir={dir(word)} lang={word.lang} value={typed} onChange={e => setTyped(e.target.value)}
      placeholder="Type the word to continue" autoCapitalize="none" autoCorrect="off" spellCheck={false} />}
    <footer>
      <button className="go" disabled={wait > 0} onClick={() => setState(s => know(rollover(s), word))}>✓ I Know{wait ? ` (${wait})` : ""}</button>
      <button className="soft" disabled={(settings.learnDelay && wait > 0) || (settings.typeWord && norm(typed) !== norm(word.word))}
        onClick={() => setState(s => learn(rollover(s), word, mode))}>↻ I Learned{settings.learnDelay && wait ? ` (${wait})` : ""}</button>
    </footer>
    <div className="tip"><span>⭐</span><div><b>Tip:</b><br />Try to remember this word for later use.</div></div>
  </main>;

  if (screen === "done") return <main className="center">
    <div className="party">🎉</div><div className="unlock">🔓</div>
    <h1 className="big">Great Job!</h1><p><b>You learned all {goal} words today.</b></p>
    <div className="card row"><span className="tick">✓</span><div><b>Apps Unlocked</b><p className="muted">You can now use your selected apps.</p></div></div>
    <button className="go wide" onClick={() => setScreen("home")}>🏠 Back to Home</button>
    <button className="link" onClick={() => setScreen("stats")}>View Details →</button>
  </main>;

  if (screen === "practice") return <main className="learn">
    <Top title="Review" back="review" right={<span className="chip">{due.length} due</span>} />
    {due.length ? <>
      <section className="card"><div className="wordhead"><h1 dir={dir(due[0])} lang={due[0].lang}>{due[0].word}</h1><button className="icon round" onClick={() => speak(due[0])}>🔊</button></div>
        {shown ? <div className="meaning"><span>💡</span><div><b>Meaning</b><p>{due[0].meaning}</p></div></div> : <p className="muted">Try to recall the meaning.</p>}</section>
      <footer>{shown ? <>
        <button className="soft" onClick={() => { setState(s => review(s, due[0].id, false)); setShown(false); }}>Again tomorrow</button>
        <button className="go" onClick={() => { setState(s => review(s, due[0].id, true)); setShown(false); }}>Remembered</button></> :
        <button className="go" onClick={() => setShown(true)}>Show meaning</button>}</footer>
    </> : <section className="card center2"><div className="unlock">✅</div><h3>Nothing due. Words come back after 7 days.</h3></section>}
  </main>;

  const shownList = list === "all" ? learnedWords : list === "wrong" ? lookup(state.wrong) : lookup(state.bookmarks);
  return <main>
    {(screen === "home" || screen === "review" || screen === "apps" || screen === "settings") && <>
      <header><img src="icon-192.png" alt="" /><div><b>Word<em>Lock</em></b><p className="muted">Learn • Unlock • Grow</p></div>
        <button className="icon round" aria-label="Settings" onClick={() => setScreen("settings")}>⚙️</button></header>
      <Pills />
      {!status.enabled && isNative && <button className="warn" onClick={() => Native.openAccessibilitySettings()}>Blocking is off. Turn on WordLock in Accessibility settings.</button>}
    </>}

    {screen === "home" && <>
      <section className="card goal">
        <div><h2>Learn {goal} Words Today</h2><p className="muted">Build your vocabulary and unlock your apps</p>
          <span className="chip">📅 {modeLabel}</span></div>
        <Ring value={total} max={goal}><span>📖</span><b>{total} / {goal}</b><small>Words</small></Ring>
        <button className="go wide" disabled={done} onClick={() => setScreen("learn")}>{done ? "✓ Completed today" : "▶  Start Learning"}</button>
      </section>
      <section className={`card row ${done ? "ok" : "lock"}`}><span className="shield">{done ? "🔓" : "🔒"}</span>
        <div><b>{done ? "Apps Unlocked" : "Apps Locked"}</b><p className="muted">{done ? "Your selected apps are open until tomorrow." : `Complete today’s ${goal} words to unlock your apps`}</p></div></section>
      <section className="card row banner"><span className="shield">🎯</span><div><b>Small Steps. Big Progress.</b><p className="muted">Learn {goal} words today, unlock your freedom!</p></div></section>
    </>}

    {screen === "review" && <>
      <div className="seg">{([["all", "All Words"], ["wrong", "Wrong"], ["marks", "Bookmarks"]] as const).map(([k, l]) => <button key={k} aria-pressed={list === k} onClick={() => setList(k)}>{l}</button>)}</div>
      <ul className="card">{shownList.length ? shownList.slice(0, 60).map(w => <WordRow key={w.id} w={w} />) : <li className="muted">Nothing here yet.</li>}</ul>
      <button className="go wide" onClick={() => { setShown(false); setScreen("practice"); }}>↻ Start Review {due.length ? `(${due.length} due)` : ""}</button>
    </>}

    {screen === "apps" && <><h3>Blocked apps</h3><ul className="card">{apps.map(a => <li key={a.id}><label><input type="checkbox" checked={status.blocked.includes(a.id)}
      disabled={!done && status.blocked.includes(a.id)} onChange={() => toggleApp(a.id)} />{a.name}</label></li>)}</ul></>}

    {screen === "settings" && <ul className="card settings">
      <li onClick={cycleGoal}><span>🎯</span><div><b>Daily Goal</b><p className="muted">{goal} Words per Day</p></div>›</li>
      <li onClick={cycleLang}><span>🌐</span><div><b>Learning language</b><p className="muted">Tap to change</p></div><em>{modeLabel}</em></li>
      <li><span>🔒</span><div><b>App Lock</b><p className="muted">Lock selected apps until you finish today’s goal</p></div><Toggle on={settings.lock} off={!done && settings.lock} set={v => setSettings({ ...settings, lock: v })} /></li>
      <li><span>⏱️</span><div><b>Pause “I Learned”</b><p className="muted">Wait 3.5 seconds on each word</p></div><Toggle on={settings.learnDelay} set={v => setSettings({ ...settings, learnDelay: v })} /></li>
      <li><span>⌨️</span><div><b>Type the word</b><p className="muted">Type it before “I Learned” unlocks</p></div><Toggle on={settings.typeWord} set={v => setSettings({ ...settings, typeWord: v })} /></li>
      {(["ar", "en"] as Lang[]).map(l => <li key={l}><label className="col"><b>{l === "ar" ? "Arabic" : "English"} start at word {settings.start[l] + 1}</b>
        <input type="range" min={0} max={WORDS.filter(w => w.lang === l).length - 100} step={50} value={settings.start[l]}
          onChange={e => setSettings({ ...settings, start: { ...settings.start, [l]: +e.target.value } })} /></label></li>)}
      <li><span>ℹ️</span><div><b>About WordLock</b><p className="muted">Version 0.3 · P2S Agency</p></div></li>
    </ul>}

    {screen === "stats" && <>
      <Top title="Stats" />
      <section className="card two"><div><span>🔥</span><b>{streakNow} Days</b><small>Current Streak</small></div><div><span>🗓️</span><b>{state.finished.length} Days</b><small>Total Days</small></div></section>
      <section className="card row"><Ring value={total} max={goal} size={110}><b>{Math.round((total / goal) * 100)}%</b></Ring>
        <div><small>Your Progress</small><h2>{total} / {goal}</h2><small>Words Today</small></div></section>
      <h3>Your Journey <small className="muted">Last 7 Days</small></h3>
      <section className="card weekbars">{week.map(d => { const n = state.days[d] ?? 0; return <div key={d}><span>{n >= goal ? "✓" : ""}</span>
        <i style={{ height: `${Math.max(6, (n / bestDay) * 100)}px` }} /><small>{new Date(d + "T12:00:00").toLocaleDateString("en", { weekday: "short" })}</small></div>; })}</section>
      <section className="card row tip"><span>⭐</span><div><b>Keep going!</b><p className="muted">You’re doing great!</p></div></section>
    </>}

    {screen === "history" && <><Top title="History" /><p className="muted">{learnedCount} words learned</p>
      <ul className="card">{learnedWords.slice(0, 200).map(w => <WordRow key={w.id} w={w} />)}</ul></>}

    {screen === "ach" && <>
      <Top title="Achievements" />
      <div className="trophy">🏆</div><h2 className="mid">Your Achievements</h2><p className="muted mid">Build a learning habit and unlock more!</p>
      <div className="badges">{([["🔥", "3 Day Streak", streakNow >= 3], ["📅", "7 Day Streak", streakNow >= 7], ["⭐", "14 Day Streak", streakNow >= 14],
        ["👑", "30 Day Streak", streakNow >= 30], ["📖", "100 Words Learned", learnedCount >= 100], ["🏅", "Top Learner", learnedCount >= 500]] as const).map(([i, l, on]) =>
        <div key={l} className={on ? "on" : ""}><span>{i}</span><small>{l}</small></div>)}</div>
      <section className="card row tip"><span>🚀</span><div><b>You’re on the right track!</b><p className="muted">Keep learning every day.</p></div></section>
    </>}
    {(screen === "home" || screen === "stats" || screen === "history" || screen === "ach") && <Bottom />}
  </main>;
}
createRoot(document.getElementById("root")!).render(<App />);
