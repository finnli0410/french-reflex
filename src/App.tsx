import { useEffect, useState } from "react";
import type { Phrase, PhraseFile } from "./types";
import { SWEAR_TAB } from "./types";
import { todayISO } from "./lib/dates";
import { applyGrade, nextStreak, planRound, type Grade } from "./lib/scheduler";
import { buildSession, type SessionCard } from "./lib/session";
import { unlockSpeech } from "./lib/speech";
import { loadState, saveState, type Persisted } from "./lib/storage";
import { Atlas } from "./ui/Atlas";
import { EndScreen } from "./ui/EndScreen";
import { Home } from "./ui/Home";
import { Lookup } from "./ui/Lookup";
import { Practice } from "./ui/Practice";
import { useCopy } from "./ui/Locale";
import { Settings } from "./ui/Settings";

type View = "home" | "practice" | "end" | "settings" | "atlas" | "lookup";

type Summary = {
  known: number;
  hard: number;
  miss: number;
  misses: Phrase[];
  streak: number;
};

export function App() {
  const t = useCopy();
  const [data, setData] = useState<PhraseFile | null>(null);
  const [error, setError] = useState("");
  const [state, setState] = useState<Persisted>(() => loadState());
  const [view, setView] = useState<View>("home");
  const [tab, setTab] = useState<string | null>(null);
  const [roundKey, setRoundKey] = useState(0);
  const [session, setSession] = useState<SessionCard[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const unlock = () => unlockSpeech();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  useEffect(() => {
    fetch("/data/phrases.json")
      .then((response) => {
        if (!response.ok) throw new Error("phrases");
        return response.json() as Promise<PhraseFile>;
      })
      .then(setData)
      .catch(() => setError("load"));
  }, []);

  const phrases = data?.phrases ?? [];
  const exclude = state.settings.includeSwear ? [] : [SWEAR_TAB];

  const startRound = (preset?: Phrase[]) => {
    const today = todayISO();
    const round = preset ?? planRound(phrases, state.cards, {
      today,
      limit: state.settings.roundSize,
      tab,
      excludeTabs: tab ? [] : exclude,
    }).items;
    if (!round.length) return;
    unlockSpeech();
    setSession(buildSession(round, phrases));
    setRoundKey((value) => value + 1);
    setView("practice");
  };

  const grade = (id: string, mark: Grade) => {
    setState((current) => ({
      ...current,
      cards: { ...current.cards, [id]: applyGrade(current.cards[id], mark, todayISO()) },
    }));
  };

  const finish = (events: { id: string; grade: Grade }[]) => {
    const today = todayISO();
    const streak = nextStreak(state.streak, state.lastPracticeDate, today);
    const missIds = [...new Set(events.filter((event) => event.grade === "miss").map((event) => event.id))];
    setState((current) => ({ ...current, streak, lastPracticeDate: today }));
    setSummary({
      known: events.filter((event) => event.grade === "known").length,
      hard: events.filter((event) => event.grade === "hard").length,
      miss: events.filter((event) => event.grade === "miss").length,
      misses: missIds.map((id) => phrases.find((phrase) => phrase.id === id)).filter((phrase): phrase is Phrase => !!phrase),
      streak,
    });
    setView("end");
  };

  if (error) {
    return <main className="app"><p className="lede">{t.loadError}</p></main>;
  }
  if (!data) {
    return <main className="app"><p className="lede">{t.loading}</p></main>;
  }

  return (
    <main className="app">
      {view === "home" ? (
        <Home
          tabs={data.tabs}
          phrases={phrases}
          cards={state.cards}
          streak={state.streak}
          lastPracticeDate={state.lastPracticeDate}
          settings={state.settings}
          tab={tab}
          onTab={setTab}
          onStart={() => startRound()}
          onLookup={() => setView("lookup")}
          onAtlas={() => setView("atlas")}
          onSettings={() => setView("settings")}
        />
      ) : null}
      {view === "practice" ? (
        <Practice
          key={roundKey}
          cards={session}
          phrases={phrases}
          voiceURI={state.settings.voiceURI}
          onExit={() => setView("home")}
          onGrade={grade}
          onDone={finish}
        />
      ) : null}
      {view === "end" && summary ? (
        <EndScreen
          {...summary}
          voiceURI={state.settings.voiceURI}
          onAgain={() => startRound()}
          onHome={() => setView("home")}
        />
      ) : null}
      {view === "settings" ? (
        <Settings
          state={state}
          onChange={(next) => {
            setState(next);
            if (!next.settings.includeSwear && tab === SWEAR_TAB) setTab(null);
          }}
          onBack={() => setView("home")}
        />
      ) : null}
      {view === "atlas" ? <Atlas voiceURI={state.settings.voiceURI} onBack={() => setView("home")} /> : null}
      {view === "lookup" ? (
        <Lookup
          phrases={phrases}
          history={state.lookups}
          voiceURI={state.settings.voiceURI}
          onBack={() => setView("home")}
          onRemember={(query) => {
            setState((current) => ({
              ...current,
              lookups: [query, ...current.lookups.filter((item) => item !== query)].slice(0, 8),
            }));
          }}
          onPractice={(phrase) => startRound([phrase])}
        />
      ) : null}
    </main>
  );
}
