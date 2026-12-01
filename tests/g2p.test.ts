import { describe, expect, it } from "vitest";
import { g2pPhrase, g2pWord } from "../src/lib/g2p";
import { findNasalSpellings } from "../src/lib/nasal";

describe("g2p", () => {
  it("marks nasals only when n/m closes the syllable", () => {
    expect(g2pWord("bon").ipa).toBe("bɔ̃");
    expect(g2pWord("bonne").ipa).toBe("bɔn");
    expect(g2pWord("an").ipa).toBe("ɑ̃");
    expect(g2pWord("Anne").ipa).toBe("an");
    expect(g2pWord("vin").ipa).toBe("vɛ̃");
    expect(g2pWord("vine").ipa).toBe("vin");
    expect(g2pWord("plein").ipa).toBe("plɛ̃");
    expect(g2pWord("pleine").ipa).toBe("plɛn");
    expect(g2pWord("ami").ipa).toBe("ami");
    expect(g2pWord("année").ipa).toBe("ane");
  });

  it("reads the common digraphs", () => {
    expect(g2pWord("ou").ipa).toBe("u");
    expect(g2pWord("oui").ipa).toBe("wi");
    expect(g2pWord("eau").ipa).toBe("o");
    expect(g2pWord("chaud").ipa).toBe("ʃo");
    expect(g2pWord("chat").ipa).toBe("ʃa");
    expect(g2pWord("agneau").ipa).toBe("aɲo");
    expect(g2pWord("que").ipa).toBe("kə");
    expect(g2pWord("nation").ipa).toBe("nasjɔ̃");
    expect(g2pWord("fille").ipa).toBe("fij");
    expect(g2pWord("ville").ipa).toBe("vil");
    expect(g2pWord("deux").ipa).toBe("dø");
    expect(g2pWord("peur").ipa).toBe("pœʁ");
    expect(g2pWord("tu").ipa).toBe("ty");
    expect(g2pWord("je").ipa).toBe("ʒə");
    expect(g2pWord("rue").ipa).toBe("ʁy");
    expect(g2pWord("un").ipa).toBe("ɛ̃");
  });

  it("drops verb -ent and keeps liaison basics", () => {
    expect(g2pWord("parlent").ipa).toBe("paʁl");
    expect(g2pPhrase("les amis").ipa).toBe("lez‿ami");
    expect(g2pPhrase("et ami").ipa).toBe("e ami");
    expect(g2pPhrase("c'est une").ipa).toBe("sɛt‿yn");
    expect(g2pPhrase("les huit").ipa).toBe("le ɥit");
    expect(g2pPhrase("bon ami").ipa).toBe("bɔ̃n‿ami");
  });
});

describe("nasal spelling notes", () => {
  it("explains bon versus bonne", () => {
    const bon = findNasalSpellings("bon");
    const bonne = findNasalSpellings("bonne");
    expect(bon.some((hit) => hit.nasal && hit.symbol === "ɔ̃")).toBe(true);
    expect(bonne.some((hit) => hit.nasal)).toBe(false);
    expect(findNasalSpellings("vin").some((hit) => hit.symbol === "ɛ̃")).toBe(true);
    expect(findNasalSpellings("année").every((hit) => !hit.nasal)).toBe(true);
  });
});
