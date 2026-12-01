import { useEffect, useState } from "react";
import { frenchVoices } from "../lib/speech";
import { exportPayload, parseImport, type Persisted, type Settings as SettingsShape } from "../lib/storage";

type Props = {
  state: Persisted;
  onChange: (next: Persisted) => void;
  onBack: () => void;
};

export function Settings({ state, onChange, onBack }: Props) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState("");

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
        <button type="button" className="icon-button" onClick={onBack}>返回</button>
        <h1>設定</h1>
      </header>
      <label className="field">
        <span>每輪張數</span>
        <select
          value={state.settings.roundSize}
          onChange={(event) => patch({ roundSize: Number(event.target.value) })}
        >
          {[5, 10, 15, 20].map((size) => (
            <option key={size} value={size}>{size} 張</option>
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
          <strong>包含髒話</strong>
          <em>預設關掉。打開後，「髒話」會出現在主題裡。</em>
        </span>
      </label>
      <label className="field">
        <span>法語語音</span>
        <select
          value={state.settings.voiceURI ?? ""}
          onChange={(event) => patch({ voiceURI: event.target.value || null })}
        >
          <option value="">自動（優先法國法語）</option>
          {voices.map((voice) => (
            <option key={voice.voiceURI} value={voice.voiceURI}>
              {voice.name} · {voice.lang}
            </option>
          ))}
        </select>
      </label>
      <p className="hint">iPhone 要先點一下播放，才准出聲。聲音清單若是空的，按一次重新整理。</p>
      <button type="button" className="secondary" onClick={() => setVoices(frenchVoices())}>重新整理語音</button>
      <div className="stack">
        <button type="button" className="secondary" onClick={download}>匯出進度</button>
        <label className="secondary file">
          匯入進度
          <input
            type="file"
            accept="application/json"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const next = parseImport(await file.text());
              if (!next) {
                setMessage("這個檔案讀不出進度。");
                return;
              }
              onChange(next);
              setMessage("進度已匯入。");
            }}
          />
        </label>
      </div>
      {message ? <p className="hint">{message}</p> : null}
      {confirmReset ? (
        <div className="confirm">
          <p>要清除這台裝置上的練習紀錄嗎？設定會留下。</p>
          <button
            type="button"
            className="grade miss"
            onClick={() => {
              onChange({ ...state, cards: {}, streak: 0, lastPracticeDate: null, lookups: [] });
              setConfirmReset(false);
              setMessage("進度已清除。");
            }}
          >
            確定清除
          </button>
          <button type="button" className="secondary" onClick={() => setConfirmReset(false)}>取消</button>
        </div>
      ) : (
        <button type="button" className="text-button danger" onClick={() => setConfirmReset(true)}>重置進度</button>
      )}
      <p className="credit">
        查發音的詞典來自 ipa-dict 法語詞表，© 2016 dohliam，MIT 授權。詞典沒有的字會標成「推測」。
      </p>
    </div>
  );
}
