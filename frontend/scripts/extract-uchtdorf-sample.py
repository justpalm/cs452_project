"""Bounded BYU sample adapter. Offline by default; --fetch explicitly saves one public page."""
from html.parser import HTMLParser
from pathlib import Path
import argparse
import hashlib
import json
import re
import unicodedata
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
SOURCE_URL = "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/"
SOURCE = ROOT / "data/sources/byu-speeches/uchtdorf-2025-04-15.html"
OUT = ROOT / "data/samples/uchtdorf-2025-04-15"
SOURCE_SHA256 = "8af2edbe9a8d64ed84ddb5551d27839aad01625e950021b2eba9132136ea99ce"
COPYRIGHT = "© by Intellectual Reserve, Inc. All rights reserved."
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}


class Element:
    def __init__(self, tag, attrs=()):
        self.tag, self.attrs, self.children = tag, dict(attrs), []

    def has_class(self, name):
        return name in self.attrs.get("class", "").split()

    def walk(self):
        yield self
        for child in self.children:
            if isinstance(child, Element):
                yield from child.walk()


class Document(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Element("document")
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Element(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                self.stack = self.stack[:index]
                return

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def normalized(value):
    result = re.sub(r"\s+", " ", unicodedata.normalize("NFC", value)).strip()
    if "\ufffd" in result or not result:
        raise ValueError("Empty or damaged body text")
    return result


def body_text(node):
    if isinstance(node, str):
        return node
    if node.tag == "sup":
        refs = [child for child in node.children if isinstance(child, Element)]
        if len(refs) != 1 or not refs[0].has_class("individual-speech__footnote-ref"):
            raise ValueError("Unrecognized superscript; refusing to drop source text")
        return ""
    if node.tag == "br":
        return " "
    if node.tag in {"script", "style", "aside", "figure"}:
        raise ValueError("Unexpected non-body element within passage")
    return "".join(body_text(child) for child in node.children)


def parse_document(html):
    document = Document()
    document.feed(html)
    return document.root


def extract_paragraphs(root):
    containers = [node for node in root.walk() if node.has_class("individual-speech__content")]
    if len(containers) != 1:
        raise ValueError("Expected exactly one speech body")
    paragraphs, anchor, may_attach_list = [], None, False
    copyright_seen = False
    seen_anchors = set()
    for node in containers[0].children:
        if isinstance(node, str):
            if node.strip():
                raise ValueError("Unexpected unwrapped body text")
            continue
        if copyright_seen:
            raise ValueError("Unexpected content after terminal copyright notice")
        if node.tag == "h2" and node.has_class("wp-block-heading"):
            anchor = node.attrs.get("id", "")
            if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_.:-]*", anchor) or anchor in seen_anchors:
                raise ValueError("Missing or duplicate real heading anchor")
            seen_anchors.add(anchor)
            may_attach_list = False
        elif node.tag == "p" and node.has_class("wp-block-paragraph"):
            if not anchor:
                raise ValueError("Paragraph before section heading")
            text = normalized(body_text(node))
            if text == COPYRIGHT:
                copyright_seen = True
                continue
            paragraphs.append({"number": len(paragraphs) + 1,
                               "text": text, "section_anchor": anchor})
            may_attach_list = True
        elif node.tag in {"ul", "ol"} and node.has_class("wp-block-list"):
            if not may_attach_list:
                raise ValueError("List without introducing paragraph in the same section")
            items = [child for child in node.children if isinstance(child, Element)]
            if not items or any(item.tag != "li" for item in items):
                raise ValueError("Unexpected list structure")
            if any(child.tag in {"ul", "ol"} for item in items for child in item.walk()):
                raise ValueError("Nested lists require a separately reviewed parsing rule")
            paragraphs[-1]["text"] += "\n\n" + "\n".join(normalized(body_text(item)) for item in items)
        else:
            raise ValueError(f"Unexpected body block: {node.tag}; review source layout")
    if not paragraphs:
        raise ValueError("No body paragraphs")
    return paragraphs


def main():
    arguments = argparse.ArgumentParser()
    arguments.add_argument("--fetch", action="store_true", help="Fetch only the named public speech, without credentials")
    if arguments.parse_args().fetch:
        with urlopen(Request(SOURCE_URL, headers={"User-Agent": "GospelLibraryAI-ClassSample/1.0"}), timeout=30) as response:
            if response.url != SOURCE_URL:
                raise ValueError("Unexpected redirect")
            payload = response.read(2_000_001)
        if len(payload) > 2_000_000 or hashlib.sha256(payload).hexdigest() != SOURCE_SHA256:
            raise ValueError("Source snapshot changed; review before replacing the retained HTML")
        SOURCE.parent.mkdir(parents=True, exist_ok=True)
        SOURCE.write_bytes(payload)
    payload = SOURCE.read_bytes()
    if hashlib.sha256(payload).hexdigest() != SOURCE_SHA256:
        raise ValueError("Source snapshot differs from the reviewed sample")
    root = parse_document(payload.decode("utf-8"))
    for class_name, expected in [("individual-speech__title", "Joyfully Receive the Unexpected Messiah"),
                                 ("individual-speech__speaker-name", "Dieter F. Uchtdorf"),
                                 ("individual-speech__date", "15 Apr 2025")]:
        nodes = [node for node in root.walk() if node.has_class(class_name)]
        if len(nodes) != 1 or normalized(body_text(nodes[0])) != expected:
            raise ValueError(f"Unexpected source metadata: {class_name}")
    paragraphs = extract_paragraphs(root)
    if len(paragraphs) != 78 or len({p["section_anchor"] for p in paragraphs}) != 7:
        raise ValueError("Expected 78 paragraphs across seven sections")
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "paragraphs.json").write_text(json.dumps(paragraphs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"paragraphs": len(paragraphs), "sections": 7, "output": str(OUT / "paragraphs.json")}))


if __name__ == "__main__":
    main()
