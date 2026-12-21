import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { fresh, isDone, know, learn, localDate, nextWord, rollover, TARGET, type State } from "./progress";
import { isNative, Native, type AppInfo, type Status } from "./native";
import "./style.css";

const load = (): State => {
  try { const raw = localStorage.getItem("state"); if (raw) return rollover(JSON.parse(raw)); } catch {}
  return fresh(localDate());
};

function App() {
  const [state, setState] = useState(load);
  const [tab, setTab] = useState<"words" | "apps">("words");
  const [status, setStatus] = useState<Status>({ enabled: false, blocked: [] });
  const [apps, setApps] = useState<AppInfo[]>([]);

  useEffect(() => {
    const refresh = () => {
      setState(s => rollover(s));
      if (isNative) Native.getStatus().then(setStatus);
    };
    refresh();
    if (isNative) Native.getApps().then(r => setApps(r.apps));
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  useEffect(() => {
    localStorage.setItem("state", JSON.stringify(state));
    if (isNative) Native.setDone({ date: isDone(state) ? state.date : "" });
  }, [state]);

  const toggle = (id: string) => {
    const ids = status.blocked.includes(id) ? status.blocked.filter(x => x !== id) : [...status.blocked, id];
    setStatus({ ...status, blocked: ids });
    Native.setBlocked({ ids });
  };

  const word = nextWord(state);
  const total = state.today.ar + state.today.en, goal = TARGET.ar + TARGET.en;

  return <main>
    <nav>
      <button aria-pressed={tab === "words"} onClick={() => setTab("words")}>Today’s words</button>
      <button aria-pressed={tab === "apps"} onClick={() => setTab("apps")}>Blocked apps</button>
    </nav>
    {!status.enabled && <button className="warn" onClick={() => Native.openAccessibilitySettings()}>
      Blocking is off. Turn on WordLock in Accessibility settings.</button>}

    {tab === "words" ? <>
      <progress value={total} max={goal} />
      <p className="muted">{total} of {goal} learned. Arabic {state.today.ar}/{TARGET.ar}, English {state.today.en}/{TARGET.en}</p>
      {word ? <>
        <article>
          <h1 dir={word.lang === "ar" ? "rtl" : "ltr"} lang={word.lang}>{word.word}</h1>
          {word.say && <p className="muted">{word.say}</p>}
          <h2>{word.meaning}</h2>
          <p dir={word.lang === "ar" ? "rtl" : "ltr"} className={word.lang}>{word.example}</p>
          {word.gloss && <p className="muted">{word.gloss}</p>}
        </article>
        <footer>
          <button onClick={() => setState(s => know(rollover(s), word))}>I know</button>
          <button className="primary" onClick={() => setState(s => learn(rollover(s), word))}>I learned</button>
        </footer>
      </> : <article><h2>Done for today. Your apps are unlocked.</h2></article>}
    </> : <ul>
      {apps.map(a => <li key={a.id}><label>
        <input type="checkbox" checked={status.blocked.includes(a.id)} disabled={!isDone(state) && status.blocked.includes(a.id)} onChange={() => toggle(a.id)} />{a.name}
      </label></li>)}
    </ul>}
  </main>;
}
createRoot(document.getElementById("root")!).render(<App />);
