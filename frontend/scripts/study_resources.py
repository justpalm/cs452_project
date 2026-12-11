"""Bounded Study Resources inventory and paragraph preview; not a database importer."""
import argparse
from collections import Counter
from pathlib import Path
import re
import unicodedata
from contextlib import nullcontext
from threading import local
import requests
from urllib.parse import urljoin, urlsplit, parse_qs

from scripture_collection import Collector, Document, digest, json_bytes, require, save_once

SECTIONS = (
    'gs', 'tg', 'bd', 'triple-index', 'bofm/reference', 'bible-reference/1',
    'bible-chron', 'harmony', 'jst', 'bible-maps', 'bible-photos',
    'history-maps', 'history-photos', 'quad/quad/abbreviations',
)
EXCLUDED_SECTIONS = frozenset(('bible-maps', 'bible-photos', 'history-maps', 'history-photos'))


def source_article(html):
    articles = [n for n in Document(html).root.walk()
                if n.tag == 'article' and 'data-uri' in n.attrs]
    require(len(articles) == 1, 'Expected exactly one source article')
    return articles[0]


def text(node):
    # Reference links contain meaningful source words. Remove markers, not links.
    if isinstance(node, str):
        return node
    if node.tag in ('sup', 'script', 'style', 'svg', 'button') or 'verse-number' in node.attrs.get('class', '').split():
        return ''
    if node.tag == 'br':
        return ' '
    return ''.join(text(child) for child in node.children)


def normalized(node):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', text(node))).strip()


class StudyResourcesCollector(Collector):
    origin = 'https://beta.churchofjesuschrist.org'
    prefix = '/study/scriptures/'
    path_pattern = r'(?:study-helps|(?:gs|tg|bd|triple-index|bible-reference|bible-chron|harmony|jst|bible-maps|bible-photos|history-maps|history-photos)(?:/[a-z0-9-]+)*|bofm/reference|quad/quad/abbreviations)'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.transport = local()

    def http_session(self):
        # Reuse connections within each bounded worker, never share Sessions.
        if not hasattr(self.transport, 'session'):
            self.transport.session = requests.Session()
            self.transport.session.trust_env = False
        return nullcontext(self.transport.session)

    def links(self, article, family=None):
        result = {}
        for node in article.walk():
            if node.tag != 'a' or 'href' not in node.attrs:
                continue
            url = urlsplit(urljoin(self.origin, node.attrs['href']))
            if url.scheme != 'https' or url.netloc not in ('beta.churchofjesuschrist.org', 'www.churchofjesuschrist.org'):
                continue
            if parse_qs(url.query).get('lang', ['eng']) != ['eng'] or not url.path.startswith(self.prefix):
                continue
            path = url.path[len(self.prefix):]
            if not re.fullmatch(self.path_pattern, path):
                continue
            if family and not path.startswith(family + '/'):
                continue
            result.setdefault(path, {'path': path, 'title': normalized(node)})
        return list(result.values())

    def discover_pages(self):
        root = Document(self.page('study-helps'))
        mains = [n for n in root.root.walk() if n.tag == 'main']
        require(len(mains) == 1, 'Expected one Study Helps main container')
        roots = self.links(mains[0])
        roots = [entry for entry in roots if entry['path'] != 'study-helps']
        require({e['path'] for e in roots} == set(SECTIONS), 'Study Helps section inventory changed; review scope')
        entries = {}
        sections = []
        for section in roots:
            path = section['path']
            if path in EXCLUDED_SECTIONS:
                continue
            article = source_article(self.page(path))
            is_index = article.attrs.get('data-content-type') == 'book'
            children = self.links(article, path) if is_index else []
            require(not is_index or children, f'Empty section index: {path}')
            for entry in children if is_index else [section]:
                entry = {**entry, 'section': path}
                require(entry['path'] not in entries, 'Duplicate inventory page')
                entries[entry['path']] = entry
            sections.append({**section, 'kind': 'index' if is_index else 'content', 'pages': len(children) if is_index else 1})
        return sections, list(entries.values())

    def get_citation_url(self, entry):
        return f"{self.origin}{self.prefix}{entry['path']}?lang=eng"

    def extract_content(self, entry, html):
        require(entry['path'].split('/')[0] not in EXCLUDED_SECTIONS, 'Maps and photos are excluded')
        article = source_article(html)
        units = []
        empty_anchors = []
        for node in article.walk():
            anchor = node.attrs.get('id', '')
            if node.tag == 'p' and re.fullmatch(r'p[1-9][0-9]*', anchor):
                value = normalized(node)
                if not value:
                    empty_anchors.append(anchor)
                    continue
                units.append({'number': len(units) + 1, 'anchor': anchor, 'text': value})
        require(len({u['anchor'] for u in units}) == len(units), 'Duplicate paragraph anchor')
        tables = sum(n.tag == 'table' for n in article.walk())
        figures = sum(n.tag == 'figure' for n in article.walk())
        # Preview only. Whole topic/page boundaries; no truncation or verse labels.
        chunks = []
        for start in range(0, len(units), 3):
            group = units[start:start + 3]
            value = '\n\n'.join(u['text'] for u in group)
            chunks.append({'start_unit': group[0]['number'], 'end_unit': group[-1]['number'],
                           'start_anchor': group[0]['anchor'], 'end_anchor': group[-1]['anchor'],
                           'text': value, 'content_hash': digest(value.encode('utf-8')),
                           'citation_url': self.get_citation_url(entry) + '#' + group[0]['anchor']})
        return {**entry, 'units': units, 'chunks': chunks, 'tables': tables, 'figures': figures,
                'emptyParagraphAnchors': empty_anchors,
                'status': 'needs-structure-review' if tables or figures or not units else 'paragraph-preview'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true', help='Fetch missing snapshots; otherwise offline')
    args = parser.parse_args()
    folder = Path(__file__).resolve().parents[2] / 'data/sources/study-resources-v1'
    output = Path(__file__).resolve().parents[2] / 'data/preparations/study-resources-text-v1'
    collector = StudyResourcesCollector(folder, fetch=args.fetch)
    sections, inventory = collector.discover_pages()
    save_once(output / 'inventory.json', json_bytes(inventory))
    previews = []
    for section in sections:
        candidates = [e for e in inventory if e['section'] == section['path']]
        chosen = next((e for e in candidates if e['path'].endswith('/charity')), None)
        chosen = chosen or next((e for e in candidates if not e['path'].endswith(('/introduction', '/title-page'))), candidates[0])
        previews.append(collector.extract_content(chosen, collector.page(chosen['path'])))
    save_once(output / 'preview.json', json_bytes(previews))
    manifest = {'format': 'study-resources-inspection-v1', 'publication': {'title': 'Study Resources', 'language': 'eng', 'source_url': collector.get_citation_url({'path': 'study-helps'})},
                'sections': sections, 'inventoryPages': len(inventory), 'inventorySha256': digest(json_bytes(inventory)),
                'exclusions': sorted(EXCLUDED_SECTIONS),
                'coverage': 'Direct section indexes only; nested indexes and content-page navigation need coverage review',
                'processing': {'parser': 'study-resources-preview-v1', 'chunker': 'three-whole-paragraph-preview-v1', 'registered': False},
                'stages': {'inspect': 'complete', 'collect': 'inventory-and-selected-snapshots', 'prepare': 'preview-only', 'embed': 'not-run', 'import': 'not-run', 'verify': 'not-run'},
                'artifacts': {'inventory': 'inventory.json', 'preview': 'preview.json', 'snapshots': '../../sources/study-resources-v1/pages/'}}
    # Immutable stage receipts; reruns must match retained output.
    save_once(output / 'manifest.json', json_bytes(manifest))
    print(json_bytes({'sections': len(sections), 'inventoryPages': len(inventory),
                      'sectionCounts': {s['path']: s['pages'] for s in sections},
                      'previewPages': len(previews), 'previewChunks': sum(len(p['chunks']) for p in previews),
                      'previewStatus': dict(Counter(p['status'] for p in previews)),
                      'mode': 'not-embedded-not-stored'}).decode())


if __name__ == '__main__':
    main()
