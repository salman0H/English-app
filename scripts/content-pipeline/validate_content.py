"""Validates generated JSON content files before GitHub Actions commits them."""

from __future__ import annotations

import json
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
CONTENT_DIR = ROOT_DIR / "public" / "content"


def validate_json_file(path: Path) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, list):
        ids = [item.get("id") for item in data if isinstance(item, dict)]
        if len(ids) != len(set(ids)):
            raise ValueError(f"Duplicate IDs detected in {path.name}")
    elif not isinstance(data, dict):
        raise ValueError(f"Unexpected root JSON type in {path.name}")


def main() -> None:
    json_files = sorted(CONTENT_DIR.rglob("*.json"))
    if not json_files:
        raise RuntimeError("No content JSON files found to validate.")
    for jf in json_files:
        validate_json_file(jf)
    print(f"Validated {len(json_files)} content JSON files successfully.")


if __name__ == "__main__":
    main()
