import type { Phrase } from "../types";
import { speakFrench, SPEECH_RATE } from "../lib/speech";

type Props = {
  streak: number;
  known: number;
  hard: number;
  miss: number;
  misses: Phrase[];
  voiceURI: string | null;
  onAgain: () => void;
  onHome: () => void;
};

export function EndScreen({ streak, known, hard, miss, misses, voiceURI, onAgain, onHome }: Props) {
  return (
    <div className="screen end" data-testid="end-screen">
      <div className="confetti" aria-hidden="true">
        <i /><i /><i /><i /><i />
      </div>
      <p className="eyebrow">這一輪練完了</p>
      <h1>好，今天有開口。</h1>
      <p className="streak">連續 {streak} 天</p>
      <p className="round-count">秒答 {known} · 有點卡 {hard} · 不會 {miss}</p>
      {misses.length ? (
        <section className="miss-list">
          <h2>今天還沒穩的</h2>
          {misses.map((phrase) => (
            <article key={phrase.id}>
              <div>
                <strong lang="fr">{phrase.expression}</strong>
                <p>{phrase.zh}</p>
              </div>
              <button type="button" className="audio" onClick={() => speakFrench(phrase.expression, SPEECH_RATE, voiceURI)}>聽</button>
            </article>
          ))}
        </section>
      ) : (
        <p className="lede">這輪沒有答不會的，很穩。</p>
      )}
      <div className="stack">
        <button type="button" className="primary" onClick={onAgain}>再來一輪</button>
        <button type="button" className="secondary" onClick={onHome}>回首頁</button>
      </div>
    </div>
  );
}
