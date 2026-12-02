import { useEffect, useState } from "react";
import { frenchVoices } from "../lib/speech";
import { exportPayload, parseImport, type Persisted, type Settings as SettingsShape } from "../lib/storage";
import { LanguageToggle, useCopy } from "./Locale";

type Props = {
  state: Persisted;
  onChange: (next: Persisted) => void;
  onBack: () => void;
};

export function Settings({ state, onChange, onBack }: Props) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [messageKey, setMessageKey] = useState<"" | "importFail" | "importOk" | "resetDone">("");
  const t = useCopy();
  const message = messageKey ? t[messageKey] : "";

  useEffect(() => {
    const load = () => setVoices(frenchVoices());
    load();
    window.speechSynthesis?.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", load);
  }, []);

  const patch = (settings: Partial<SettingsShape>) => {
    onChange({ ...state, settings: { ...state.settings, ...settings } });
  };

  const download = () => {
    const blob = new Blob([exportPayload(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "french-reflex-progress.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="screen settings">
      <header className="top slim">
        <button type="button" className="icon-button" onClick={onBack}>{t.back}</button>
        <h1>{t.settings}</h1>
        <LanguageToggle />
      </header>
      <label className="field">
        <span>{t.roundSize}</span>
        <select
          value={state.settings.roundSize}
          onChange={(event) => patch({ roundSize: Number(event.target.value) })}
        >
          {[5, 10, 15, 20].map((size) => (
            <option key={size} value={size}>{t.cardCount(size)}</option>
          ))}
        </select>
      </label>
      <label className="toggle">
        <input
          type="checkbox"
          checked={state.settings.includeSwear}
          onChange={(event) => patch({ includeSwear: event.target.checked })}
        />
        <span>
          <strong>{t.includeSwear}</strong>
          <em>{t.includeSwearHint}</em>
        </span>
      </label>
      <label className="field">
        <span>{t.voice}</span>
        <select
          value={state.settings.voiceURI ?? ""}
          onChange={(event) => patch({ voiceURI: event.target.value || null })}
        >
          <option value="">{t.voiceAuto}</option>
          {voices.map((voice) => (
            <option key={voice.voiceURI} value={voice.voiceURI}>
              {voice.name} · {voice.lang}
            </option>
          ))}
        </select>
      </label>
      <p className="hint">{t.voiceHint}</p>
      <button type="button" className="secondary" onClick={() => setVoices(frenchVoices())}>{t.refreshVoices}</button>
      <div className="stack">
        <button type="button" className="secondary" onClick={download}>{t.exportProgress}</button>
        <label className="secondary file">
          {t.importProgress}
          <input
            type="file"
            accept="application/json"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const next = parseImport(await file.text());
              if (!next) {
                setMessageKey("importFail");
                return;
              }
              onChange(next);
              setMessageKey("importOk");
            }}
          />
        </label>
      </div>
      {message ? <p className="hint">{message}</p> : null}
      {confirmReset ? (
        <div className="confirm">
          <p>{t.resetAsk}</p>
          <button
            type="button"
            className="grade miss"
            onClick={() => {
              onChange({ ...state, cards: {}, streak: 0, lastPracticeDate: null, lookups: [] });
              setConfirmReset(false);
              setMessageKey("resetDone");
            }}
          >
            {t.resetConfirm}
          </button>
          <button type="button" className="secondary" onClick={() => setConfirmReset(false)}>{t.cancel}</button>
        </div>
      ) : (
        <button type="button" className="text-button danger" onClick={() => setConfirmReset(true)}>{t.reset}</button>
      )}
      <p className="credit">
        {t.credit}
      </p>
    </div>
  );
}
