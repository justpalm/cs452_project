"""Run the bounded D&C / Pearl of Great Price / KJV collector."""
from pathlib import Path
import argparse
import json
import sys

from scripture_collection import ChurchScriptureCollector


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true", help="Permit bounded public downloads; default is offline")
    parser.add_argument("--inventory", action="store_true", help="Validate and retain only the four TOCs and page inventory")
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    folder = Path(__file__).resolve().parents[2] / "data/sources/standard-works-expansion"
    collector = ChurchScriptureCollector(folder, fetch=args.fetch, workers=args.workers)
    if args.inventory:
        from scripture_collection import save_once, json_bytes
        inventory = collector.discover_pages()
        save_once(folder / "manifest.json", json_bytes(inventory))
        print(json.dumps({"pages": len(inventory), "mode": "inventory"}))
    else:
        payload = collector.collect()
        print(json.dumps({"pages": len(payload["pages"]), "units": sum(len(p["units"]) for p in payload["pages"]), "mode": "collected-not-embedded"}))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1)
