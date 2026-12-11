"""Expand verified nested indexes and collect one bounded Study Resources section."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json

from scripture_collection import json_bytes, save_once, require, digest
from study_resources import StudyResourcesCollector, source_article, normalized, EXCLUDED_SECTIONS


def leaf_inventory(collector, inventory):
    """Only follow descendant index links, never prose cross references."""
    entries = {entry['path']: entry for entry in inventory}
    def parents():
        result = set()
        for path in entries:
            parts = path.split('/')
            result.update('/'.join(parts[:n]) for n in range(1, len(parts)))
        return result.intersection(entries)
    pending = sorted(parents())
    indexes = set()
    while pending:
        path = pending.pop(0)
        if path in indexes:
            continue
        article = source_article(collector.page(path))
        require(article.attrs.get('data-content-type') in ('book', 'table-of-contents'),
                f'Expected nested index, found content: {path}')
        children = collector.links(article, path)
        require(children, f'Empty nested index: {path}')
        indexes.add(path)
        for child in children:
            entries.setdefault(child['path'], {**child, 'section': entries[path]['section']})
        for candidate in sorted(parents()):
            if candidate not in indexes and candidate not in pending:
                pending.append(candidate)
        require(len(entries) <= 10000, 'Inventory exceeded inspection boundary')
    return [e for path, e in entries.items() if path not in indexes], sorted(indexes)


def structured_tables(article):
    """Preserve table topology for review; do not invent flattened embedding text."""
    tables = []
    for table in (n for n in article.walk() if n.tag == 'table'):
        rows = []
        for row in (n for n in table.walk() if n.tag == 'tr'):
            cells = []
            for cell in (n for n in row.children if not isinstance(n, str) and n.tag in ('th', 'td')):
                paragraphs = [{'anchor': n.attrs.get('id'), 'text': normalized(n)}
                              for n in cell.walk() if n.tag == 'p']
                cells.append({'kind': cell.tag, 'rowspan': cell.attrs.get('rowspan', '1'),
                              'colspan': cell.attrs.get('colspan', '1'),
                              'class': cell.attrs.get('class', ''),
                              'paragraphs': paragraphs, 'text': normalized(cell)})
            rows.append(cells)
        tables.append(rows)
    return tables


def collect_page(collector, entry):
    html = collector.page(entry['path'])
    article = source_article(html)
    require(article.attrs.get('data-uri') == '/scriptures/' + entry['path'], 'Source identity mismatch')
    require(article.attrs.get('data-content-type') not in ('book', 'table-of-contents'),
            f"Unresolved index: {entry['path']}")
    preview = collector.extract_content(entry, html)
    return {**preview, 'htmlSha256': digest(html.encode('utf-8')),
            'sourceParagraphs': [{'anchor': n.attrs.get('id'), 'class': n.attrs.get('class', ''), 'text': normalized(n)}
                                 for n in article.walk() if n.tag == 'p'],
            'structuredTables': structured_tables(article),
            'headings': [{'anchor': n.attrs.get('id'), 'level': n.tag, 'text': normalized(n)}
                         for n in article.walk() if n.tag in ('h1', 'h2', 'h3', 'h4')],
            'preparationStatus': 'collected-for-review-not-embedding-ready'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true')
    parser.add_argument('--section', default='jst', choices=('gs', 'tg', 'bd', 'triple-index', 'bofm/reference', 'bible-reference/1', 'bible-chron', 'harmony', 'jst', 'quad/quad/abbreviations'))
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    collector = StudyResourcesCollector(root / 'data/sources/study-resources-v1', fetch=args.fetch)
    _, direct = collector.discover_pages()
    inventory, indexes = leaf_inventory(collector, direct)
    output = root / 'data/collections/study-resources-text-v2'
    save_once(output / 'inventory.json', json_bytes(inventory))
    selected = [e for e in inventory if e['section'] == args.section]
    require(selected, 'No selected pages')
    pages = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for start in range(0, len(selected), 4):
            batch = selected[start:start + 4]
            futures = [pool.submit(collect_page, collector, e) for e in batch]
            for entry, future in zip(batch, futures):
                page = future.result()
                save_once(output / 'pages' / (entry['path'].replace('/', '__') + '.json'), json_bytes(page))
                pages.append(page)
            if start % 40 == 0:
                print(json.dumps({'section': args.section, 'collected': len(pages), 'expected': len(selected)}), flush=True)
    receipt = {'publication': 'Study Resources', 'section': args.section, 'leafPages': len(pages),
               'totalInventoryLeaves': len(inventory), 'verifiedNestedIndexes': indexes,
               'excludedSections': sorted(EXCLUDED_SECTIONS), 'inventorySha256': digest(json_bytes(inventory)),
               'pages': [{'path': p['path'], 'sha256': digest(json_bytes(p))} for p in pages],
               'status': 'collected-not-embedded-not-stored', 'parser': 'study-resources-structure-review-v2'}
    save_once(output / (args.section.replace('/', '__') + '-receipt.json'), json_bytes(receipt))
    print(json.dumps({k: v for k, v in receipt.items() if k not in ('pages', 'verifiedNestedIndexes')}))


if __name__ == '__main__':
    main()
