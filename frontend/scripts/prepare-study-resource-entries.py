"""Re-validate retained Study Resources snapshots and build entry-oriented chunks."""
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path

from scripture_collection import digest, json_bytes, require, save_once
from study_preparation import prepare_page
from study_resource_entry_chunks import build_entry_page


SOURCE_CATALOGUE_SHA256 = "3f4e267e3224ed447676bf23a28703aa69cb2cab026ebb6c035bb7d758a27412"
EXPECTED_COUNTS = {"bd": 1275, "gs": 958, "jst": 109}
RETAINED_SECTIONS = set(EXPECTED_COUNTS)


def prepare_entry(entry, retained, root):
    require(retained["book"] == entry["section"] and
            isinstance(retained["chapter"], int) and retained["chapter"] > 0,
            f"Invalid section/entry locator: {entry['path']}")
    name = entry["path"].replace("/", "__")
    snapshot = root / "data/sources/study-resources-v1/pages" / (name + ".html")
    receipt_path = snapshot.with_suffix(".receipt.json")
    raw = snapshot.read_bytes()
    receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
    source_hash = digest(raw)
    require(receipt["sha256"] == source_hash, f"Snapshot receipt mismatch: {entry['path']}")
    require(receipt["url"] == f'https://beta.churchofjesuschrist.org/study/scriptures/{entry["path"]}?lang=eng',
            f"Snapshot URL mismatch: {entry['path']}")
    require(retained["htmlSha256"] == source_hash, f"Retained catalogue source hash mismatch: {entry['path']}")
    prepared = prepare_page(entry, raw.decode("utf-8"))
    require(prepared["status"] == "prepared-candidate" and not prepared["issues"],
            f"Source parser requires review: {entry['path']}")
    require(len(prepared["units"]) == len(retained["units"]),
            f"Source unit count differs: {entry['path']}")
    for actual, expected in zip(prepared["units"], retained["units"]):
        require(actual["number"] == expected["number"] and actual["text"] == expected["text"] and
                actual["anchor"] == expected["anchor"],
                f"Source unit differs from retained catalogue: {entry['path']} unit {actual['number']}")
    page = build_entry_page({
        **prepared,
        "chapter": retained["chapter"],
    }, retained["title"])
    return page


def prepare_worker(args):
    entry, retained, root_string = args
    root = Path(root_string)
    page = prepare_entry(entry, retained, root)
    output = root / "data/preparations/study-resources-entry-v1/pages" / (
        entry["path"].replace("/", "__") + ".json")
    save_once(output, json_bytes(page))
    return page


def main():
    root = Path(__file__).resolve().parents[2]
    source_path = root / "data/imports/study-resources-v1/catalogue.json"
    source_bytes = source_path.read_bytes()
    require(digest(source_bytes) == SOURCE_CATALOGUE_SHA256, "Pinned source catalogue hash mismatch")
    source = json.loads(source_bytes)
    require(source["inventoryHash"] == "ff13454673560403ebe9f36a5380270f6e306a06bcebd0c37f998f3aa435ec7e",
            "Pinned Study Resources inventory mismatch")

    selected = []
    counts = {section: 0 for section in EXPECTED_COUNTS}
    for retained in source["pages"]:
        section = retained["path"].split("/", 1)[0]
        if section not in RETAINED_SECTIONS:
            continue
        counts[section] += 1
        selected.append(({"path": retained["path"], "section": section}, retained, str(root)))
    require(counts == EXPECTED_COUNTS, f"Unexpected retained section counts: {counts}")

    pages = []
    with ProcessPoolExecutor(max_workers=4) as pool:
        pages = list(pool.map(prepare_worker, selected, chunksize=8))
    counts_by_section = {section: 0 for section in EXPECTED_COUNTS}
    ordinals_by_section = {section: [] for section in EXPECTED_COUNTS}
    for page in pages:
        counts_by_section[page["book"]] += 1
        ordinals_by_section[page["book"]].append(page["chapter"])
        require(all(chunk["paragraph_count"] <= 2 for chunk in page["chunks"]),
                f"Paragraph limit exceeded: {page['path']}")
        require(all(chunk["content_hash"] == digest(chunk["text"].encode("utf-8"))
                    for chunk in page["chunks"]), f"Chunk hash mismatch: {page['path']}")
        expected_units = list(range(1, len(page["units"]) + 1))
        require([unit["number"] for unit in page["units"]] == expected_units,
                f"Unit coverage mismatch: {page['path']}")
    require(counts_by_section == EXPECTED_COUNTS, f"Prepared section counts differ: {counts_by_section}")
    for section, count in EXPECTED_COUNTS.items():
        require(sorted(ordinals_by_section[section]) == list(range(1, count + 1)),
                f"Entry ordinals are not unique and contiguous: {section}")

    inputs = []
    for page in pages:
        for chunk in page["chunks"]:
            inputs.append({
                "path": page["path"],
                "startUnit": chunk["start_unit"],
                "endUnit": chunk["end_unit"],
                "startAnchor": chunk["start_anchor"],
                "endAnchor": chunk["end_anchor"],
                "contentHash": chunk["content_hash"],
                "text": chunk["text"],
            })
    catalogue = {
        "inventoryHash": source["inventoryHash"],
        "sourceCatalogueSha256": SOURCE_CATALOGUE_SHA256,
        "pages": pages,
    }
    catalogue_bytes = json_bytes(catalogue)
    save_once(root / "data/imports/study-resources-entry-v1/catalogue.json", catalogue_bytes)
    input_hash = digest(json_bytes(inputs))
    audit = {
        "sections": counts,
        "pages": len(pages),
        "units": sum(len(page["units"]) for page in pages),
        "chunks": len(inputs),
        "inputHash": input_hash,
        "catalogueSha256": digest(catalogue_bytes),
        "chunkerVersion": 7,
        "embeddingConfiguration": 7,
    }
    save_once(root / "data/preparations/study-resources-entry-v1/audit.json", json_bytes(audit))
    print(json.dumps(audit, sort_keys=True))


if __name__ == "__main__":
    main()
