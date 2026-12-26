"""
Content Sync Pipeline — زبان برای فرار از ایران
Fetches public (Anyone with the link) Google Docs & Sheets with zero external dependencies:
  1. Google Sheet: Loghat class Masoud joon (CSV export -> vocabulary JSON)
  2. Google Doc:   Grammar in use for myself (Markdown/Text export -> grammar handbook JSON)
  3. Google Doc:   English Class (Markdown/Text export -> class notes JSON)
"""

from __future__ import annotations

import csv
import hashlib
import io
import json
import os
import re
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parents[2]
CONTENT_DIR = ROOT_DIR / "public" / "content"


def extract_google_id(raw_value: str) -> str:
    """Accepts either a full Google Docs/Sheets URL or a bare document ID."""
    value = raw_value.strip()
    if not value:
        return ""
    match = re.search(r"/d/([a-zA-Z0-9_-]+)", value)
    return match.group(1) if match else value


def slugify_id(prefix: str, text: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "_", text.strip().lower()).strip("_")
    if not cleaned:
        cleaned = hashlib.sha1(text.encode("utf-8")).hexdigest()[:10]
    return f"{prefix}_{cleaned[:48]}"


def fetch_url_text(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (ZabanContentSync/1.0)"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8-sig")


def sync_vocab_sheet(sheet_id_or_url: str) -> list[dict[str, Any]]:
    sheet_id = extract_google_id(sheet_id_or_url)
    url = "".join(["https://docs.google.com/spreadsheets/d/", sheet_id, "/export?format=csv"])
    csv_text = fetch_url_text(url)

    reader = csv.reader(io.StringIO(csv_text))
    rows = list(reader)
    data_rows = rows[1:] if len(rows) > 1 else []

    items: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    for idx, row in enumerate(data_rows, start=1):
        padded = row + [""] * max(0, 6 - len(row))
        no_str, word, meaning_fa, def_en, synonyms_raw, pos = [c.strip() for c in padded[:6]]
        if not word:
            continue

        item_id = slugify_id("sheet_v", word)
        if item_id in seen_ids:
            item_id = f"{item_id}_{idx}"
        seen_ids.add(item_id)

        synonyms = [s.strip() for s in re.split(r"[;،,]", synonyms_raw) if s.strip()]
        items.append(
            {
                "id": item_id,
                "order": int(no_str) if no_str.isdigit() else idx,
                "word": word,
                "phonetic": "",
                "partOfSpeech": pos or "phrase",
                "level": "B1",
                "meaningFa": meaning_fa,
                "definitionEn": def_en,
                "collocations": [],
                "synonyms": synonyms,
                "antonyms": [],
                "wordFamily": [],
                "examples": [],
                "tags": ["class-vocab"],
                "source": "google_sheets",
            }
        )

    out_path = CONTENT_DIR / "vocabulary" / "class-vocab.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    return items


def fetch_public_doc_markdown(doc_id_or_url: str) -> str:
    doc_id = extract_google_id(doc_id_or_url)
    md_url = "".join(["https://docs.google.com/document/d/", doc_id, "/export?format=md"])
    try:
        return fetch_url_text(md_url)
    except Exception:
        txt_url = "".join(["https://docs.google.com/document/d/", doc_id, "/export?format=txt"])
        return fetch_url_text(txt_url)


def parse_heading_sections(markdown_text: str, prefix: str) -> list[dict[str, Any]]:
    sections: list[dict[str, Any]] = []
    current_title = ""
    current_lines: list[str] = []

    for line in markdown_text.splitlines():
        if line.startswith("# "):
            if current_title and current_lines:
                sections.append(
                    {
                        "id": slugify_id(prefix, current_title),
                        "title": current_title.replace("**", "").strip(),
                        "body": "\n".join(current_lines).strip(),
                    }
                )
            current_title = line[2:].strip()
            current_lines = []
        else:
            current_lines.append(line)

    if current_title and current_lines:
        sections.append(
            {
                "id": slugify_id(prefix, current_title),
                "title": current_title.replace("**", "").strip(),
                "body": "\n".join(current_lines).strip(),
            }
        )

    if not sections and markdown_text.strip():
        sections.append(
            {
                "id": f"{prefix}_full",
                "title": "Content",
                "body": markdown_text.strip(),
            }
        )

    return sections


def sync_doc(doc_id_or_url: str, prefix: str, relative_out: str) -> list[dict[str, Any]]:
    text = fetch_public_doc_markdown(doc_id_or_url)
    sections = parse_heading_sections(text, prefix)

    out_path = CONTENT_DIR / relative_out
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(sections, ensure_ascii=False, indent=2), encoding="utf-8")
    return sections


def main() -> None:
    vocab_sheet_id = os.environ.get("VOCAB_SHEET_ID", "").strip()
    grammar_doc_id = os.environ.get("GRAMMAR_DOC_ID", "").strip()
    class_doc_id = os.environ.get("ENGLISH_CLASS_DOC_ID", "").strip()

    if not any([vocab_sheet_id, grammar_doc_id, class_doc_id]):
        raise RuntimeError(
            "At least one of VOCAB_SHEET_ID, GRAMMAR_DOC_ID, or ENGLISH_CLASS_DOC_ID must be set."
        )

    summary: dict[str, Any] = {
        "syncedAt": datetime.now(timezone.utc).isoformat(),
        "sources": {},
    }

    if vocab_sheet_id:
        vocab_items = sync_vocab_sheet(vocab_sheet_id)
        summary["sources"]["vocabularySheet"] = {
            "file": "vocabulary/class-vocab.json",
            "count": len(vocab_items),
        }

    if grammar_doc_id:
        grammar_sections = sync_doc(grammar_doc_id, "grammar", "grammar/grammar-handbook.json")
        summary["sources"]["grammarHandbook"] = {
            "file": "grammar/grammar-handbook.json",
            "count": len(grammar_sections),
        }

    if class_doc_id:
        class_sections = sync_doc(class_doc_id, "class", "units/english-class.json")
        summary["sources"]["englishClass"] = {
            "file": "units/english-class.json",
            "count": len(class_sections),
        }

    manifest_path = CONTENT_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    manifest["updatedAt"] = summary["syncedAt"]
    manifest["syncedSources"] = summary["sources"]
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
