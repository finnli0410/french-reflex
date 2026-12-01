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


def ipa_to_cue(ipa: str) -> str:
    """注音 reading. Spaces follow the IPA words; ‿ stays glued to the liaison."""
    pieces: list[str] = []
    buf: list[str] = []

    def flush() -> None:
        if buf:
            pieces.append("".join(buf))
            buf.clear()

    for token in tokenize_ipa(ipa):
        if token == " ":
            flush()
            continue
        if token == "‿":
            buf.append("‿")
            continue
        zh = zh_for(token)
        buf.append(zh or token)
    flush()
    return " ".join(piece for piece in pieces if piece)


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
