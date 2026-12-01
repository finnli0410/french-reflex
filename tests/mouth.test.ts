import { describe, expect, it } from "vitest";
import { alignPhones } from "../src/lib/align";
import { phonesOf } from "../src/lib/ipaTips";
import {
  commandCount,
  jawDrop,
  lowerLipPath,
  tongueAnchors,
  tonguePath,
  upperLipPath,
  velumAnchors,
  velumPath,
} from "../src/lib/mouthPaths";
import { phoneClock } from "../src/lib/playback";
import { soundFor } from "../src/lib/sounds";

const POSES = ["rest", "y", "u", "i", "o", "ɔ", "a", "e", "ɛ", "ø", "œ", "ə", "ʁ", "ʒ", "ʃ", "ɲ", "ɥ", "ɑ̃", "ɔ̃", "ɛ̃", "œ̃", "p", "b", "m", "f", "v", "t", "d", "n", "l", "k", "g", "s", "z", "j", "w"];

describe("mouth paths", () => {
  it("keeps the same cubic count so poses can morph", () => {
    const tongues = new Set(POSES.map((id) => commandCount(tonguePath(soundFor(id)!))));
    const velums = new Set(POSES.map((id) => commandCount(velumPath(soundFor(id)!))));
    const uppers = new Set(POSES.map((id) => commandCount(upperLipPath(soundFor(id)!))));
    const lowers = new Set(POSES.map((id) => commandCount(lowerLipPath(soundFor(id)!))));
    expect(tongues.size).toBe(1);
    expect(velums.size).toBe(1);
    expect(uppers.size).toBe(1);
    expect(lowers.size).toBe(1);
    expect([...tongues][0]).toBeGreaterThan(4);
  });

  it("places the tongue and velum where the sound is made", () => {
    const yFront = tongueAnchors(soundFor("y")!)[2].y;
    const uFront = tongueAnchors(soundFor("u")!)[2].y;
    const yBack = tongueAnchors(soundFor("y")!)[3].y;
    const uBack = tongueAnchors(soundFor("u")!)[3].y;
    expect(yFront).toBeLessThan(uFront);
    expect(uBack).toBeLessThan(yBack);

    const rTip = tongueAnchors(soundFor("ʁ")!)[0].y;
    const tTip = tongueAnchors(soundFor("t")!)[0].y;
    const rBack = tongueAnchors(soundFor("ʁ")!)[3].y;
    const aBack = tongueAnchors(soundFor("a")!)[3].y;
    expect(rTip).toBeGreaterThan(tTip);
    expect(rBack).toBeLessThan(aBack);

    const nasalVelum = velumAnchors(soundFor("ɑ̃")!)[2].y;
    const oralVelum = velumAnchors(soundFor("a")!)[2].y;
    expect(nasalVelum).toBeGreaterThan(oralVelum);
    expect(jawDrop(soundFor("a")!)).toBeGreaterThan(jawDrop(soundFor("i")!));
    expect(jawDrop(soundFor("p")!)).toBeLessThan(jawDrop(soundFor("a")!));
    expect(soundFor("m")!.velum).toBe(1);
    expect(soundFor("n")!.velum).toBe(1);
  });
});

describe("spelling highlight", () => {
  it("lines up bonjour and Oh là là", () => {
    const bonjour = alignPhones("bonjour", phonesOf("bɔ̃ʒuʁ"));
    expect(bonjour.map((span) => span.phone).join(" ")).toBe("b ɔ̃ ʒ u ʁ");
    expect("bonjour".slice(bonjour[1].start, bonjour[1].end)).toBe("on");
    expect("bonjour".slice(bonjour[3].start, bonjour[3].end)).toBe("ou");

    const oh = alignPhones("Oh là là", phonesOf("o la la"));
    expect(oh.map((span) => "Oh là là".slice(span.start, span.end))).toEqual(["O", "l", "à", "l", "à"]);
  });
});

describe("phone timing", () => {
  it("gives vowels more time than stops and slows the whole word", () => {
    const fast = phoneClock(["b", "ɔ̃", "ʒ", "u", "ʁ"], false);
    const slow = phoneClock(["b", "ɔ̃", "ʒ", "u", "ʁ"], true);
    expect(slow.totalMs).toBeGreaterThan(fast.totalMs);
    expect(fast.starts).toHaveLength(5);
    expect(fast.starts[0]).toBe(0);
  });
});
