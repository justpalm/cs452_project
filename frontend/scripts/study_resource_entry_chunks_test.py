import unittest

from study_resource_entry_chunks import build_entry_page


def unit(number, text, anchor, kind="paragraph", headings=None):
    return {
        "number": number,
        "text": text,
        "anchor": anchor,
        "kind": kind,
        "headings": headings or [],
    }


class EntryChunkingTests(unittest.TestCase):
    def test_groups_at_most_two_paragraphs_and_repeats_entry_context(self):
        page = {
            "path": "bd/faith",
            "section": "bd",
            "chapter": 1,
            "htmlSha256": "a" * 64,
            "units": [unit(n, f"Paragraph {n}.", f"p{n}") for n in range(1, 4)],
        }

        result = build_entry_page(page, "Faith")

        self.assertEqual([(chunk["start_unit"], chunk["end_unit"]) for chunk in result["chunks"]],
                         [(1, 2), (3, 3)])
        self.assertTrue(all(chunk["text"].startswith("Bible Dictionary — Faith\n\n")
                            for chunk in result["chunks"]))
        self.assertEqual([chunk["paragraph_count"] for chunk in result["chunks"]], [2, 1])
        self.assertEqual([unit["anchor"] for unit in result["units"]], ["p1", "p2", "p3"])

    def test_heading_change_and_table_rows_are_separate_boundaries(self):
        headings = [{"level": 2, "text": "Meaning"}]
        page = {
            "path": "bd/faith",
            "section": "bd",
            "chapter": 1,
            "htmlSha256": "b" * 64,
            "units": [
                unit(1, "First.", "p1", headings=headings),
                unit(2, "Second.", "p2", headings=headings),
                unit(3, "Row: Value", "p3", "table-row", headings=headings),
                unit(4, "Other meaning.", "p4", headings=[{"level": 2, "text": "Use"}]),
            ],
        }

        result = build_entry_page(page, "Faith")

        self.assertEqual([(chunk["start_unit"], chunk["end_unit"]) for chunk in result["chunks"]],
                         [(1, 2), (3, 3), (4, 4)])
        self.assertEqual(result["chunks"][1]["paragraph_count"], 0)
        self.assertIn("— Meaning\n\nFirst.", result["chunks"][0]["text"])
        self.assertIn("— Use\n\nOther meaning.", result["chunks"][2]["text"])
        self.assertEqual([unit["boundary"] for unit in result["units"]],
                         ["bd/faith/0", "bd/faith/0", "bd/faith/1", "bd/faith/2"])

    def test_rejects_empty_or_out_of_scope_entries(self):
        for section, units in (("gs", []), ("tg", [unit(1, "Text.", "p1")])):
            with self.subTest(section=section):
                with self.assertRaises(ValueError):
                    build_entry_page({
                        "path": f"{section}/entry",
                        "section": section,
                        "chapter": 1,
                        "htmlSha256": "c" * 64,
                        "units": units,
                    }, "Entry")

    def test_rejects_invalid_entry_ordinals(self):
        page = {
            "path": "gs/faith",
            "section": "gs",
            "chapter": 0,
            "htmlSha256": "d" * 64,
            "units": [unit(1, "Text.", "p1")],
        }
        with self.assertRaises(ValueError):
            build_entry_page(page, "Faith")


if __name__ == "__main__":
    unittest.main()
