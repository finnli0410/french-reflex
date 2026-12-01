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

export function accentInfo(char: string): AccentInfo | null {
  return ACCENTS[char] ?? ACCENTS[char.toLowerCase()] ?? null;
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
