"""Synthetic source-layout checks. No network or retained speech needed."""
from pathlib import Path
import runpy
import unittest

parser = runpy.run_path(str(Path(__file__).with_name("extract-uchtdorf-sample.py")))


def extract(body):
    return parser["extract_paragraphs"](parser["parse_document"](
        '<p>Navigation</p><div class="individual-speech__content">'
        '<h2 class="wp-block-heading" id="h-real">Heading</h2>' + body + '</div><p>Notes</p>'))


class ByuParserTests(unittest.TestCase):
    def test_only_body_paragraphs_no_headings_or_notes(self):
        result = extract('<p class="wp-block-paragraph">A <em>faithful</em>&nbsp;life.</p>')
        self.assertEqual(result, [{"number": 1, "text": "A faithful life.", "section_anchor": "h-real"}])

    def test_recognized_footnotes_removed_without_removing_words(self):
        result = extract('<p class="wp-block-paragraph">Hope<sup><a class="individual-speech__footnote-ref">1</a></sup>.</p>')
        self.assertEqual(result[0]["text"], "Hope.")
        with self.assertRaises(ValueError):
            extract('<p class="wp-block-paragraph">Text<sup>word</sup>.</p>')

    def test_list_attaches_to_introducing_unit_not_extra_paragraphs(self):
        result = extract('<p class="wp-block-paragraph">Consider:</p><ul class="wp-block-list">'
                         '<li>First&nbsp;item</li><li>Second <strong>item</strong></li></ul>')
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["text"], "Consider:\n\nFirst item\nSecond item")

    def test_terminal_copyright_is_not_a_speech_paragraph(self):
        content = '<p class="wp-block-paragraph">Amen.</p>'
        footer = '<p class="wp-block-paragraph">© by Intellectual Reserve, Inc. All rights reserved.</p>'
        self.assertEqual(len(extract(content + footer)), 1)
        with self.assertRaises(ValueError):
            extract(content + footer + content)

    def test_reject_orphan_list_unknown_blocks_and_duplicate_headings(self):
        for body in ['<ul class="wp-block-list"><li>Orphan</li></ul>', '<figure>Quote</figure>',
                     '<h2 class="wp-block-heading" id="h-real">Duplicate</h2>']:
            with self.assertRaises(ValueError):
                extract(body)


if __name__ == "__main__":
    unittest.main()
