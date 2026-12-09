"""Independent, network-free requirements for the new source collector."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from unittest.mock import patch
from scripture_collection import BOOKS, ChurchScriptureCollector, digest, json_bytes, save_once


def page(body, title="Genesis 1", path="ot/gen/1"):
    return f'<html><head><title>{title}</title><link rel="canonical" href="https://www.churchofjesuschrist.org/study/scriptures/{path}?lang=eng"></head><body><article><header><p>Excluded summary</p></header><div class="body-block">{body}</div></article></body></html>'


def verse(number, text="Source text."):
    return f'<p class="verse" id="p{number}"><span class="verse-number">{number} </span>{text}</p>'


class ExtractionTests(TestCase):
    def setUp(self):
        self.collector = ChurchScriptureCollector("unused-offline-test-folder")
        self.entry = {"path": "ot/gen/1", "unitKind": "verse"}

    def extract(self, body):
        return self.collector.extract_content(self.entry, page(body))

    def test_keep_linked_words_italics_and_punctuation_remove_only_markers(self):
        body = verse(1, 'In <a class="study-note-ref"><sup class="marker">a</sup>the <i>beginning</i></a> God <a>created</a> the heaven and the earth.')
        result = self.extract(body)
        self.assertEqual(result["units"][0]["text"], "In the beginning God created the heaven and the earth.")
        self.assertEqual(result["units"][0]["anchor"], "p1")

    def test_no_note_text_navigation_or_media_controls_in_source(self):
        body = verse(1, '<span data-pointer-type="media"><button>Play video</button></span>Keep this.')
        body += '<aside><p id="note1_a_p1">Exclude footnote.</p></aside>'
        self.assertEqual([u["text"] for u in self.extract(body)["units"]], ["Keep this."])

    def test_reject_gaps_duplicates_reordering_and_misleading_visible_number(self):
        for body in [verse(1) + verse(3), verse(1) + verse(1), verse(2) + verse(1),
                     '<p class="verse" id="p1"><span class="verse-number">2</span>Wrong</p>']:
            with self.subTest(body=body), self.assertRaises(ValueError):
                self.extract(body)

    def test_empty_corrupt_or_unexpected_body_fails(self):
        for body in [verse(1, ""), verse(1, "\ufffd"), verse(1, "bad\u0080"),
                     verse(1) + '<p id="unexpected">Do not silently drop me.</p>']:
            with self.subTest(body=body), self.assertRaises(ValueError):
                self.extract(body)

    def test_unicode_preserved_and_normalization_is_nfc(self):
        result = self.extract(verse(1, '  cafe\u0301\n <a>God\u2019s</a>\u00a0word. '))
        self.assertEqual(result["units"][0]["text"], "caf\u00e9 God\u2019s word.")

    def test_supplemental_source_prose_is_preserved_without_inventing_verses(self):
        body = '<p class="usx-cd" id="study_summary1">Exclude editorial summary.</p>'
        body += verse(1, 'First sentence.<span class="answer">Second sentence.</span>')
        body += '<p id="p2">Source account after the verses.</p><p class="closing" id="closing1">Source closing.</p>'
        result = self.extract(body)
        self.assertEqual(len(result["units"]), 1)
        self.assertEqual(result["units"][0]["text"], 'First sentence. Second sentence.')
        self.assertEqual([u["text"] for u in result["supplements"]], ['Source account after the verses.', 'Source closing.'])
        with self.assertRaises(ValueError):
            self.extract(verse(1) + '<p id="p3">Missing supplemental paragraph.</p>')

    def test_facsimile_keeps_description_not_image_and_does_not_invent_figures(self):
        entry = {"path": "pgp/abr/fac-3", "unitKind": "paragraph"}
        body = '<figure><img alt="Do not ingest image description"><p id="figure1_title1">Explanation</p>'
        body += ''.join(f'<p id="figure1_p{i}">{"Fig. " + str(i) if i < 7 else "Concluding description"}.</p>' for i in range(1, 8)) + '</figure>'
        result = self.collector.extract_content(entry, page(body, "Facsimile 3", "pgp/abr/fac-3"))
        self.assertEqual(len(result["units"]), 7)
        self.assertEqual(result["units"][-1]["anchor"], "figure1_p7")
        self.assertEqual(result["units"][-1]["text"], "Concluding description.")
        with self.assertRaises(ValueError):
            self.collector.extract_content(entry, page(body.replace('<p id="figure1_p7">Concluding description.</p>', ''), "Facsimile 3", "pgp/abr/fac-3"))

    def test_declaration_keeps_unusual_closing_and_section_boundaries(self):
        entry = {"path": "dc-testament/od/2", "unitKind": "paragraph"}
        body = ''.join(f'<p id="p{i}">Paragraph {i}.</p>' for i in range(1, 12))
        body += '<p id="closing1">Sincerely yours,</p><section id="sec1">'
        body += ''.join(f'<p id="p{i}">Paragraph {i}.</p>' for i in range(12, 19)) + '</section>'
        result = self.collector.extract_content(entry, page(body, "Official Declaration 2", "dc-testament/od/2"))
        self.assertEqual(len(result["units"]), 19)
        self.assertEqual(result["units"][11]["anchor"], "closing1")
        self.assertEqual(result["units"][12]["number"], 13)
        self.assertEqual(result["units"][12]["anchor"], "p12")
        self.assertEqual(result["units"][12]["boundary"], "dc-testament/od/2#sec1")

    def test_http_success_with_wrong_canonical_chapter_is_not_valid_content(self):
        with self.assertRaisesRegex(ValueError, "Canonical source mismatch"):
            self.collector.extract_content(self.entry, page(verse(1), path="ot/gen/2"))


class InventoryAndCacheTests(TestCase):
    def test_inventory_matches_all_books_excludes_study_aids_and_foreign_links(self):
        def toc(collection):
            paths = [f'{collection}/{book}/{i}' for book, count in BOOKS[collection].items() for i in range(1, count + 1)]
            if collection == "pgp":
                paths += [f'pgp/abr/fac-{i}' for i in range(1, 4)]
            return ''.join(f'<a href="/study/scriptures/{path}?lang=eng">chapter</a>' for path in paths) + '<a href="https://example.org/study/scriptures/ot/fake/1">foreign</a><a href="/study/scriptures/jst/gen/1">JST</a>'
        collector = ChurchScriptureCollector("unused")
        with patch.object(collector, "page", side_effect=toc):
            manifest = collector.discover_pages()
        self.assertEqual(len(manifest), 1348)
        self.assertEqual(sum(e["unitKind"] == "paragraph" for e in manifest), 5)
        with patch.object(collector, "page", return_value="<html></html>"), self.assertRaises(ValueError):
            collector.discover_pages()

    def test_offline_is_default_and_modified_cache_fails_closed(self):
        with TemporaryDirectory() as folder:
            collector = ChurchScriptureCollector(folder)
            with patch("requests.Session") as network:
                with self.assertRaisesRegex(ValueError, "network requires --fetch"):
                    collector.page("ot/gen/1")
                network.assert_not_called()
            cached = Path(folder) / "pages/ot__gen__1.html"
            cached.parent.mkdir()
            data = page(verse(1)).encode("utf8")
            cached.write_bytes(data)
            cached.with_suffix('.receipt.json').write_bytes(json_bytes({"url": "https://www.churchofjesuschrist.org/study/scriptures/ot/gen/1?lang=eng", "sha256": digest(data)}))
            self.assertEqual(collector.page("ot/gen/1"), data.decode('utf8'))
            cached.write_bytes(data + b'changed')
            with self.assertRaisesRegex(ValueError, "Cache integrity"):
                collector.page("ot/gen/1")

    def test_paths_cannot_escape_scope_or_local_cache(self):
        collector = ChurchScriptureCollector("unused")
        for path in ["../../secret", "bofm/moro/7", "https://example.org", "ot/gen/1?lang=fra"]:
            with self.subTest(path=path), self.assertRaises(ValueError):
                collector.page(path)

    def test_redirect_or_http_failure_stops_without_retry_or_cache_write(self):
        for status in [302, 429, 503]:
            with self.subTest(status=status), TemporaryDirectory() as folder, patch("requests.Session") as factory:
                session = factory.return_value.__enter__.return_value
                session.get.return_value.status_code = status
                collector = ChurchScriptureCollector(folder, fetch=True)
                with self.assertRaisesRegex(ValueError, f"HTTP {status}"):
                    collector.page("ot/gen/1")
                self.assertEqual(session.get.call_count, 1)
                self.assertFalse(session.get.call_args.kwargs["allow_redirects"])
                self.assertEqual(list(Path(folder).iterdir()), [])

    def test_snapshot_artifacts_cannot_be_silently_replaced(self):
        with TemporaryDirectory() as folder:
            target = Path(folder) / "manifest.json"
            save_once(target, b'original')
            save_once(target, b'original')
            with self.assertRaisesRegex(ValueError, "Refusing to replace"):
                save_once(target, b'changed')
            self.assertEqual(target.read_bytes(), b'original')


if __name__ == "__main__":
    main()
