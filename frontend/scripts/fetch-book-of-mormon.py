"""Fetch and validate exactly the 239 Book of Mormon chapters, offline after fetch."""
from html.parser import HTMLParser
from pathlib import Path
import hashlib
import json
import re
import sys
import time
import unicodedata
import requests

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "data/samples/book-of-mormon"

BOOKS = [
    ("1-ne", "1-ne", "1 Nephi", 22),
    ("2-ne", "2-ne", "2 Nephi", 33),
    ("jacob", "jacob", "Jacob", 7),
    ("enos", "enos", "Enos", 1),
    ("jarom", "jarom", "Jarom", 1),
    ("omni", "omni", "Omni", 1),
    ("w-of-m", "w-of-m", "Words of Mormon", 1),
    ("mosiah", "mosiah", "Mosiah", 29),
    ("alma", "alma", "Alma", 63),
    ("hel", "hel", "Helaman", 16),
    ("3-ne", "3-ne", "3 Nephi", 30),
    ("4-ne", "4-ne", "4 Nephi", 1),
    ("morm", "morm", "Mormon", 9),
    ("ether", "ether", "Ether", 15),
    ("moro", "moro", "Moroni", 10),
]


class VerseParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.verses = {}
        self.current = None
        self.parts = []
        self.suppressed = 0

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        classes = set(attributes.get("class", "").split())
        if tag == "p":
            match = re.fullmatch(r"p([1-9][0-9]*)", attributes.get("id", ""))
            if match:
                self.current = int(match.group(1))
                self.parts = []
        if self.current is not None and (tag == "sup" or
                ("note-ref" in classes) or ("study-note-ref" in classes)):
            self.suppressed += 1

    def handle_endtag(self, tag):
        if self.current is not None and tag in ("sup", "a"):
            self.suppressed = max(0, self.suppressed - 1)
        if self.current is not None and tag == "p":
            text = unicodedata.normalize("NFC", "".join(self.parts))
            text = re.sub(r"\s+", " ", text).strip()
            text = re.sub(r"^[0-9]+\s+", "", text)
            if text:
                self.verses[self.current] = text
            self.current = None
            self.parts = []

    def handle_startendtag(self, tag, attrs):
        return

    def handle_data(self, data):
        if self.current is not None and self.suppressed == 0:
            self.parts.append(data)


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def fetch_chapter(code, slug, chapter):
    url = f"https://www.churchofjesuschrist.org/study/scriptures/bofm/{slug}/{chapter}?lang=eng"
    response = requests.get(url, timeout=30, allow_redirects=True)
    if response.status_code != 200 or response.url.startswith("https://www.churchofjesuschrist.org/study/error"):
        raise RuntimeError(f"Official chapter fetch failed for {slug} {chapter} (HTTP {response.status_code})")
    parser = VerseParser()
    parser.feed(response.text)
    require(parser.verses, f"No verses found for {slug} {chapter}")
    numbers = sorted(parser.verses)
    require(numbers == list(range(1, numbers[-1] + 1)),
            f"Verse gaps or extra IDs in {slug} {chapter}: {numbers}")
    return url, parser.verses


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    verses = []
    chapter_counts = {}
    fetch_count = 0
    for code, slug, name, chapters in BOOKS:
        for chapter in range(1, chapters + 1):
            url, chapter_verses = fetch_chapter(code, slug, chapter)
            fetch_count += 1
            chapter_counts[f"{code}/{chapter}"] = len(chapter_verses)
            for number in sorted(chapter_verses):
                verses.append({
                    "book": code,
                    "book_name": name,
                    "chapter": chapter,
                    "number": number,
                    "text": chapter_verses[number],
                    "source_url": url,
                })
            time.sleep(0.08)

    require(fetch_count == 239, f"Expected 239 chapter requests, got {fetch_count}")
    require(len(verses) > 6000, "Fetched corpus is unexpectedly short")
    require(all(verse["text"] and "\ufffd" not in verse["text"] for verse in verses),
            "Empty or malformed verse text")
    require((verses[0]["book"], verses[0]["chapter"], verses[0]["number"]) == ("1-ne", 1, 1),
            "Preparation does not begin at 1 Nephi 1")
    require((verses[-1]["book"], verses[-1]["chapter"], verses[-1]["number"]) == ("moro", 10, 34),
            "Preparation does not end at Moroni 10:34")

    payload = {
        "publication": "Book of Mormon",
        "source": "Official Church study scriptures",
        "sourceScope": "Book of Mormon only",
        "chapterCounts": {code: chapters for code, _slug, _name, chapters in BOOKS},
        "chapterVerseCounts": chapter_counts,
        "verses": verses,
    }
    output = OUT / "verses.json"
    output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    digest = hashlib.sha256(output.read_bytes()).hexdigest()
    print(json.dumps({"chapters": fetch_count, "verses": len(verses), "sha256": digest}))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1)
