"""Bounded public scripture collection. No embeddings, secrets, or database access."""
from abc import ABC, abstractmethod
from concurrent.futures import ThreadPoolExecutor, wait, FIRST_COMPLETED
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
import hashlib
import json
import re
import time
import unicodedata

import requests

ORIGIN = "https://www.churchofjesuschrist.org"
PREFIX = "/study/scriptures/"
COLLECTIONS = ("dc-testament", "pgp", "ot", "nt")
# Canonical KJV book order and chapter counts, checked against collection TOCs.
OT = "gen:50 ex:40 lev:27 num:36 deut:34 josh:24 judg:21 ruth:4 1-sam:31 2-sam:24 1-kgs:22 2-kgs:25 1-chr:29 2-chr:36 ezra:10 neh:13 esth:10 job:42 ps:150 prov:31 eccl:12 song:8 isa:66 jer:52 lam:5 ezek:48 dan:12 hosea:14 joel:3 amos:9 obad:1 jonah:4 micah:7 nahum:3 hab:3 zeph:3 hag:2 zech:14 mal:4"
NT = "matt:28 mark:16 luke:24 john:21 acts:28 rom:16 1-cor:16 2-cor:13 gal:6 eph:6 philip:4 col:4 1-thes:5 2-thes:3 1-tim:6 2-tim:4 titus:3 philem:1 heb:13 james:5 1-pet:5 2-pet:3 1-jn:5 2-jn:1 3-jn:1 jude:1 rev:22"
BOOKS = {
    "dc-testament": {"dc": 138, "od": 2},
    "pgp": {"moses": 8, "abr": 5, "js-m": 1, "js-h": 1, "a-of-f": 1},
    "ot": {code: int(n) for code, n in (item.split(":") for item in OT.split())},
    "nt": {code: int(n) for code, n in (item.split(":") for item in NT.split())},
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def save_once(path, data):
    """An intentional source refresh requires a new snapshot directory."""
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        require(path.read_bytes() == data, f"Refusing to replace retained artifact: {path.name}")
        return
    with path.open("xb") as stream:
        stream.write(data)


class Element:
    def __init__(self, tag="root", attrs=()):
        self.tag = tag
        self.attrs = dict(attrs)
        self.children = []
        self.parent = None

    def walk(self):
        yield self
        for child in self.children:
            if isinstance(child, Element):
                yield from child.walk()

    def text(self, cleaned=False):
        classes = self.attrs.get("class", "").split()
        if cleaned and (self.tag in ("sup", "script", "style", "svg", "button") or
                        "verse-number" in classes or "data-pointer-type" in self.attrs):
            return ""
        if self.tag == "br":
            return " "
        result = "".join(child.text(cleaned) if isinstance(child, Element) else child
                         for child in self.children)
        return " " + result + " " if cleaned and "answer" in classes else result


class Document(HTMLParser):
    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.root = Element()
        self.stack = [self.root]
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        node = Element(tag, attrs)
        node.parent = self.stack[-1]
        self.stack[-1].children.append(node)
        if tag not in self.VOID:
            self.stack.append(node)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                return

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Element(tag, attrs))

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def clean(node):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", node.text(True))).strip()


class Collector(ABC):
    """Shared cache, host boundary, bounded downloads, progress and failures."""
    # Subclasses declare their source-specific boundary and expected inventory.
    origin: str
    prefix: str
    path_pattern: str
    expected_page_count: int

    def __init__(self, folder, fetch=False, workers=4):
        self.folder = Path(folder)
        self.fetch = fetch
        require(1 <= workers <= 4, "Use one to four download workers")
        self.workers = workers

    def http_session(self):
        """Override only transport lifetime; scope/cache/response checks stay shared."""
        return requests.Session()

    def page(self, path):
        require(re.fullmatch(self.path_pattern, path), "Out-of-scope source path")
        url = f"{self.origin}{self.prefix}{path}?lang=eng"
        cached = self.folder / "pages" / (path.replace("/", "__") + ".html")
        receipt = cached.with_suffix(".receipt.json")
        if cached.exists():
            data = cached.read_bytes()
            require(receipt.exists(), f"Missing cache receipt: {path}")
            saved = json.loads(receipt.read_text("utf-8"))
            require(saved["url"] == url and saved["sha256"] == digest(data), f"Cache integrity failed: {path}")
            return data.decode("utf-8", errors="strict")
        require(not receipt.exists(), f"Orphaned cache receipt: {path}")
        require(self.fetch, f"Missing cached page: {path}; network requires --fetch")
        # No browser cookies, netrc credentials, environment keys or automatic retries.
        with self.http_session() as session:
            session.trust_env = False
            response = session.get(url, timeout=(10, 40), allow_redirects=False,
                                   headers={"User-Agent": "GospelLibraryAI-ResearchCollector/1.0"})
        require(response.status_code == 200, f"Fetch failed: {path} HTTP {response.status_code}; no automatic retry")
        require("text/html" in response.headers.get("Content-Type", ""), f"Not HTML: {path}")
        data = response.content
        html = data.decode("utf-8", errors="strict")
        cached.parent.mkdir(parents=True, exist_ok=True)
        # Write data atomically; a missing receipt fails closed after interruption.
        temp = cached.with_suffix(".partial")
        temp.write_bytes(data)
        temp.replace(cached)
        save_once(receipt, json_bytes({"url": url, "sha256": digest(data),
                  "fetchedAt": datetime.now(timezone.utc).isoformat()}))
        time.sleep(0.25)
        return html

    @abstractmethod
    def discover_pages(self):
        """Return the complete, explicitly bounded inventory."""

    @abstractmethod
    def extract_content(self, entry, html):
        """Return source units with actual source anchors."""

    @abstractmethod
    def get_citation_url(self, entry):
        """Return the source-owned canonical citation destination."""

    def collect(self):
        started = time.monotonic()
        manifest = self.discover_pages()
        save_once(self.folder / "manifest.json", json_bytes(manifest))
        pages = [None] * len(manifest)
        completed = 0
        entries = iter(enumerate(manifest))
        # Refill free slots without waiting for the slowest page. Retain manifest
        # order in artifacts, regardless of completion order/checkpoint timing.
        with ThreadPoolExecutor(max_workers=self.workers) as pool:
            pending = {}

            def submit_next():
                entry = next(entries, None)
                if entry is not None:
                    index, item = entry
                    pending[pool.submit(self.page, item["path"])] = (index, item)

            for _ in range(self.workers):
                submit_next()
            while pending:
                finished, _ = wait(pending, return_when=FIRST_COMPLETED)
                # Validate all finished work before scheduling anything else.
                for future in finished:
                    index, item = pending.pop(future)
                    try:
                        pages[index] = self.extract_content(item, future.result())
                        completed += 1
                    except Exception:
                        for queued in pending:
                            queued.cancel()
                        print(json.dumps({"failed": item["path"], "completed": completed,
                                          "resume": "rerun with --fetch; validated cached pages are reused"}), flush=True)
                        raise
                if completed % 100 < len(finished) or completed == len(manifest):
                    print(json.dumps({"validated": completed, "expected": len(manifest)}), flush=True)
                for _ in finished:
                    submit_next()
        payload = {"format": "scripture-collection-v1", "pages": pages}
        self.validate_collection(pages)
        save_once(self.folder / "collection.json", json_bytes(payload))
        print(json.dumps({"stage": "collection", "elapsedSeconds": round(time.monotonic() - started, 3)}), flush=True)
        return payload

    def validate_collection(self, pages):
        require(len(pages) == self.expected_page_count, f"Expected {self.expected_page_count} in-scope source pages")


class ChurchScriptureCollector(Collector):
    origin = ORIGIN
    prefix = PREFIX
    path_pattern = r"(?:dc-testament|pgp|ot|nt)(?:/[a-z0-9-]+){0,2}"
    expected_page_count = 1348

    def get_citation_url(self, entry):
        return f"{ORIGIN}{PREFIX}{entry['path']}?lang=eng"

    def discover_pages(self):
        entries = []
        for collection in COLLECTIONS:
            document = Document(self.page(collection))
            discovered = set()
            for node in document.root.walk():
                if node.tag != "a" or "href" not in node.attrs:
                    continue
                url = urlsplit(urljoin(ORIGIN, node.attrs["href"]))
                if url.scheme != "https" or url.netloc != urlsplit(ORIGIN).netloc:
                    continue
                match = re.fullmatch(PREFIX + re.escape(collection) + r"/([a-z0-9-]+)/([1-9][0-9]*|fac-[123])", url.path)
                if match:
                    discovered.add(f"{collection}/{match[1]}/{match[2]}")
            expected = [f"{collection}/{book}/{chapter}" for book, count in BOOKS[collection].items()
                        for chapter in range(1, count + 1)]
            if collection == "pgp":
                expected += [f"pgp/abr/fac-{number}" for number in range(1, 4)]
            require(discovered == set(expected),
                    f"TOC mismatch {collection}: missing={sorted(set(expected)-discovered)} unexpected={sorted(discovered-set(expected))}")
            for path in expected:
                special = "/od/" in path or "/fac-" in path
                entries.append({"path": path, "unitKind": "paragraph" if special else "verse"})
        return entries

    def extract_content(self, entry, html):
        document = Document(html)
        nodes = list(document.root.walk())
        canonical = [node.attrs.get("href") for node in nodes
                     if node.tag == "link" and node.attrs.get("rel") == "canonical"]
        require(canonical == [self.get_citation_url(entry)], f"Canonical source mismatch: {entry['path']}")
        articles = [node for node in nodes if node.tag == "article"]
        require(len(articles) == 1, f"Expected one article: {entry['path']}")
        bodies = [node for node in articles[0].walk() if "body-block" in node.attrs.get("class", "").split()]
        require(len(bodies) == 1, f"Expected one scripture body: {entry['path']}")
        titles = [node for node in nodes if node.tag == "title"]
        require(len(titles) == 1 and clean(titles[0]), "Missing source title")
        facsimile = "/fac-" in entry["path"]
        paragraphs = [node for node in bodies[0].walk() if node.tag == "p"]
        selected = []
        supplements = []
        for node in paragraphs:
            anchor = node.attrs.get("id", "")
            if facsimile:
                include = re.fullmatch(r"figure1_p[1-9][0-9]*", anchor)
            elif entry["unitKind"] == "verse":
                include = "verse" in node.attrs.get("class", "").split()
            else:
                include = re.fullmatch(r"p[1-9][0-9]*|closing1", anchor)
            if include:
                selected.append(node)
            elif re.fullmatch(r"study_summary[1-9][0-9]*|wide_ellipse[1-9][0-9]*", anchor) or "usx-qa" in node.attrs.get("class", "").split():
                # Editorial summaries and presentation headings are not passage text.
                continue
            elif anchor == "closing1" and clean(node) == "The End":
                continue
            elif entry["unitKind"] == "verse" and re.fullmatch(r"p[1-9][0-9]*|closing1", anchor):
                # Source signatures, colophons and JS-H's Cowdery account are prose,
                # not extra verses. Validate their position and numbering below.
                supplements.append(node)
            elif clean(node) and not anchor.startswith("note") and anchor != "figure1_title1":
                raise ValueError(f"Unrecognized body paragraph {anchor!r} in {entry['path']}")
        require(selected, f"No source units: {entry['path']}")
        anchors = [node.attrs.get("id", "") for node in selected]
        require(len(set(anchors)) == len(anchors), f"Duplicate source anchor: {entry['path']}")
        if entry["unitKind"] == "verse":
            require(anchors == [f"p{i}" for i in range(1, len(selected) + 1)], f"Verse numbering gap/order error: {entry['path']}")
            source_order = [n for n in paragraphs if n in selected or n in supplements]
            require(source_order == selected + supplements, "Supplemental prose must follow numbered verses")
            numbered_supplements = [n.attrs["id"] for n in supplements if n.attrs["id"] != "closing1"]
            require(numbered_supplements == [f"p{i}" for i in range(len(selected) + 1, len(selected) + len(numbered_supplements) + 1)], "Supplemental paragraph gap")
        elif facsimile:
            require(anchors == [f"figure1_p{i}" for i in range(1, len(selected) + 1)], "Facsimile paragraph gap")
            require(len(selected) == {"fac-1": 12, "fac-2": 13, "fac-3": 7}[entry["path"].split("/")[-1]], "Facsimile explanation incomplete")
        else:
            require([a for a in anchors if a != "closing1"] == [f"p{i}" for i in range(1, 21 if entry["path"].endswith("/1") else 19)], "Declaration paragraph gap")
        units = []
        for index, node in enumerate(selected):
            text = clean(node)
            require(text and "\ufffd" not in text and not re.search(r"[\u0080-\u009f]", text), "Empty or corrupt Unicode source text")
            if entry["unitKind"] == "verse":
                markers = [child for child in node.walk() if "verse-number" in child.attrs.get("class", "").split()]
                require(len(markers) == 1 and markers[0].text().strip() == str(index + 1), "Visible verse number differs from anchor")
            boundary = entry["path"]
            if entry["unitKind"] == "paragraph":
                ancestor = node.parent
                while ancestor and ancestor != bodies[0]:
                    if ancestor.tag == "section" and ancestor.attrs.get("id"):
                        boundary += "#" + ancestor.attrs["id"]
                        break
                    ancestor = ancestor.parent
            units.append({"number": index + 1, "anchor": node.attrs["id"], "boundary": boundary, "text": text})
        return {**entry, "title": clean(titles[0]), "sourceUrl": self.get_citation_url(entry),
                "htmlSha256": digest(html.encode("utf-8")), "units": units,
                "supplements": [{"number": i + 1, "anchor": node.attrs["id"],
                    "boundary": entry["path"] + "#closing", "text": clean(node)}
                    for i, node in enumerate(supplements)]}

    def validate_collection(self, pages):
        super().validate_collection(pages)
        bible = [page for page in pages if page["path"].split("/")[0] in ("ot", "nt")]
        require(len(bible) == 1189, "Expected 1189 KJV chapters")
        require(sum(len(page["units"]) for page in bible) == 31102, "Expected 31102 KJV verses; investigate instead of filling missing text")
        by_path = {page["path"]: page for page in pages}
        require(by_path["ot/gen/1"]["units"][0]["text"] == "In the beginning God created the heaven and the earth.", "Genesis opening mismatch")
        require(by_path["nt/rev/22"]["units"][-1]["number"] == 21 and
                by_path["nt/rev/22"]["units"][-1]["text"] == "The grace of our Lord Jesus Christ be with you all. Amen.", "Revelation ending mismatch")
