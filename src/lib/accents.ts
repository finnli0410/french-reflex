import type { Locale } from "./locale";

export type AccentInfo = {
  title: string;
  text: string;
};

const APOSTROPHE: AccentInfo = {
  title: "省略",
  text: "母音被吃掉，兩個字黏在一起。j'、l'、c'、qu' 都是這樣。",
};

const ACCENTS: Record<string, AccentInfo> = {
  é: { title: "é", text: "閉口 e，像英文 say 的 ay，但不要滑成ㄟ。" },
  è: { title: "è", text: "開口 e，像英文 bed。" },
  ê: { title: "ê", text: "開口 e，像英文 bed。" },
  ë: { title: "ë", text: "分開發音，不要跟前面的母音黏成一個。" },
  à: { title: "à", text: "不改音，還是ㄚ。" },
  ù: { title: "ù", text: "不改音，還是ㄩ。" },
  â: { title: "â", text: "跟 a 差不多，還是ㄚ。" },
  ô: { title: "ô", text: "閉口 o，嘴唇圓、嘴巴小。" },
  ç: { title: "ç", text: "唸 s，像英文 see 的 s。" },
  ï: { title: "ï", text: "分開發音，不要跟前面的母音黏成一個。" },
  ü: { title: "ü", text: "分開發音。這個 u 還是ㄩ。" },
  î: { title: "î", text: "跟 i 一樣，就是ㄧ。" },
  û: { title: "û", text: "跟 u 一樣，就是ㄩ。" },
  "'": APOSTROPHE,
  "’": APOSTROPHE,
};

const APOSTROPHE_EN: AccentInfo = {
  title: "Apostrophe",
  text: "A vowel dropped out and the two words stuck together. That's j', l', c', and qu'.",
};

const ACCENTS_EN: Record<string, AccentInfo> = {
  é: { title: "é", text: 'Closed e, like the ay in "say", but don\'t glide.' },
  è: { title: "è", text: 'Open e, like "bed".' },
  ê: { title: "ê", text: 'Open e, like "bed".' },
  ë: { title: "ë", text: "Say it separately. Don't blend it into the vowel before." },
  à: { title: "à", text: 'The mark doesn\'t change the sound. Still "ah".' },
  ù: { title: "ù", text: 'The mark doesn\'t change the sound. Still French u: "ee" with rounded lips.' },
  â: { title: "â", text: 'Almost the same as a. Still "ah".' },
  ô: { title: "ô", text: "Closed o. Round the lips and keep the mouth small." },
  ç: { title: "ç", text: 'Say s, like the s in "see".' },
  ï: { title: "ï", text: "Say it separately. Don't blend it into the vowel before." },
  ü: { title: "ü", text: "Say it separately. This u is still French u." },
  î: { title: "î", text: 'Same as i. The ee in "see".' },
  û: { title: "û", text: 'Same as u. Say "ee" with rounded lips.' },
  "'": APOSTROPHE_EN,
  "’": APOSTROPHE_EN,
};

export function accentInfo(char: string, locale: Locale = "zh"): AccentInfo | null {
  const table = locale === "en" ? ACCENTS_EN : ACCENTS;
  return table[char] ?? table[char.toLowerCase()] ?? null;
}

export const ACCENT_GUIDE: { chars: string; title: string; text: string }[] = [
  { chars: "é", title: "é", text: "閉口 e，像 say，不要滑。" },
  { chars: "è ê", title: "è / ê", text: "開口 e，像 bed。" },
  { chars: "à ù", title: "à / ù", text: "不改音。" },
  { chars: "ô", title: "ô", text: "閉口 o，嘴唇圓。" },
  { chars: "ç", title: "ç", text: "唸 s。" },
  { chars: "ë ï", title: "ë / ï", text: "跟前面的母音分開唸。" },
  { chars: "j' l' c' qu'", title: "省略號", text: "母音消失，兩個字黏在一起。" },
];

export const ACCENT_GUIDE_EN: { chars: string; title: string; text: string }[] = [
  { chars: "é", title: "é", text: 'Closed e, like "say", but don\'t glide.' },
  { chars: "è ê", title: "è / ê", text: 'Open e, like "bed".' },
  { chars: "à ù", title: "à / ù", text: "The mark doesn't change the sound." },
  { chars: "ô", title: "ô", text: "Closed o. Round the lips." },
  { chars: "ç", title: "ç", text: "Say s." },
  { chars: "ë ï", title: "ë / ï", text: "Say it apart from the vowel before." },
  { chars: "j' l' c' qu'", title: "Apostrophe", text: "A vowel dropped out and the two words stuck together." },
];

export function accentGuide(locale: Locale = "zh") {
  return locale === "en" ? ACCENT_GUIDE_EN : ACCENT_GUIDE;
}
