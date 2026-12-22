import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import { dueIds, fresh, isDone, know, learn, localDate, nextWord, review, rollover, TARGETS, type Mode, type State } from "./progress";
import { isNative, Native, type AppInfo, type Status } from "./native";
import { BY_ID, WORDS, type Lang, type Word } from "./words";
import "./style.css";

const load = (): State => {
  try { const raw = localStorage.getItem("state"); if (raw) return rollover({ ...fresh(localDate()), ...JSON.parse(raw) }); } catch {}
  return fresh(localDate());
};
const loadMode = (): Mode => (["both", "ar", "en"].includes(localStorage.getItem("mode") ?? "") ? localStorage.getItem("mode") as Mode : "both");
const WAIT_MS = 3500; // how long both buttons stay locked on each word
type Settings = { learnDelay: boolean; typeWord: boolean; start: { ar: number; en: number } };
const DEFAULTS: Settings = { learnDelay: false, typeWord: false, start: { ar: 0, en: 0 } };
const loadSettings = (): Settings => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("settings") ?? "{}") }; } catch { return DEFAULTS; } };
// Ignores vowel marks and letter variants, so a plain keyboard can match the Arabic.
const norm = (t: string) => t.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[\u0671\u0622\u0623\u0625]/g, "\u0627").trim().toLowerCase();
const dir = (w: Word) => (w.lang === "ar" ? "rtl" : "ltr");

const Cube = () => <svg className="cube" viewBox="0 0 84 84" aria-hidden="true">
  <path d="M42 8 74 26 42 44 10 26Z" fill="var(--cyan)"/><path d="M10 26 42 44V78L10 60Z" fill="var(--indigo)"/><path d="M74 26 42 44V78L74 60Z" fill="var(--emerald)"/>
  <path d="M10 26 42 8 74 26M42 44V78" fill="none" stroke="var(--hi)" strokeWidth="1.5"/></svg>;

function Card({ w, hide }: { w: Word; hide?: boolean }) {
  return <article>
    <h1 dir={dir(w)} lang={w.lang}>{w.word}</h1>
    {w.say && <p className="muted">{w.say}</p>}
    {!hide && <>
      <h2>{w.meaning}</h2>
      {w.synonyms && <p className="muted">Similar: {w.synonyms}</p>}
      <p dir={dir(w)} className={w.lang === "ar" ? "ar" : ""}>{w.lang === "en" ? `“${w.example}”` : w.example}</p>
      {w.gloss && <p className="muted">{w.gloss}</p>}
    </>}
  </article>;
}

function App() {
  const [state, setState] = useState(load);
  const [mode, setMode] = useState(loadMode);
  const [tab, setTab] = useState<"words" | "review" | "bucket" | "apps" | "settings">("words");
  const [status, setStatus] = useState<Status>({ enabled: false, blocked: [] });
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [wait, setWait] = useState(0);
  const [shown, setShown] = useState(false);
  const [settings, setSettings] = useState(loadSettings);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    const refresh = () => { setState(s => rollover(s)); if (isNative) Native.getStatus().then(setStatus); };
    refresh();
    if (isNative) Native.getApps().then(r => setApps(r.apps));
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  const done = isDone(state, mode);
  useEffect(() => {
    localStorage.setItem("state", JSON.stringify(state));
    localStorage.setItem("mode", mode);
    localStorage.setItem("settings", JSON.stringify(settings));
    if (isNative) Native.setDone({ date: done ? state.date : "" });
  }, [state, mode, done, settings]);

  const word = nextWord(state, mode, settings.start);
  useEffect(() => {
    const end = Date.now() + WAIT_MS, tick = () => setWait(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    setTyped(""); tick(); const t = setInterval(tick, 250); return () => clearInterval(t);
  }, [word?.id]);

  const toggle = (id: string) => {
    const ids = status.blocked.includes(id) ? status.blocked.filter(x => x !== id) : [...status.blocked, id];
    setStatus({ ...status, blocked: ids });
    Native.setBlocked({ ids });
  };

  const t = TARGETS[mode], goal = t.ar + t.en, total = state.today.ar + state.today.en;
  const due = dueIds(state).map(id => BY_ID.get(id)).filter(Boolean) as Word[];
  const bucket = Object.keys(state.learned).map(id => BY_ID.get(id)).filter(Boolean) as Word[];
  const tabs = [["words", "Words"], ["review", `Review${due.length ? ` (${due.length})` : ""}`], ["bucket", "Learned"], ["apps", "Apps"], ["settings", "Settings"]] as const;

  return <main>
    <header><img src="icon.svg" alt="" /><b>WordLock</b></header>
    <nav>{tabs.map(([k, label]) => <button key={k} aria-pressed={tab === k} onClick={() => { setTab(k); setShown(false); }}>{label}</button>)}</nav>
    {!status.enabled && isNative && <button className="warn" onClick={() => Native.openAccessibilitySettings()}>
      Blocking is off. Turn on WordLock in Accessibility settings.</button>}

    {tab === "words" && <>
      <div className="seg" role="group" aria-label="Language">
        {([["ar", "Arabic"], ["both", "Both"], ["en", "English"]] as const).map(([m, l]) =>
          <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{l}</button>)}
      </div>
      <section className="hero" aria-label="Today's progress">
        <div className="plane">{Array.from({ length: goal }, (_, i) => <div key={i}
          className={`tile ${i < (mode === "en" ? 0 : t.ar) ? "ar" : "en"} ${i < (done ? goal : total) ? "on" : ""}`} />)}</div>
        <div className="stat"><b>{done ? goal : Math.min(total, goal)}/{goal}</b><span className="muted">learned today</span><br />
          <span className="badge">{mode === "both" ? "Arabic + English" : mode === "ar" ? "Arabic" : "English"}</span></div>
      </section>
      {word ? <>
        <Card w={word} />
        {settings.typeWord && <input className="type" dir={dir(word)} lang={word.lang} value={typed} onChange={e => setTyped(e.target.value)}
          placeholder="Type the word to continue" autoCapitalize="none" autoCorrect="off" spellCheck={false} />}
        <button className="link" onClick={() => setSettings(c => ({ ...c, start: { ...c.start, [word.lang]: WORDS.filter(w => w.lang === word.lang).indexOf(word) + 100 } }))}>Too easy? Skip ahead 100 words</button>
        <footer>
          <button disabled={wait > 0} onClick={() => setState(s => know(rollover(s), word))}>I know{wait ? ` (${wait})` : ""}</button>
          <button className="primary" disabled={(settings.learnDelay && wait > 0) || (settings.typeWord && norm(typed) !== norm(word.word))}
            onClick={() => setState(s => learn(rollover(s), word, mode))}>I learned{settings.learnDelay && wait ? ` (${wait})` : ""}</button>
        </footer>
      </> : <article><Cube /><h2>Done for today. Your apps are unlocked.</h2></article>}
    </>}

    {tab === "review" && (due.length ? <>
      <p className="muted">{due.length} due. Reviews do not count toward today’s goal.</p>
      <Card w={due[0]} hide={!shown} />
      <footer>
        {shown ? <>
          <button onClick={() => { setState(s => review(s, due[0].id, false)); setShown(false); }}>Again tomorrow</button>
          <button className="primary" onClick={() => { setState(s => review(s, due[0].id, true)); setShown(false); }}>Remembered</button>
        </> : <button className="primary" onClick={() => setShown(true)}>Show meaning</button>}
      </footer>
    </> : <article><Cube /><h2>Nothing to review yet.</h2><p className="muted">Words you learn come back after 7 days.</p></article>)}

    {tab === "bucket" && <>
      <p className="muted">{bucket.length} words learned</p>
      <ul>{bucket.slice().reverse().map(w => <li key={w.id}><span dir={dir(w)} lang={w.lang} className={w.lang === "ar" ? "ar" : ""}>{w.word}</span><span className="muted">{w.meaning}</span></li>)}</ul>
    </>}

    {tab === "apps" && <ul>
      {apps.map(a => <li key={a.id}><label>
        <input type="checkbox" checked={status.blocked.includes(a.id)} disabled={!done && status.blocked.includes(a.id)} onChange={() => toggle(a.id)} />{a.name}
      </label></li>)}
    </ul>}
    {tab === "settings" && <ul>
      <li><label><input type="checkbox" checked={settings.learnDelay} onChange={e => setSettings({ ...settings, learnDelay: e.target.checked })} />Pause “I learned” for 3.5 seconds</label></li>
      <li><label><input type="checkbox" checked={settings.typeWord} onChange={e => setSettings({ ...settings, typeWord: e.target.checked })} />Type the word before “I learned”</label></li>
      {(["ar", "en"] as Lang[]).map(l => <li key={l}><label className="col">{l === "ar" ? "Arabic" : "English"}: start at word {settings.start[l] + 1}, easiest first
        <input type="range" min={0} max={WORDS.filter(w => w.lang === l).length - 100} step={50} value={settings.start[l]}
          onChange={e => setSettings({ ...settings, start: { ...settings.start, [l]: +e.target.value } })} /></label></li>)}
      <li className="muted">“I know” always pauses for 3.5 seconds.</li>
    </ul>}
  </main>;
}
createRoot(document.getElementById("root")!).render(<App />);
