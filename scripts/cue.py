"""Concise pronunciation lines derived at import time.

`cue` is a short 注音 reading of the IPA (hand-editable later).
`trap` is at most one warning, taken from the sheet's ⚠️ note.
"""

from __future__ import annotations

import re
import unicodedata

# Longest symbols first. Nasals use the combining tilde, matched after NFD.
_ORDERED = [
    ("ɑ̃", "ㄤ"),
    ("ɔ̃", "ㄛ̃"),
    ("ɛ̃", "ㄝ̃"),
    ("œ̃", "ㄜ̃"),
    ("œ", "圓ㄝ"),
    ("ø", "圓ㄝ"),
    ("ə", "ㄜ"),
    ("ɛ", "ㄝ"),
    ("ɔ", "ㄛ"),
    ("ɑ", "ㄚ"),
    ("a", "ㄚ"),
    ("e", "ㄝ"),
    ("i", "ㄧ"),
    ("o", "ㄛ"),
    ("u", "ㄨ"),
    ("y", "ㄩ"),
    ("ʃ", "ㄒ"),
    ("ʒ", "ㄖ"),
    ("ɲ", "ㄋㄧ"),
    ("ʁ", "R"),
    ("ŋ", "ㄥ"),
    ("ɡ", "ㄍ"),
    ("g", "ㄍ"),
    ("k", "ㄍ"),
    ("p", "ㄆ"),
    ("b", "ㄅ"),
    ("t", "ㄊ"),
    ("d", "ㄉ"),
    ("f", "ㄈ"),
    ("v", "ㄪ"),
    ("s", "ㄙ"),
    ("z", "ㄗ"),
    ("m", "ㄇ"),
    ("n", "ㄋ"),
    ("l", "ㄌ"),
    ("j", "ㄧ"),
    ("w", "ㄨ"),
    ("ɥ", "ㄩ"),
]


def _norm_token(token: str) -> str:
    return unicodedata.normalize("NFC", token)


def _zh_map() -> dict[str, str]:
    return {_norm_token(unicodedata.normalize("NFC", key)): value for key, value in _ORDERED}


_ZH = None


def zh_for(token: str) -> str:
    global _ZH
    if _ZH is None:
        _ZH = _zh_map()
    return _ZH.get(_norm_token(token), "")


def tokenize_ipa(ipa: str) -> list[str]:
    vowels = set("aeiouyɛɔəœøɑ")
    chars = list(unicodedata.normalize("NFD", ipa))
    tokens: list[str] = []
    i = 0
    while i < len(chars):
        ch = chars[i]
        if ch in " .ˈˌ'ʲ":
            if ch == " ":
                tokens.append(" ")
            i += 1
            continue
        if ch == "‿":
            tokens.append("‿")
            i += 1
            continue
        if ch in vowels:
            token = ch
            if i + 1 < len(chars) and chars[i + 1] == "\u0303":
                token += "\u0303"
                i += 1
            tokens.append(unicodedata.normalize("NFC", token))
            i += 1
            continue
        if ch == "\u0303":
            i += 1
            continue
        tokens.append(ch)
        i += 1
    return tokens


# Easy sounds stay as 注音. Fuzzy ones get a short English or Chinese anchor
# the first time they show up, then a short glyph.
_PLAIN = {
    "p": "ㄆ", "b": "ㄅ", "t": "ㄊ", "d": "ㄉ", "k": "ㄎ", "g": "ㄍ", "ɡ": "ㄍ",
    "f": "ㄈ", "v": "ㄪ", "s": "ㄙ", "z": "ㄗ", "m": "ㄇ", "n": "ㄋ", "l": "ㄌ",
    "a": "ㄚ", "ɑ": "ㄚ", "i": "ㄧ", "o": "ㄛ", "ɔ": "ㄛ", "j": "ㄧ",
}
_VOWELS = {"a", "ɑ", "e", "ɛ", "i", "o", "ɔ", "u", "y", "ə", "ø", "œ", "ɑ̃", "ɔ̃", "ɛ̃", "œ̃"}
_GLIDES = {"w", "ɥ"}
# Always worth a note. The rest are noted only while the line stays short.
_CORE = {"y", "ʁ", "ʒ", "ʃ", "ɲ", "ø", "œ", "ɥ", "ɑ̃", "ɔ̃", "ɛ̃", "œ̃"}
_LONG = {
    "y": "ㄩ, 嘴唇圓說 ee",
    "u": "ㄨ, oo 像 food",
    "ø": "圓唇ㄝ, nurse 不帶 r",
    "œ": "開圓唇ㄝ",
    "ə": "輕ㄜ",
    "e": "閉ㄝ, say 不滑",
    "ɛ": "開ㄝ, 像 bed",
    "ʁ": "喉嚨漱口",
    "ɑ̃": "ㄤ鼻音, song 不唱 g",
    "ɔ̃": "圓唇鼻音, mon 不唱 n",
    "ɛ̃": "鼻音ㄝ, vin 不唱 n",
    "œ̃": "圓鼻音, 像 un",
    "ʒ": "像 vision 的 s",
    "ʃ": "英文 sh",
    "ɥ": "短ㄩ",
    "w": "像 w",
    "ɲ": "ny, 像你",
}
_SHORT = {
    "y": "ㄩ", "u": "ㄨ", "ø": "圓ㄝ", "œ": "圓ㄝ", "ə": "ㄜ",
    "e": "ㄝ", "ɛ": "ㄝ", "ʁ": "R",
    "ɑ̃": "ㄤ鼻", "ɔ̃": "ㄛ鼻", "ɛ̃": "ㄝ鼻", "œ̃": "圓鼻",
    "ʒ": "J", "ʃ": "sh", "ɥ": "ㄩ", "w": "w", "ɲ": "ny",
}
_HEAD = {"ʁ": "R", "ʒ": "J", "ʃ": "sh", "ɲ": "ny"}


def _note(token: str, seen: set[str], allow_soft: bool) -> str:
    if token not in _LONG:
        return _PLAIN.get(token, token)
    core = token in _CORE
    if token in seen or (not core and not allow_soft):
        return _SHORT[token]
    seen.add(token)
    if token in _HEAD:
        return f"{_HEAD[token]}({_LONG[token]})"
    if token == "ə":
        return "輕ㄜ"
    return f"({_LONG[token]})"


def _syllables(tokens: list[str]) -> list[tuple[list[str], str | None, str | None, list[str]]]:
    syls: list[tuple[list[str], str | None, str | None, list[str]]] = []
    i = 0
    while i < len(tokens):
        if tokens[i] == "‿":
            syls.append((["‿"], None, None, []))
            i += 1
            continue
        onset: list[str] = []
        while i < len(tokens) and tokens[i] not in _VOWELS and tokens[i] not in _GLIDES and tokens[i] != "‿":
            onset.append(tokens[i])
            i += 1
        glide = None
        if i < len(tokens) and tokens[i] in _GLIDES:
            glide = tokens[i]
            i += 1
        vowel = None
        if i < len(tokens) and tokens[i] in _VOWELS:
            vowel = tokens[i]
            i += 1
        coda: list[str] = []
        # Final consonants only. A consonant before another vowel belongs to the next onset.
        while i < len(tokens) and tokens[i] not in _VOWELS and tokens[i] not in _GLIDES and tokens[i] != "‿":
            nxt = tokens[i + 1] if i + 1 < len(tokens) else ""
            if nxt in _VOWELS or nxt in _GLIDES:
                break
            coda.append(tokens[i])
            i += 1
        syls.append((onset, glide, vowel, coda))
    return syls


def _render_word(tokens: list[str], seen: set[str], allow_soft: bool) -> str:
    chunks: list[str] = []
    for onset, glide, vowel, coda in _syllables(tokens):
        if onset == ["‿"]:
            chunks.append("‿(連)" if "‿" not in seen else "‿")
            seen.add("‿")
            continue
        piece = ""
        bridge = onset == ["ʁ"] and bool(chunks)
        if bridge:
            piece += "-"
        for phone in onset:
            piece += _note(phone, seen, allow_soft)
        vowel_text = ""
        if glide == "w" and vowel == "a" and "w" not in seen:
            seen.add("w")
            vowel_text = "ㄨㄚ(像 wa)"
            vowel = None
        elif glide == "w" and vowel:
            vowel_text = "ㄨ"
            seen.add("w")
        elif glide == "ɥ":
            vowel_text = _note("ɥ", seen, allow_soft)
        if vowel:
            vowel_text += _note(vowel, seen, allow_soft)
        if bridge and vowel_text and not vowel_text.startswith("("):
            piece += "-"
        piece += vowel_text
        for phone in coda:
            piece += _note(phone, seen, allow_soft)
        chunks.append(piece)
    return "".join(chunks)


def ipa_to_cue(ipa: str) -> str:
    """One short line: 注音, plus an English anchor the first time a fuzzy sound appears."""
    grouped: list[list[str]] = [[]]
    for token in tokenize_ipa(ipa):
        if token == " ":
            if grouped[-1]:
                grouped.append([])
            continue
        grouped[-1].append(token)
    grouped = [word for word in grouped if word]

    def build(allow_soft: bool, plus: bool) -> str:
        seen: set[str] = set()
        sep = " + " if plus else " "
        return sep.join(_render_word(word, seen, allow_soft) for word in grouped)

    short_phrase = len(grouped) <= 4
    full = build(short_phrase, short_phrase)
    if len(full) <= 72:
        return full
    return build(False, False)


def _tighten(text: str) -> str:
    text = text.replace("「", "").replace("」", "").replace("『", "").replace("』", "")
    text = text.replace("“", "").replace("”", "").replace('"', "")
    text = re.sub(r"（[^）]*）", "", text)
    text = re.sub(r"\([^)]*\)", "", text)
    text = re.sub(r"(?<=[\u4e00-\u9fffㄅ-ㄩ])\s+(?=[\u4e00-\u9fffㄅ-ㄩ])", "", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip(" ，,。；;、")


def shorten_trap(pronunciation: str) -> str:
    match = re.search(r"⚠️\s*(.+)", pronunciation or "", re.S)
    if not match:
        return ""
    text = re.sub(r"\s*\[[^\[\]]+\]\s*$", "", match.group(1))
    text = re.sub(r"\s+", " ", text).strip()
    clause = re.split(r"[；;]", text)[0].strip()
    clause = _tighten(clause)
    clause = clause.replace("單純的", "").replace("最容易把", "").replace("最常見錯誤是", "")
    clause = _tighten(clause)
    liaison = re.search(r"多出\s*\[([^\]]+)\]", match.group(1))
    if liaison and "連音" in clause:
        sound = liaison.group(1).strip()
        return f"連音：[{sound}] 接到下一個母音"
    if "字尾 e 默音" in clause or "字尾的 e 不發音" in clause or clause.startswith("最後的 e 不發音"):
        if "t 要" in clause or "送出 t" in clause:
            return "字尾 e 不唸，t 要唸"
        if len(clause) <= 18:
            return "字尾 e 不唸"
    if len(clause) > 42:
        head = re.split(r"[，,]", clause)[0].strip()
        if 6 <= len(head) <= 42:
            clause = head
        else:
            clause = clause[:40].rstrip("，, ") + "…"
    return clause


def concise_pair(pronunciation: str, ipa: str) -> tuple[str, str]:
    cue = ipa_to_cue(ipa) if ipa else ""
    if not cue:
        cue = _leading_zhuyin(pronunciation)
    return cue, shorten_trap(pronunciation)


def _leading_zhuyin(pronunciation: str) -> str:
    head = re.split(r"[。⚠️]", pronunciation or "")[0]
    head = re.sub(r"（[^）]*）", "", head)
    kept = re.findall(r"[\u3105-\u312f\u31a0-\u31bfRㄪ]+", head)
    return " ".join(kept[:8])
