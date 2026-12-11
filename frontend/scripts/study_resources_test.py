"""Offline contracts for the bounded Study Resources inspection adapter."""
import hashlib
from pathlib import Path
import tempfile
import unittest
import runpy

from scripture_collection import json_bytes, save_once
from study_resources import StudyResourcesCollector, source_article

stages = runpy.run_path(str(Path(__file__).with_name('collect-study-resources.py')))


def article(body):
    return '<article data-uri="/scriptures/gs/test" data-content-type="topic">' + body + '</article>'


class StudyResourcesTests(unittest.TestCase):
    def test_nested_indexes_are_replaced_by_deduplicated_leaves(self):
        class Cached(StudyResourcesCollector):
            def page(self, path):
                return ('<article data-uri="/scriptures/jst/jst-gen" data-content-type="table-of-contents">'
                        '<a href="/study/scriptures/jst/jst-gen/9?lang=eng">Genesis 9</a>'
                        '<a href="/study/scriptures/jst/jst-gen/14?lang=eng">Genesis 14</a>'
                        '<a href="/study/scriptures/ot/gen/9?lang=eng">Cross reference</a></article>')
        inventory = [{'path': path, 'section': 'jst', 'title': path}
                     for path in ('jst/jst-gen', 'jst/jst-gen/9')]
        leaves, indexes = stages['leaf_inventory'](Cached('.'), inventory)
        self.assertEqual(indexes, ['jst/jst-gen'])
        self.assertEqual({e['path'] for e in leaves}, {'jst/jst-gen/9', 'jst/jst-gen/14'})

    def test_structured_tables_preserve_empty_cells_and_spans(self):
        tables = stages['structured_tables'](source_article(article(
            '<table><tr><th colspan="2">Gospels</th></tr>'
            '<tr><td><p id="p1">John 3:16</p></td><td></td></tr></table>')))
        self.assertEqual(tables[0][0][0]['colspan'], '2')
        self.assertEqual(tables[0][1][0]['paragraphs'], [{'anchor': 'p1', 'text': 'John 3:16'}])
        self.assertEqual(tables[0][1][1]['text'], '')

    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.collector = StudyResourcesCollector(self.folder.name)
        self.entry = {'path': 'gs/test', 'title': 'Test', 'section': 'gs'}

    def test_link_words_unicode_and_references_survive(self):
        result = self.collector.extract_content(self.entry, article(
            '<p id="p1">Love <a data-pointer-type="scripture">Moro. 7:47</a>'
            '<sup>a</sup> — café<br>today.</p>'))
        self.assertEqual(result['units'][0]['text'], 'Love Moro. 7:47 — café today.')
        chunk = result['chunks'][0]
        self.assertEqual(chunk['content_hash'], hashlib.sha256(chunk['text'].encode()).hexdigest())
        self.assertTrue(chunk['citation_url'].endswith('?lang=eng#p1'))

    def test_whole_units_and_short_tail(self):
        result = self.collector.extract_content(self.entry, article(
            ''.join(f'<p id="p{n}">Paragraph {n}</p>' for n in range(1, 5))))
        self.assertEqual([(c['start_unit'], c['end_unit']) for c in result['chunks']], [(1, 3), (4, 4)])
        self.assertEqual(result['chunks'][0]['text'], 'Paragraph 1\n\nParagraph 2\n\nParagraph 3')

    def test_tables_figures_and_empty_cells_are_explicit(self):
        result = self.collector.extract_content(self.entry, article(
            '<table><tr><td><p id="p1"></p></td><td><p id="p2">Date</p></td></tr></table><figure/>'))
        self.assertEqual(result['emptyParagraphAnchors'], ['p1'])
        self.assertEqual(result['units'][0]['anchor'], 'p2')
        self.assertEqual((result['tables'], result['figures']), (1, 1))
        self.assertEqual(result['status'], 'needs-structure-review')

    def test_index_is_not_claimed_as_prepared(self):
        result = self.collector.extract_content(self.entry, article('<h1>Index</h1>'))
        self.assertEqual(result['chunks'], [])
        self.assertEqual(result['status'], 'needs-structure-review')

    def test_maps_and_photos_cannot_be_prepared(self):
        for section in ('bible-maps', 'bible-photos', 'history-maps', 'history-photos'):
            with self.assertRaisesRegex(ValueError, 'excluded'):
                self.collector.extract_content({'path': section + '/overview'}, article('<p id="p1">Caption</p>'))

    def test_duplicate_anchors_fail(self):
        with self.assertRaisesRegex(ValueError, 'Duplicate'):
            self.collector.extract_content(self.entry, article('<p id="p1">A</p><p id="p1">B</p>'))

    def test_missing_or_multiple_source_containers_fail(self):
        for html in ('<main>Login</main>', article('A') + article('B')):
            with self.assertRaises(ValueError):
                source_article(html)

    def test_link_scope_and_language(self):
        links = self.collector.links(source_article(article(''.join(
            f'<a href="{url}">Title</a>' for url in (
                '/study/scriptures/gs/charity?lang=eng',
                '/study/scriptures/gs/charity?lang=eng#p1',
                '/study/scriptures/gs/love?lang=spa',
                '/study/scriptures/nt/john/3?lang=eng',
                'https://evil.example/study/scriptures/gs/love',
                '/study/general-conference/2026/04/test',
            )))), 'gs')
        self.assertEqual([link['path'] for link in links], ['gs/charity'])

    def test_offline_cache_missing_and_tampering_fail(self):
        with self.assertRaisesRegex(ValueError, 'network requires'):
            self.collector.page('gs/test')
        path = Path(self.folder.name) / 'pages/gs__test.html'
        save_once(path, b'content')
        save_once(path.with_suffix('.receipt.json'), json_bytes({'url': self.collector.get_citation_url(self.entry), 'sha256': 'wrong'}))
        with self.assertRaisesRegex(ValueError, 'integrity'):
            self.collector.page('gs/test')

    def test_out_of_scope_fetch_rejected_before_network(self):
        for path in ('nt/john/3', '../secret', 'gs/../../secret'):
            with self.assertRaisesRegex(ValueError, 'Out-of-scope'):
                self.collector.page(path)


if __name__ == '__main__':
    unittest.main()
