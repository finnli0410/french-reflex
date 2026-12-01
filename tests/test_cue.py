import unittest

from scripts.cue import concise_pair, ipa_to_cue, shorten_trap


OH = (
    "ㄛ　ㄌㄚ　ㄌㄚ（像英文 oh + la-la；三個音都是純母音，不要滑成ㄠ）。"
    "重音在最後一個 là，可稍拉長。⚠️「Oh」是單純的 ㄛ，不是「喔ㄡ」或英文 ow；"
    "là 的 à 是開口 ㄚ，不要用中文「辣」的降調。[o la la]"
)


class CueTests(unittest.TestCase):
    def test_oh_la_la_is_short_zhuyin(self):
        cue, trap = concise_pair(OH, "o la la")
        self.assertEqual(cue, "ㄛ ㄌㄚ ㄌㄚ")
        self.assertIn("不是", trap)
        self.assertLessEqual(len(trap), 42)
        self.assertNotIn("降調", trap)

    def test_liaison_trap_is_one_line(self):
        trap = shorten_trap("⚠️ C'est+immonde 連音：C'est 的字尾多出 [t]，接到下個字的母音；字尾 e 默音。 [sɛt imɔ̃d]")
        self.assertEqual(trap, "連音：[t] 接到下一個母音")

    def test_ipa_nasal_and_liaison_marks(self):
        self.assertEqual(ipa_to_cue("sɛ.t‿yn blaɡ"), "ㄙㄝㄊ‿ㄩㄋ ㄅㄌㄚㄍ")
        self.assertIn("ㄤ", ipa_to_cue("ty mɑ̃"))
        self.assertIn("R", ipa_to_cue("mɛ a.ʁɛt"))


if __name__ == "__main__":
    unittest.main()
