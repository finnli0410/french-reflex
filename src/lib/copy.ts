import type { Locale } from "./locale";

export type Copy = {
  appName: string;
  homeTitle: string;
  settings: string;
  settingsAria: string;
  lede: string;
  startToday: string;
  streakHome: (days: number) => string;
  streakEnd: (days: number) => string;
  roundLine: (count: number, review: number, fresh: number) => string;
  emptyRound: string;
  lookup: string;
  atlas: string;
  allTopics: string;
  topicsAria: string;
  progressTitle: string;
  masteredAria: (label: string) => string;
  masteredCount: (done: number, total: number) => string;
  startRound: string;
  leave: string;
  say: string;
  sayFirst: string;
  more: string;
  english: string;
  notes: string;
  example: string;
  meaning: string;
  gradeMiss: string;
  gradeHard: string;
  gradeKnown: string;
  mcqHear: string;
  mcqRead: string;
  hearAgain: string;
  followMouth: string;
  prev: string;
  next: string;
  prevAria: string;
  nextAria: string;
  ipaAria: string;
  scrubAria: string;
  speedNormal: string;
  speedSlow: string;
  slowReplay: string;
  side: string;
  front: string;
  sideAria: string;
  frontAria: string;
  tapReplay: string;
  playChain: string;
  back: string;
  atlasTitle: string;
  atlasLede: string;
  vowels: string;
  nasals: string;
  consonants: string;
  restGroup: string;
  whenNasal: string;
  nasalPairs: string;
  nasalWord: string;
  notNasal: string;
  accentsTitle: string;
  lookupTitle: string;
  lookupPlaceholder: string;
  lookupGo: string;
  lookupBusy: string;
  lookupError: string;
  lookupEmpty: string;
  practiceThis: string;
  sourceDeck: string;
  sourceLexicon: string;
  sourceRules: string;
  sourceMixed: string;
  relaxChip: string;
  endEyebrow: string;
  endTitle: string;
  endCounts: (known: number, hard: number, miss: number) => string;
  missesTitle: string;
  listen: string;
  noMisses: string;
  again: string;
  home: string;
  roundSize: string;
  cardCount: (size: number) => string;
  includeSwear: string;
  includeSwearHint: string;
  voice: string;
  voiceAuto: string;
  voiceHint: string;
  refreshVoices: string;
  exportProgress: string;
  importProgress: string;
  importFail: string;
  importOk: string;
  resetAsk: string;
  resetConfirm: string;
  cancel: string;
  reset: string;
  resetDone: string;
  credit: string;
  loadError: string;
  loading: string;
  situation: (meaning: string) => string;
  langAria: string;
};

const ZH: Copy = {
  appName: "法語反射",
  homeTitle: "佳霏，今天練一輪就好",
  settings: "設定",
  settingsAria: "設定",
  lede: "卡片會帶你練。你開口，再自己評分。",
  startToday: "今天開始",
  streakHome: (days) => (days > 0 ? `連續 ${days} 天` : "今天開始"),
  streakEnd: (days) => `連續 ${days} 天`,
  roundLine: (count, review, fresh) => `${count} 張 · ${review} 張複習 · ${fresh} 張新的`,
  emptyRound: "這個範圍今天沒有要練的卡片",
  lookup: "查發音",
  atlas: "發音圖鑑",
  allTopics: "全部",
  topicsAria: "主題",
  progressTitle: "各主題進度",
  masteredAria: (label) => `${label}已掌握`,
  masteredCount: (done, total) => `${done}/${total} 已掌握`,
  startRound: "開始這一輪",
  leave: "離開",
  say: "說",
  sayFirst: "先說出來，再點開",
  more: "更多",
  english: "英文",
  notes: "筆記",
  example: "例句",
  meaning: "英文",
  gradeMiss: "不會",
  gradeHard: "有點想不起來",
  gradeKnown: "秒答",
  mcqHear: "聽法文，選中文",
  mcqRead: "看中文，選法文",
  hearAgain: "再聽",
  followMouth: "跟著嘴型一起唸",
  prev: "上一個",
  next: "下一個",
  prevAria: "上一個音",
  nextAria: "下一個音",
  ipaAria: "音標",
  scrubAria: "播放進度",
  speedNormal: "正常",
  speedSlow: "慢",
  slowReplay: "慢速",
  side: "側面",
  front: "正面",
  sideAria: "嘴的側面",
  frontAria: "嘴的正面",
  tapReplay: "點圖重播",
  playChain: "嘴型連著看",
  back: "返回",
  atlasTitle: "發音圖鑑",
  atlasLede: "點一個音，看嘴怎麼動，聽一個短例子。",
  vowels: "母音",
  nasals: "鼻音",
  consonants: "要注意的子音",
  restGroup: "放鬆與開口",
  whenNasal: "什麼時候是鼻音",
  nasalPairs: "鼻音對比",
  nasalWord: "鼻音",
  notNasal: "不是鼻音",
  accentsTitle: "重音符號",
  lookupTitle: "查發音",
  lookupPlaceholder: "輸入法文單字或短句",
  lookupGo: "查",
  lookupBusy: "正在查…",
  lookupError: "這次沒查成，再試一次。",
  lookupEmpty: "打一句日常法文。有詞典就用詞典，沒有就用規則，並標成推測。",
  practiceThis: "這句在練習卡裡，練這張",
  sourceDeck: "練習卡",
  sourceLexicon: "詞典",
  sourceRules: "推測",
  sourceMixed: "部分推測",
  relaxChip: "先放鬆，跟著整句聽。",
  endEyebrow: "這一輪練完了",
  endTitle: "好，今天有開口。",
  endCounts: (known, hard, miss) => `秒答 ${known} · 有點卡 ${hard} · 不會 ${miss}`,
  missesTitle: "今天還沒穩的",
  listen: "聽",
  noMisses: "這輪沒有答不會的，很穩。",
  again: "再來一輪",
  home: "回首頁",
  roundSize: "每輪張數",
  cardCount: (size) => `${size} 張`,
  includeSwear: "包含髒話",
  includeSwearHint: "預設關掉。打開後，「髒話」會出現在主題裡。",
  voice: "法語語音",
  voiceAuto: "自動（優先法國法語）",
  voiceHint: "iPhone 要先點一下播放，才准出聲。聲音清單若是空的，按一次重新整理。",
  refreshVoices: "重新整理語音",
  exportProgress: "匯出進度",
  importProgress: "匯入進度",
  importFail: "這個檔案讀不出進度。",
  importOk: "進度已匯入。",
  resetAsk: "要清除這台裝置上的練習紀錄嗎？設定會留下。",
  resetConfirm: "確定清除",
  cancel: "取消",
  reset: "重置進度",
  resetDone: "進度已清除。",
  credit: "查發音的詞典來自 ipa-dict 法語詞表，© 2016 dohliam，MIT 授權。詞典沒有的字會標成「推測」。",
  loadError: "句子讀不到。請重新整理。",
  loading: "正在讀句子…",
  situation: (meaning) => `情境：你想說『${meaning}』，法文怎麼說？`,
  langAria: "語言",
};

const EN: Copy = {
  appName: "French Reflex",
  homeTitle: "One round is enough today",
  settings: "Settings",
  settingsAria: "Settings",
  lede: "The cards lead. You say it out loud, then grade yourself.",
  startToday: "Start today",
  streakHome: (days) => (days > 0 ? `${days}-day streak` : "Start today"),
  streakEnd: (days) => `${days}-day streak`,
  roundLine: (count, review, fresh) => `${count} cards · ${review} review · ${fresh} new`,
  emptyRound: "Nothing to practice in this set today",
  lookup: "Look up",
  atlas: "Sound atlas",
  allTopics: "All",
  topicsAria: "Topics",
  progressTitle: "Progress by topic",
  masteredAria: (label) => `${label} mastered`,
  masteredCount: (done, total) => `${done}/${total} mastered`,
  startRound: "Start this round",
  leave: "Leave",
  say: "Say",
  sayFirst: "Say it first, then tap",
  more: "More",
  english: "English",
  notes: "Notes",
  example: "Example",
  meaning: "Meaning",
  gradeMiss: "Don't know",
  gradeHard: "Almost",
  gradeKnown: "Instant",
  mcqHear: "Hear the French, pick the English",
  mcqRead: "Read the English, pick the French",
  hearAgain: "Hear again",
  followMouth: "Say it with the mouth",
  prev: "Previous",
  next: "Next",
  prevAria: "Previous sound",
  nextAria: "Next sound",
  ipaAria: "Sounds",
  scrubAria: "Playback position",
  speedNormal: "Normal",
  speedSlow: "Slow",
  slowReplay: "Slow",
  side: "Side",
  front: "Front",
  sideAria: "Side view of the mouth",
  frontAria: "Front view of the mouth",
  tapReplay: "Tap to replay",
  playChain: "Play the shapes in a row",
  back: "Back",
  atlasTitle: "Sound atlas",
  atlasLede: "Tap a sound, watch the mouth, and hear a short example.",
  vowels: "Vowels",
  nasals: "Nasals",
  consonants: "Consonants to watch",
  restGroup: "Rest and opening",
  whenNasal: "When it is nasal",
  nasalPairs: "Nasal pairs",
  nasalWord: "Nasal",
  notNasal: "Not nasal",
  accentsTitle: "Accent marks",
  lookupTitle: "Look up a pronunciation",
  lookupPlaceholder: "Type a French word or short phrase",
  lookupGo: "Look up",
  lookupBusy: "Looking it up…",
  lookupError: "That lookup didn't work. Try again.",
  lookupEmpty: "Type everyday French. A dictionary hit is used when there is one. Otherwise the app guesses and marks it.",
  practiceThis: "This line is in the deck. Practice this card",
  sourceDeck: "From the deck",
  sourceLexicon: "Dictionary",
  sourceRules: "Guess",
  sourceMixed: "Partly a guess",
  relaxChip: "Relax and follow the whole phrase.",
  endEyebrow: "Round complete",
  endTitle: "You said it out loud today.",
  endCounts: (known, hard, miss) => `Instant ${known} · Almost ${hard} · Don't know ${miss}`,
  missesTitle: "Still shaky today",
  listen: "Listen",
  noMisses: "Nothing marked Don't know. Solid round.",
  again: "Another round",
  home: "Home",
  roundSize: "Cards per round",
  cardCount: (size) => `${size} cards`,
  includeSwear: "Include swear words",
  includeSwearHint: "Off by default. When it's on, Swear words shows up in the topics.",
  voice: "French voice",
  voiceAuto: "Automatic (France French first)",
  voiceHint: "On iPhone, tap play once before sound is allowed. If the voice list is empty, refresh it.",
  refreshVoices: "Refresh voices",
  exportProgress: "Export progress",
  importProgress: "Import progress",
  importFail: "This file doesn't contain progress.",
  importOk: "Progress imported.",
  resetAsk: "Clear practice history on this device? Settings stay.",
  resetConfirm: "Clear it",
  cancel: "Cancel",
  reset: "Reset progress",
  resetDone: "Progress cleared.",
  credit: "The lookup dictionary is the French word list from ipa-dict, © 2016 dohliam, MIT license. Words missing from it are marked as a guess.",
  loadError: "The phrases didn't load. Refresh the page.",
  loading: "Loading phrases…",
  situation: (meaning) => `You want to say “${meaning}”. How do you say it in French?`,
  langAria: "Language",
};

const TAB_EN: Record<string, string> = {
  "reactions-potins": "Reactions & gossip",
  "flirt-sentiments": "Flirting & feelings",
  "desaccord-repliques": "Pushback & replies",
  "argot-familier": "Slang",
  "exagerations-sensations": "Big feelings",
  "gros-mots-insultes": "Swear words",
  "soiree-sorties": "Nights out",
  "quotidien-politesse": "Everyday & manners",
  "boulangerie-quotidien": "Bakery run",
  "vocabulaire-thematique": "Topic words",
  "grammaire-oral": "Grammar & speaking",
  "au-bureau": "Workplace French",
  "louer-un-appart": "Renting in France",
};

export function copyFor(locale: Locale): Copy {
  return locale === "en" ? EN : ZH;
}

export function tabLabel(id: string, zhLabel: string, locale: Locale): string {
  if (locale !== "en") return zhLabel;
  return TAB_EN[id] ?? zhLabel;
}

export function staticCopyStrings(locale: Locale): string[] {
  const copy = copyFor(locale);
  const values = Object.values(copy).filter((value): value is string => typeof value === "string");
  const made = [
    copy.streakHome(0),
    copy.streakHome(3),
    copy.streakEnd(2),
    copy.roundLine(10, 4, 6),
    copy.masteredAria("Slang"),
    copy.masteredCount(2, 8),
    copy.endCounts(1, 2, 3),
    copy.cardCount(10),
    copy.situation("hello"),
    ...Object.values(TAB_EN),
  ];
  return [...values, ...made];
}
