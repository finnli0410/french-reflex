import type { Phrase, PhraseTab } from "../types";
import { todayISO } from "../lib/dates";
import { isMastered, planRound, visibleStreak, type CardState } from "../lib/scheduler";
import type { Settings } from "../lib/storage";

type Props = {
  tabs: PhraseTab[];
  phrases: Phrase[];
  cards: Record<string, CardState>;
  streak: number;
  lastPracticeDate: string | null;
  settings: Settings;
  tab: string | null;
  onTab: (tab: string | null) => void;
  onStart: () => void;
  onLookup: () => void;
  onAtlas: () => void;
  onSettings: () => void;
};

export function Home({
  tabs,
  phrases,
  cards,
  streak,
  lastPracticeDate,
  settings,
  tab,
  onTab,
  onStart,
  onLookup,
  onAtlas,
  onSettings,
}: Props) {
  const today = todayISO();
  const visibleTabs = tabs.filter((item) => settings.includeSwear || !item.swear);
  const exclude = settings.includeSwear ? [] : tabs.filter((item) => item.swear).map((item) => item.name);
  const plan = planRound(phrases, cards, {
    today,
    limit: settings.roundSize,
    tab,
    excludeTabs: tab ? [] : exclude,
  });
  const days = visibleStreak(streak, lastPracticeDate, today);

  return (
    <div className="screen home">
      <header className="top">
        <div>
          <p className="eyebrow">法語反射</p>
          <h1>佳霏，今天練一輪就好</h1>
        </div>
        <button type="button" className="icon-button" onClick={onSettings} aria-label="設定">
          設定
        </button>
      </header>
      <p className="lede">卡片會帶你練。你開口，再自己評分。</p>
      <section className="hero">
        <p className="streak">{days > 0 ? `連續 ${days} 天` : "今天開始"}</p>
        <p className="round-count">
          {plan.items.length > 0
            ? `${plan.items.length} 張 · ${plan.reviewCount} 張複習 · ${plan.newCount} 張新的`
            : "這個範圍今天沒有要練的卡片"}
        </p>
      </section>
      <div className="pair">
        <button type="button" className="secondary" onClick={onLookup}>查發音</button>
        <button type="button" className="secondary" onClick={onAtlas}>發音圖鑑</button>
      </div>
      <div className="filters" role="tablist" aria-label="主題">
        <button type="button" className={tab === null ? "filter on" : "filter"} onClick={() => onTab(null)}>
          全部
        </button>
        {visibleTabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.name ? "filter on" : "filter"}
            onClick={() => onTab(item.name)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <section className="progress-list">
        <h2>各主題進度</h2>
        {visibleTabs.map((item) => {
          const rows = phrases.filter((phrase) => phrase.tab === item.name);
          const mastered = rows.filter((phrase) => isMastered(cards[phrase.id])).length;
          const learning = rows.filter((phrase) => cards[phrase.id] && !isMastered(cards[phrase.id])).length;
          const total = rows.length || 1;
          return (
            <div key={item.id} className="progress-row">
              <div className="progress-copy">
                <strong>{item.label}</strong>
                <span lang="fr">{item.name}</span>
              </div>
              <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={rows.length} aria-valuenow={mastered} aria-label={`${item.label}已掌握`}>
                <span className="meter-learn" style={{ width: `${((learning + mastered) / total) * 100}%` }} />
                <span className="meter-master" style={{ width: `${(mastered / total) * 100}%` }} />
              </div>
              <em>{mastered}/{rows.length} 已掌握</em>
            </div>
          );
        })}
      </section>
      <div className="dock">
        <button type="button" className="primary" data-testid="start-round" onClick={onStart} disabled={plan.items.length === 0}>
          開始這一輪
        </button>
      </div>
    </div>
  );
}
