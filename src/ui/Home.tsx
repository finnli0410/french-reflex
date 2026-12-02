import type { Phrase, PhraseTab } from "../types";
import { tabLabel } from "../lib/copy";
import { todayISO } from "../lib/dates";
import { isMastered, planRound, visibleStreak, type CardState } from "../lib/scheduler";
import type { Settings } from "../lib/storage";
import { LanguageToggle, useCopy, useLocale } from "./Locale";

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
  const { locale } = useLocale();
  const t = useCopy();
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
          <p className="eyebrow">{t.appName}</p>
          <h1>{t.homeTitle}</h1>
        </div>
        <div className="top-actions">
          <LanguageToggle />
          <button type="button" className="icon-button" onClick={onSettings} aria-label={t.settingsAria}>
            {t.settings}
          </button>
        </div>
      </header>
      <p className="lede">{t.lede}</p>
      <section className="hero">
        <p className="streak">{t.streakHome(days)}</p>
        <p className="round-count">
          {plan.items.length > 0
            ? t.roundLine(plan.items.length, plan.reviewCount, plan.newCount)
            : t.emptyRound}
        </p>
      </section>
      <div className="pair">
        <button type="button" className="secondary" onClick={onLookup}>{t.lookup}</button>
        <button type="button" className="secondary" onClick={onAtlas}>{t.atlas}</button>
      </div>
      <div className="filters" role="tablist" aria-label={t.topicsAria}>
        <button type="button" className={tab === null ? "filter on" : "filter"} onClick={() => onTab(null)}>
          {t.allTopics}
        </button>
        {visibleTabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.name ? "filter on" : "filter"}
            onClick={() => onTab(item.name)}
          >
            {tabLabel(item.id, item.label, locale)}
          </button>
        ))}
      </div>
      <section className="progress-list">
        <h2>{t.progressTitle}</h2>
        {visibleTabs.map((item) => {
          const rows = phrases.filter((phrase) => phrase.tab === item.name);
          const mastered = rows.filter((phrase) => isMastered(cards[phrase.id])).length;
          const learning = rows.filter((phrase) => cards[phrase.id] && !isMastered(cards[phrase.id])).length;
          const total = rows.length || 1;
          return (
            <div key={item.id} className="progress-row">
              <div className="progress-copy">
                <strong>{tabLabel(item.id, item.label, locale)}</strong>
                <span lang="fr">{item.name}</span>
              </div>
              <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={rows.length} aria-valuenow={mastered} aria-label={t.masteredAria(tabLabel(item.id, item.label, locale))}>
                <span className="meter-learn" style={{ width: `${((learning + mastered) / total) * 100}%` }} />
                <span className="meter-master" style={{ width: `${(mastered / total) * 100}%` }} />
              </div>
              <em>{t.masteredCount(mastered, rows.length)}</em>
            </div>
          );
        })}
      </section>
      <div className="dock">
        <button type="button" className="primary" data-testid="start-round" onClick={onStart} disabled={plan.items.length === 0}>
          {t.startRound}
        </button>
      </div>
    </div>
  );
}
