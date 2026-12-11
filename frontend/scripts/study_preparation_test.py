import unittest
from study_preparation import prepare_page


def page(body, intro=''):
    return ('<article data-uri="/scriptures/gs/test">' + intro +
            '<div class="body-block">' + body + '</div></article>')


ENTRY = {'path': 'gs/test', 'section': 'gs'}


class SemanticPreparationTests(unittest.TestCase):
    def test_source_topic_outside_body_is_prefixed_for_retrieval(self):
        result = prepare_page(ENTRY, page('<p id="p1">Snippet.</p>', '<header><h1>Charity</h1></header>'))
        self.assertEqual(result['chunks'][0]['text'], 'Charity\n\nSnippet.')
    def test_heading_boundaries_and_linked_words(self):
        result = prepare_page(ENTRY, page('<h2>Faith</h2><p id="p1">Trust <a>Christ</a><sup>a</sup>.</p>'
                                         '<h2>Hope</h2><p id="p2">Look forward.</p>'))
        self.assertEqual([c['text'] for c in result['chunks']], ['Faith\n\nTrust Christ.', 'Hope\n\nLook forward.'])
        self.assertEqual(result['issues'], [])

    def test_rows_keep_headers_and_empty_column_positions(self):
        result = prepare_page(ENTRY, page('<table><tr><th>Event</th><th>Matthew</th><th>John</th></tr>'
            '<tr><td><p id="p1">Baptism</p></td><td></td><td><p id="p2">1:32</p></td></tr></table>'))
        self.assertEqual(result['units'][0]['text'], 'Event: Baptism\nMatthew: \nJohn: 1:32')
        self.assertEqual(result['chunks'][0]['start_anchor'], 'p1')

    def test_spanning_data_cells_carry_values_without_shifting_columns(self):
        result = prepare_page(ENTRY, page('<table><tr><th>Year</th><th>Event</th></tr>'
            '<tr><td rowspan="2">1830</td><td>First</td></tr><tr><td>Second</td></tr></table>'))
        self.assertEqual(result['units'][1]['text'], 'Year: 1830\nEvent: Second')
        self.assertEqual(result['status'], 'prepared-candidate')

    def test_responsive_row_copies_are_verified_and_not_counted_as_new_cells(self):
        result = prepare_page(ENTRY, page('<table><tr><th>Year</th><th>Event</th></tr>'
            '<tr><td rowspan="2"><p>1830</p></td><td>First</td></tr>'
            '<tr><td class="rowspan-copy" rowspan="2"><p>1830</p></td><td>Second</td></tr></table>'))
        self.assertEqual(result['units'][1]['text'], 'Year: 1830\nEvent: Second')
        with self.assertRaisesRegex(ValueError, 'matching primary'):
            prepare_page(ENTRY, page('<table><tr><td class="rowspan-copy">Lost words</td></tr></table>'))

    def test_responsive_card_labels_do_not_leak_into_table_content(self):
        result = prepare_page(ENTRY, page('<table><tr><th>Event</th></tr><tr><td>'
            '<div class="card-label"><p class="label">Event</p></div><p>Restoration</p></td></tr></table>'))
        self.assertEqual(result['units'][0]['text'], 'Event: Restoration')

    def test_unreviewed_nested_tables_fail_instead_of_flattening_wrongly(self):
        with self.assertRaisesRegex(ValueError, 'Nested table'):
            prepare_page(ENTRY, page('<table><tr><td>Outer<table><tr><td>Inner</td></tr></table></td></tr></table>'))

    def test_full_width_nested_rows_inherit_headers_without_duplicate_outer_units(self):
        result = prepare_page(ENTRY, page('<table><tr><th>Event</th><th>John</th></tr>'
            '<tr><td colspan="2"><div><table><tr><td><p id="p1">Parable</p></td>'
            '<td>3:16</td></tr></table></div></td></tr></table>'))
        self.assertEqual(len(result['units']), 1)
        self.assertEqual(result['units'][0]['text'], 'Event: Parable\nJohn: 3:16')

    def test_intro_only_page_and_unknown_text(self):
        result = prepare_page(ENTRY, page('', '<header><p id="study_intro1" class="study-intro">See Moses.</p></header>'))
        self.assertEqual(result['chunks'][0]['text'], 'See Moses.')
        result = prepare_page(ENTRY, page('<div>Unclassified words</div><p id="p1">Text.</p>'))
        self.assertIn('unhandled-direct-text:div', result['issues'])

    def test_images_are_excluded_not_interpreted(self):
        result = prepare_page(ENTRY, page('<img alt="diagram"><p id="p1">Explanation.</p>'))
        self.assertEqual(result['chunks'][0]['text'], 'Explanation.')

    def test_identity_and_visual_scope_fail_closed(self):
        for entry in ({'path': 'gs/other', 'section': 'gs'}, {'path': 'bible-maps/1', 'section': 'bible-maps'}):
            with self.assertRaises(ValueError):
                prepare_page(entry, page('<p id="p1">Text.</p>'))


if __name__ == '__main__':
    unittest.main()
