"""Synthetic layout/normalization checks; no source PDF or credentials needed."""
from pathlib import Path
import runpy
import unittest

parser = runpy.run_path(str(Path(__file__).with_name("extract-moroni-sample.py")))


class ParserTests(unittest.TestCase):
    def test_wrap_hyphens_and_soft_hyphens(self):
        for marker in ["-", "\u00ad"]:
            text, repairs = parser["join_lines"]([{"text": "continu" + marker}, {"text": "ally"}])
            self.assertEqual(text, "continually")
            self.assertEqual(len(repairs), 1)

    def test_punctuation_and_whole_words_survive(self):
        text, repairs = parser["join_lines"]([{"text": "faith-filled\u00a0words—"}, {"text": " next line."}])
        self.assertEqual(text, "faith-filled words— next line.")
        self.assertEqual(repairs, [])

    def test_remove_only_small_footnote_letters(self):
        line = {"spans": [{"size": 10.3, "text": "with "},
                          {"size": 6, "text": "a\u200a"}, {"size": 10.3, "text": "faith"}]}
        self.assertEqual(parser["clean_line"](line), "with faith")

    def test_unrecognized_small_text_fails_closed(self):
        with self.assertRaises(ValueError):
            parser["clean_line"]({"spans": [{"size": 6, "text": "word"}]})


if __name__ == "__main__":
    unittest.main()
