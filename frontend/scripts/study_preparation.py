"""Offline semantic preparation; source text remains in ignored artifacts only."""
import argparse
from pathlib import Path
import json
from concurrent.futures import ProcessPoolExecutor
from itertools import repeat

from scripture_collection import digest, json_bytes, require, save_once
from study_resources import Document, normalized, source_article, EXCLUDED_SECTIONS


def prepare_page(entry, html):
    require(entry['path'].split('/')[0] not in EXCLUDED_SECTIONS, 'Excluded visual collection')
    article = source_article(html)
    require(article.attrs.get('data-uri') == '/scriptures/' + entry['path'], 'Source identity mismatch')
    bodies = [n for n in article.walk() if 'body-block' in n.attrs.get('class', '').split()]
    require(len(bodies) == 1, 'Expected one source body')
    units, issues = [], []
    headings = []

    def emit(node, value, kind='paragraph'):
        if not value:
            return
        require('\ufffd' not in value, 'Corrupt source Unicode')
        units.append({'number': len(units) + 1, 'anchor': node.attrs.get('id'),
                      'headings': list(headings), 'kind': kind, 'text': value})

    def walk(node, table_headers=None):
        if node.tag in ('script', 'style', 'sup', 'svg', 'button'):
            return
        if node.tag in ('h1', 'h2', 'h3', 'h4', 'h5', 'h6'):
            level = int(node.tag[1])
            while headings and headings[-1]['level'] >= level:
                headings.pop()
            value = normalized(node)
            if value:
                headings.append({'level': level, 'text': value})
            return
        if node.tag == 'table':
            def owner_table(child):
                parent = child.parent
                while parent is not None and parent.tag != 'table':
                    parent = parent.parent
                return parent
            rows = [n for n in node.walk() if n.tag == 'tr' and owner_table(n) is node]
            copy_classes = {'colspan-copy', 'rowspan-copy'}
            all_cells = [n for n in node.walk() if n.tag in ('th', 'td') and owner_table(n) is node]
            def substantive(cell):
                paragraphs = []
                for paragraph in (p for p in cell.walk() if p.tag == 'p'):
                    parent = paragraph.parent
                    label = False
                    while parent is not None and parent is not cell:
                        if 'card-label' in parent.attrs.get('class', '').split():
                            label = True
                            break
                        parent = parent.parent
                    if not label:
                        paragraphs.append(normalized(paragraph))
                return ' '.join(paragraphs) if paragraphs else normalized(cell)
            primary_text = {substantive(c) for c in all_cells if not set(c.attrs.get('class', '').split()) & copy_classes}
            for cell in all_cells:
                if set(cell.attrs.get('class', '').split()) & copy_classes:
                    require(substantive(cell) in primary_text, 'Responsive table copy lacks matching primary text')
            headers = list(table_headers or [])
            carried = {}
            for row in rows:
                cells = [c for c in row.children if not isinstance(c, str) and c.tag in ('th', 'td')
                         and not set(c.attrs.get('class', '').split()) & copy_classes]
                nested = [n for n in row.walk() if n.tag == 'table' and owner_table(n) is node]
                if nested:
                    require(headers and len(cells) == 1 and not carried and
                            int(cells[0].attrs.get('colspan', '1')) == len(headers) and
                            cells[0].attrs.get('rowspan', '1') == '1', 'Nested table needs explicit source review')
                    # Reviewed Harmony layout: a full-width container whose inner
                    # rows retain the outer Event/Location/Gospel column headings.
                    for child in cells[0].children:
                        if isinstance(child, str):
                            require(not child.strip(), 'Unexpected nested table container text')
                        else:
                            walk(child, headers)
                    continue
                grid = {i: value for i, (remaining, value) in carried.items()}
                next_carried = {i: (remaining - 1, value) for i, (remaining, value) in carried.items() if remaining > 1}
                column = 0
                for cell in cells:
                    while column in grid:
                        column += 1
                    width, height = int(cell.attrs.get('colspan', '1')), int(cell.attrs.get('rowspan', '1'))
                    require(1 <= width <= 200 and 1 <= height <= 200, 'Unsupported table span')
                    value = substantive(cell)
                    for offset in range(width):
                        require(column + offset not in grid, 'Overlapping table spans')
                        grid[column + offset] = value
                        if height > 1:
                            next_carried[column + offset] = (height - 1, value)
                    column += width
                carried = next_carried
                values = [grid.get(i, '') for i in range(max(grid, default=-1) + 1)]
                if cells and all(c.tag == 'th' for c in cells):
                    headers = values
                    continue
                # Retain empty slots and column labels, not a misleading prose sentence.
                value = '\n'.join((headers[i] + ': ' if i < len(headers) else '') + v
                                  for i, v in enumerate(values))
                anchor = next((n.attrs['id'] for n in row.walk() if n.tag == 'p' and n.attrs.get('id')), None)
                prior = len(units)
                emit(row, value, 'table-row')
                if len(units) > prior:
                    units[-1]['anchor'] = anchor
            return
        if node.tag == 'p' or (node.tag in ('li', 'dt', 'dd') and not any(n is not node and n.tag in ('p', 'table', 'li') for n in node.walk())):
            emit(node, normalized(node))
            return
        if node.tag in ('img', 'audio', 'video'):
            # The user excludes visual content. Never generate descriptions/OCR.
            if node.tag != 'img':
                issues.append('embedded-' + node.tag)
            return
        for child in node.children:
            if isinstance(child, str):
                if child.strip():
                    issues.append('unhandled-direct-text:' + node.tag)
            else:
                walk(child, table_headers)

    # Preserve source topic headings outside body-block.
    for heading in (n for n in article.walk() if n.tag in ('h1', 'h2', 'h3', 'h4')):
        ancestor = heading.parent
        inside_body = False
        while ancestor is not None:
            if ancestor is bodies[0]:
                inside_body = True
                break
            ancestor = ancestor.parent
        if not inside_body:
            walk(heading)
    # Introductory source notes can sit outside the body (e.g. JST Genesis 1–8).
    for n in article.walk():
        if n.tag == 'p' and 'study-intro' in n.attrs.get('class', '').split():
            emit(n, normalized(n), 'introduction')
    walk(bodies[0])
    require(units, 'No semantic source units')
    chunks, group = [], []

    def flush():
        if not group:
            return
        context = ' — '.join(h['text'] for h in group[0]['headings'])
        body = '\n\n'.join(u['text'] for u in group)
        value = (context + '\n\n' if context else '') + body
        chunks.append({'start_unit': group[0]['number'], 'end_unit': group[-1]['number'],
                       'start_anchor': group[0]['anchor'], 'end_anchor': group[-1]['anchor'],
                       'text': value, 'content_hash': digest(value.encode('utf-8'))})
        group.clear()

    for unit in units:
        if group and (unit['headings'] != group[0]['headings'] or unit['kind'] != group[0]['kind']):
            flush()
        group.append(unit)
        if sum(len(u['text']) for u in group) >= 800 or unit['kind'] == 'table-row':
            flush()
    flush()
    require(sum(c['end_unit'] - c['start_unit'] + 1 for c in chunks) == len(units), 'Chunk coverage mismatch')
    return {'path': entry['path'], 'section': entry['section'], 'htmlSha256': digest(html.encode('utf-8')),
            'units': units, 'chunks': chunks, 'issues': sorted(set(issues)),
            'status': 'needs-review' if issues else 'prepared-candidate'}


def prepare_saved(entry, root):
    output = root / 'data/preparations/study-resources-semantic-v4'
    snapshot = root / 'data/sources/study-resources-v1/pages' / (entry['path'].replace('/', '__') + '.html')
    if not snapshot.exists():
        return {'path': entry['path'], 'missing': True}
    try:
        raw = snapshot.read_bytes()
        receipt = json.loads(snapshot.with_suffix('.receipt.json').read_text('utf-8'))
        require(receipt['sha256'] == digest(raw), 'Snapshot hash mismatch')
        page = prepare_page(entry, raw.decode('utf-8'))
        save_once(output / 'pages' / (entry['path'].replace('/', '__') + '.json'), json_bytes(page))
        return {'path': entry['path'], 'chunks': len(page['chunks']), 'issues': page['issues']}
    except Exception as error:
        return {'path': entry['path'], 'error': str(error)}


def main():
    root = Path(__file__).resolve().parents[2]
    folder = root / 'data/collections/study-resources-text-v2'
    inventory = json.loads((folder / 'inventory.json').read_text('utf-8'))
    output = root / 'data/preparations/study-resources-semantic-v4'
    missing, failures, reviewed = [], [], []
    chunks = 0
    with ProcessPoolExecutor(max_workers=4) as pool:
        for result in pool.map(prepare_saved, inventory, repeat(root), chunksize=8):
            if result.get('missing'):
                missing.append(result['path'])
            elif 'error' in result:
                failures.append(result)
            else:
                chunks += result['chunks']
                if result['issues']:
                    reviewed.append({'path': result['path'], 'issues': result['issues']})
    summary = {'expectedPages': len(inventory), 'missingPages': len(missing), 'failures': failures,
               'needsReview': reviewed, 'candidateChunks': chunks}
    output.mkdir(parents=True, exist_ok=True)
    # A diagnostic report may evolve; immutable per-page artifacts never do.
    (output / 'audit.json').write_bytes(json_bytes(summary))
    print(json.dumps({**summary, 'needsReview': len(reviewed), 'failures': failures[:12]}))


if __name__ == '__main__':
    main()
