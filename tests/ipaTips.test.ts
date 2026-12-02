import { describe, expect, it } from "vitest";
import { ACCENT_GUIDE } from "../src/lib/accents";
import { mouthTips, tipFor, tokenizeIpa } from "../src/lib/ipaTips";
import { NASAL_FEEL, NASAL_RULE_SHORT, NASAL_SPELLING_RULE, R_FEEL, SOUNDS } from "../src/lib/sounds";
import { ipaToCue } from "../src/lib/zhuyin";

const SIMPLIFIED = "这说语国学发门后对气从声个会点听选题进还没设汇复习边头条关闭显续稳轻齿圆贴来过时为与里东车长们吗么";

describe("ipa tips", () => {
  it("tokenizes nasals, liaison, and keeps word spaces", () => {
    expect(tokenizeIpa("ʒə te ɑ̃tɑ̃dy")).toContain("ɑ̃");
    expect(tokenizeIpa("sɛ.t‿yn blaɡ")).toContain("‿");
    expect(tokenizeIpa("mɛ a.ʁɛt").filter((token) => token === " ")).toHaveLength(1);
  });

  it("uses a familiar anchor for the tricky sounds", () => {
    expect(tipFor("y")).toMatch(/ㄩ/);
    expect(tipFor("y")).toMatch(/ee/);
    expect(tipFor("p")).toMatch(/p/);
    expect(tipFor("u")).toMatch(/food|oo/);
    expect(tipFor("ʁ")).toMatch(/漱口/);
    expect(tipFor("ʒ")).toMatch(/vision/);
    expect(tipFor("ʃ")).toMatch(/sh/);
    expect(tipFor("e")).toMatch(/say/);
    expect(tipFor("ɛ")).toMatch(/bed/);
    expect(tipFor("ɑ̃")).toMatch(/long|ng/);
    expect(tipFor("ɛ̃")).toMatch(/ㄝ|vin|in/);
  });

  it("keeps each tip to one short line", () => {
    for (const sound of SOUNDS) {
      expect(sound.tip.length).toBeLessThan(42);
      expect(sound.tip).not.toMatch(/[这说语国学发]/);
      for (const char of SIMPLIFIED) expect(sound.tip.includes(char)).toBe(false);
    }
  });

  it("shows y and the nasal on Tu mens, and a silent e on arrête", () => {
    const mens = mouthTips("Tu mens", "ty mɑ̃").map((tip) => tip.symbol);
    expect(mens).toContain("y");
    expect(mens).toContain("ɑ̃");
    const stop = mouthTips("Mais arrête !", "mɛ a.ʁɛt");
    expect(stop.some((tip) => tip.text.includes("字尾 e 不唸"))).toBe(true);
    expect(stop.some((tip) => tip.symbol === "ʁ")).toBe(true);
    const accord = mouthTips("D'accord", "da.kɔʁ").map((tip) => tip.text).join(" ");
    expect(accord).toMatch(/字尾 d 不唸/);
    expect(mouthTips("Oh là là", "o la la").some((tip) => tip.text.includes("不唸"))).toBe(false);
  });

  it("mixes zhuyin with an English anchor on fuzzy sounds", () => {
    expect(ipaToCue("o la la")).toBe("ㄛ + ㄌㄚ + ㄌㄚ");
    expect(ipaToCue("ty mɑ̃")).toContain("嘴唇圓說 ee");
    expect(ipaToCue("ty mɑ̃")).toContain("song 不唱 g");
    expect(ipaToCue("mɛ a.ʁɛt")).toContain("喉嚨漱口");
    expect(ipaToCue("ʒi kʁwa pa")).toContain("vision");
    expect(ipaToCue("sɛ.t‿yn blaɡ")).toContain("‿");
    expect(ipaToCue("dø")).toContain("nurse");
  });

  it("writes nasal and accent guidance in Traditional Chinese", () => {
    const copy = [NASAL_RULE_SHORT, NASAL_SPELLING_RULE, NASAL_FEEL, R_FEEL, ...ACCENT_GUIDE.map((item) => item.text)].join("\n");
    for (const char of SIMPLIFIED) expect(copy.includes(char)).toBe(false);
    expect(NASAL_SPELLING_RULE).toContain("ɑ̃");
    expect(NASAL_SPELLING_RULE).toContain("un");
    expect(ACCENT_GUIDE.some((item) => item.chars.includes("é"))).toBe(true);
  });
});
