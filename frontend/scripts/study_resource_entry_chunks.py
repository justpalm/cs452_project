"""Entry-oriented Study Resources chunking with paragraph and table-row limits."""
from hashlib import sha256


SECTION_TITLES = {
    "bd": "Bible Dictionary",
    "gs": "Guide to the Scriptures",
    "jst": "Joseph Smith Translation",
}


def build_entry_page(page, title):
    section = page["section"]
    if (section not in SECTION_TITLES or not page["units"] or not title or
            not isinstance(page.get("chapter"), int) or page["chapter"] < 1):
        raise ValueError("Unsupported or empty Study Resources entry")
    prefix = f"{SECTION_TITLES[section]} — {title}"
    chunks = []
    group = []

    def flush():
        if not group:
            return
        headings = group[0]["headings"]
        contextual = [heading["text"] for heading in headings
                      if heading["text"].casefold() != title.casefold()]
        context = " — ".join([prefix, *contextual])
        body = "\n\n".join(unit["text"] for unit in group)
        text = context + "\n\n" + body
        chunks.append({
            "start_unit": group[0]["number"],
            "end_unit": group[-1]["number"],
            "start_anchor": group[0]["anchor"],
            "end_anchor": group[-1]["anchor"],
            "paragraph_count": sum(unit["kind"] != "table-row" for unit in group),
            "text": text,
            "content_hash": sha256(text.encode("utf-8")).hexdigest(),
        })
        group.clear()

    for unit in page["units"]:
        if group and unit["headings"] != group[0]["headings"]:
            flush()
        if unit["kind"] == "table-row":
            flush()
            group.append(unit)
            flush()
            continue
        group.append(unit)
        if sum(item["kind"] != "table-row" for item in group) == 2:
            flush()
    flush()

    units = []
    for chunk_index, chunk in enumerate(chunks):
        for number in range(chunk["start_unit"], chunk["end_unit"] + 1):
            source_unit = page["units"][number - 1]
            units.append({
                "number": source_unit["number"],
                "text": source_unit["text"],
                "anchor": source_unit["anchor"],
                "boundary": f'{page["path"]}/{chunk_index}',
            })
        if chunk["paragraph_count"] > 2:
            raise ValueError("Entry chunk exceeds two paragraph-like units")
    if len(units) != len(page["units"]):
        raise ValueError("Entry chunk coverage mismatch")

    return {
        "path": page["path"],
        "title": title,
        "book": section.replace("/", "-"),
        "chapter": page["chapter"],
        "htmlSha256": page["htmlSha256"],
        "units": units,
        "chunks": chunks,
    }
