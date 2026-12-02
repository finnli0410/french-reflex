import { describe, expect, it } from "vitest";
import data from "../public/data/phrases.json";
import { accentGuide, accentInfo } from "../src/lib/accents";
import { copyFor, staticCopyStrings } from "../src/lib/copy";
import { englishCue, mouthTips } from "../src/lib/ipaTips";
import { resolveLocale } from "../src/lib/locale";
import { findNasalSpellings, PAIRS } from "../src/lib/nasal";
import { nasalLines, REST_POSE, SOUNDS } from "../src/lib/sounds";
import { TIP_EN } from "../src/lib/tipEn";

const CJK = /[\u4e00-\u9fff\u3400-\u4dbf\u3100-\u312f]/;

function store(values: Record<string, string | null>) {
  return { getItem: (key: string) => values[key] ?? null };
}

describe("language toggle", () => {
  it("keeps existing learners in Chinese and starts others in English", () => {
    expect(resolveLocale(store({ "french-reflex-locale": "en" }), "zh-TW")).toBe("en");
    expect(resolveLocale(store({ "french-reflex-locale": "zh" }), "en-US")).toBe("zh");
    expect(resolveLocale(store({ "french-reflex-v1": "{}" }), "en-US")).toBe("zh");
    expect(resolveLocale(store({}), "en-US")).toBe("en");
    expect(resolveLocale(store({}), "zh-Hant")).toBe("zh");
    expect(resolveLocale(store({}), "")).toBe("zh");
  });

  it("switches the visible strings and keeps Chinese wording", () => {
    const zh = copyFor("zh");
    const en = copyFor("en");
    expect(zh.gradeMiss).toBe("不會");
    expect(zh.gradeHard).toBe("有點想不起來");
    expect(zh.gradeKnown).toBe("秒答");
    expect(zh.homeTitle).toBe("佳霏，今天練一輪就好");
    expect(zh.speedNormal).toBe("正常");
    expect(zh.speedSlow).toBe("慢");
    expect(en.gradeMiss).toBe("Don't know");
    expect(en.gradeHard).toBe("Almost");
    expect(en.gradeKnown).toBe("Instant");
    expect(en.speedNormal).toBe("Normal");
    expect(en.speedSlow).toBe("Slow");
    expect(en.mcqHear).toBe("Hear the French, pick the English");
    for (const text of staticCopyStrings("en")) expect(text).not.toMatch(CJK);
  });

  it("writes English sound tips and rules with no Chinese", () => {
    for (const sound of [...SOUNDS, REST_POSE]) {
      expect(TIP_EN[sound.id], sound.id).toBeTruthy();
      expect(TIP_EN[sound.id]).not.toMatch(CJK);
    }
    expect(TIP_EN["ʒ"]).toMatch(/vision/);
    expect(TIP_EN.y).toMatch(/ee/);
    expect(TIP_EN["ø"]).toMatch(/nurse/);
    expect(TIP_EN["ɔ̃"]).toMatch(/nose/);
    const tips = mouthTips("Mais arrête !", "mɛ a.ʁɛt", "en").map((tip) => tip.text).join(" ");
    expect(tips).toMatch(/silent/);
    expect(tips).not.toMatch(CJK);
    expect(mouthTips("Mais arrête !", "mɛ a.ʁɛt").some((tip) => tip.text.includes("字尾 e 不唸"))).toBe(true);
    expect(englishCue("ʒə")).toMatch(/vision/);
    expect(englishCue("o la la")).toMatch(/oh/i);
    expect(englishCue("ʒə")).not.toMatch(CJK);
    const nasal = [
      ...Object.values(nasalLines("en")),
      ...PAIRS.map((pair) => pair.noteEn),
      ...findNasalSpellings("bonne", "en").map((hit) => hit.text),
      ...accentGuide("en").map((item) => `${item.title} ${item.text}`),
      accentInfo("é", "en")?.text ?? "",
    ].join("\n");
    expect(nasal).not.toMatch(CJK);
    expect(nasalLines("zh").short).toContain("bonne");
    expect(accentInfo("é")?.text).toContain("ㄟ");
  });

  it("stores an English meaning and example for every phrase", () => {
    expect(data.phrases.length).toBeGreaterThan(500);
    for (const phrase of data.phrases) {
      expect(phrase.en.trim(), phrase.id).not.toBe("");
      expect(phrase.exampleEn.trim(), phrase.id).not.toBe("");
      expect(phrase.trapEn.trim(), phrase.id).not.toBe("");
      expect(phrase.en, phrase.id).not.toMatch(CJK);
      expect(phrase.exampleEn, phrase.id).not.toMatch(CJK);
      expect(phrase.trapEn, phrase.id).not.toMatch(CJK);
      for (const char of "这说语国学发门后对气从声个会") expect(phrase.cue.includes(char), phrase.id).toBe(false);
    }
    const tabs = new Set(data.tabs.map((tab) => tab.label));
    expect(tabs.has("職場法文")).toBe(true);
    expect(tabs.has("租房法文")).toBe(true);
    const work = data.phrases.filter((phrase) => phrase.tabId === "au-bureau");
    const rent = data.phrases.filter((phrase) => phrase.tabId === "louer-un-appart");
    expect(work.length).toBeGreaterThanOrEqual(25);
    expect(rent.length).toBeGreaterThanOrEqual(25);
    expect(data.phrases.some((phrase) => phrase.id === "reactions-potins--oh-la-la")).toBe(true);
    const mens = data.phrases.find((phrase) => phrase.expression === "Tu mens");
    expect(mens?.cue).toContain("ee");
    expect(mens?.cue).toContain("鼻");
  });
});
