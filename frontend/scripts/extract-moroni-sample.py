"""Bounded offline PDF preparation tool, not a general scripture parser.

Requires PyMuPDF. Does not load environment files, use network APIs, or write DBs.
"""
from pathlib import Path
import hashlib
import json
import re
import unicodedata
import pymupdf as fitz

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "data/sources/scriptures/Triple_Combination.pdf"
OUT = ROOT / "data/samples/moroni-7"
SOURCE_SHA256 = "f2d6d2545e871abe67b5ded9afc09380813f28a424c367a2426445a9d974a6fe"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def clean_line(line):
    parts = []
    for span in line["spans"]:
        if span["size"] < 8:
            require(re.fullmatch(r"[a-z]\s*", span["text"]) is not None,
                    "Unexpected small text: refusing to silently drop it")
            continue  # Superscript cross-reference letters, never passage words.
        parts.append(span["text"])
    return unicodedata.normalize("NFC", "".join(parts))


def join_lines(lines):
    text = ""
    repairs = []
    for line in lines:
        value = re.sub(r"\s+", " ", line["text"]).strip()
        if re.search(r"[a-z][-\u00ad]$", text) and re.match(r"^[a-z]", value):
            repairs.append([text.split()[-1], value.split()[0]])
            text = text[:-1] + value
        else:
            text += (" " if text else "") + value
    return text, repairs


def main():
    fingerprint = hashlib.sha256(SOURCE.read_bytes()).hexdigest()
    require(fingerprint == SOURCE_SHA256, "Source PDF changed; review layout before adapting parser")
    source = fitz.open(SOURCE)
    require("6/2013" in source[2].get_text(), "Expected 2013 English edition notice")
    verses = []
    chapter_seen = False
    stopped = False
    for page_index in range(539, 544):
        page = source[page_index]
        rules = [d["rect"].y0 for d in page.get_drawings()
                 if d["rect"].width > 300 and d["rect"].height < 2]
        require(len(rules) == 1, f"Expected one footnote divider on page {page_index + 1}")
        lines = [line for block in page.get_text("dict")["blocks"]
                 for line in block.get("lines", [])
                 if line["bbox"][1] > 38 and line["bbox"][3] < rules[0]]
        lines.sort(key=lambda line: (line["bbox"][0] >= 215, line["bbox"][1]))
        for line in lines:
            value = clean_line(line).strip()
            if value == "Chapter 7":
                require(not chapter_seen and not verses, "Repeated chapter heading")
                chapter_seen = True
                continue
            if value == "Chapter 8":
                require(len(verses) == 48, "Chapter ended before verse 48")
                stopped = True
                break
            if not verses:
                if not value.startswith("And now I, Moroni,"):
                    continue
                require(chapter_seen, "Missing Chapter 7 heading")
                # This edition's opening drop-cap verse has no printed numeral 1.
                verses.append({"number": 1, "lines": []})
            else:
                match = re.match(r"^(\d+)\s+", value)
                if match:
                    number = int(match.group(1))
                    require(number == len(verses) + 1 and number <= 48,
                            f"Nonconsecutive verse start: {number}")
                    verses.append({"number": number, "lines": []})
                    value = value[match.end():]
            verses[-1]["lines"].append({"text": value})
        if stopped:
            break
    require(stopped and len(verses) == 48, "Expected all 48 verses and next-chapter boundary")
    repairs = []
    for verse in verses:
        verse["text"], changes = join_lines(verse["lines"])
        repairs.extend({"verse": verse["number"], "line_end": a, "next_line": b} for a, b in changes)
        require(bool(verse["text"]) and not any(c in verse["text"] for c in ["\ufffd", "\u00ad"]),
                "Empty verse or unresolved extraction artifact")
    require(verses[-1]["text"].endswith("as he is pure. Amen."), "Verse 48 continuation is incomplete")
    OUT.mkdir(parents=True, exist_ok=True)
    # Extraction text is temporary preparation input, never a database chunk row.
    result = [{"number": verse["number"], "text": verse["text"]} for verse in verses]
    (OUT / "verses.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"verses": len(verses), "line_wrap_repairs": len(repairs), "output": str(OUT / "verses.json")}))



if __name__ == "__main__":
    main()
