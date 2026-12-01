import { useState } from "react";
import type { Phrase } from "../types";
import { phonesOf } from "../lib/ipaTips";
import { lookupQuery, type LookupResult } from "../lib/lookup";
import { soundFor } from "../lib/sounds";
import { speakFrench, SPEECH_RATE, SLOW_RATE } from "../lib/speech";
import { SoundStage, type SoundChip } from "./SoundStage";

type Props = {
  phrases: Phrase[];
  history: string[];
  voiceURI: string | null;
  onBack: () => void;
  onRemember: (query: string) => void;
  onPractice: (phrase: Phrase) => void;
};

const SOURCE_LABEL = {
  deck: "練習卡",
  lexicon: "詞典",
  rules: "推測",
  mixed: "部分推測",
} as const;

function chipsFrom(ipa: string): SoundChip[] {
  return phonesOf(ipa).map((token, index) => {
    const sound = soundFor(token);
    return {
      key: `${token}-${index}`,
      symbol: sound?.symbol ?? token,
      poseId: sound?.id ?? "rest",
      tip: sound?.tip ?? "先放鬆，跟著整句聽。",
      example: sound?.example ?? "",
    };
  });
}

export function Lookup({ phrases, history, voiceURI, onBack, onRemember, onPractice }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState("");

  const run = async (query: string) => {
    const clean = query.trim();
    if (!clean) return;
    setBusy(true);
    setError("");
    setText(clean);
    try {
      const next = await lookupQuery(clean, phrases);
      setResult(next);
      onRemember(clean);
      speakFrench(clean, SPEECH_RATE, voiceURI);
    } catch {
      setError("這次沒查成，再試一次。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen lookup">
      <header className="top slim">
        <button type="button" className="icon-button" onClick={onBack}>返回</button>
        <h1>查發音</h1>
      </header>
      <form
        className="search"
        onSubmit={(event) => {
          event.preventDefault();
          void run(text);
        }}
      >
        <input
          data-testid="lookup-input"
          value={text}
          lang="fr"
          placeholder="輸入法文單字或短句"
          onChange={(event) => setText(event.target.value)}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <button type="submit" className="primary" data-testid="lookup-go">查</button>
      </form>
      {history.length ? (
        <div className="filters">
          {history.map((item) => (
            <button key={item} type="button" className="filter" onClick={() => void run(item)}>{item}</button>
          ))}
        </div>
      ) : null}
      {busy ? <p className="hint">正在查…</p> : null}
      {error ? <p className="trap">{error}</p> : null}
      {result ? (
        <article className="lookup-result" data-testid="lookup-result">
          <p className="badge">{SOURCE_LABEL[result.source]}</p>
          <h2 lang="fr">{result.query}</h2>
          <p className="cue">{result.cue}</p>
          <p className="ipa">[{result.ipa}]</p>
          {result.deck ? (
            <button type="button" className="secondary" onClick={() => onPractice(result.deck as Phrase)}>
              這句在練習卡裡，練這張
            </button>
          ) : null}
          <div className="audio-row">
            <button type="button" className="audio" onClick={() => speakFrench(result.query, SPEECH_RATE, voiceURI)}>再聽</button>
            <button type="button" className="audio" onClick={() => speakFrench(result.query, SLOW_RATE, voiceURI)}>慢速</button>
          </div>
          <SoundStage chips={chipsFrom(result.ipa)} onSpeak={(example) => speakFrench(example, SPEECH_RATE, voiceURI)} />
          {result.nasal.length ? (
            <div className="guide">
              {result.nasal.map((hit, index) => (
                <p key={`${hit.letters}-${index}`}>{hit.text}</p>
              ))}
            </div>
          ) : null}
        </article>
      ) : (
        <p className="lede">打一句日常法文。有詞典就用詞典，沒有就用規則，並標成推測。</p>
      )}
    </div>
  );
}
