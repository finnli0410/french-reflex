export type Phrase = {
  id: string;
  tab: string;
  tabId: string;
  tabLabel: string;
  swear: boolean;
  expression: string;
  pronunciation: string;
  cue: string;
  trap: string;
  ipa: string;
  zh: string;
  en: string;
  notes: string;
  source: string;
  example: string;
  exampleEn: string;
  trapEn: string;
};

export type PhraseTab = {
  id: string;
  name: string;
  label: string;
  swear: boolean;
};

export type PhraseFile = {
  version: number;
  tabs: PhraseTab[];
  phrases: Phrase[];
};

export const SWEAR_TAB = "Gros mots & insultes ⚠️";
