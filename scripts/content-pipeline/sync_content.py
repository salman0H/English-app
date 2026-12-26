"""
Content Sync Pipeline — زبان برای فرار از ایران
Fetches educational content from:
  1. Google Sheet: Loghat class Masoud joon (A:F table -> vocabulary JSON)
  2. Google Doc:   Grammar in use for myself (33 sections -> grammar handbook JSON)
  3. Google Doc:   English Class (sessions + vocabulary -> class notes JSON)
"""

from __future__ import annotations

import hashlib
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from google.oauth2 import service_account
from googleapiclient.discovery import build

SCOPES = [
    "https://www.googleapis.com/auth/documents.readonly",
    "https://www.googleapis.com/auth/spreadsheets.readonly",
]

ROOT_DIR = Path(__file__).resolve().parents[2]
CONTENT_DIR = ROOT_DIR / "public" / "content"


def slugify_id(prefix: str, text: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "_", text.strip().lower()).strip("_")
    if not cleaned:
        cleaned = hashlib.sha1(text.encode("utf-8")).hexdigest()[:10]
    return f"{prefix}_{cleaned[:48]}"


def get_credentials() -> service_account.Credentials:
    raw = os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON", "").strip()
    if not raw:
        raise RuntimeError(
            "GOOGLE_SERVICE_ACCOUNT_JSON secret is missing. "
            "Add your Google Service Account JSON to GitHub Actions Secrets."
        )
    info = json.loads(raw)
    return service_account.Credentials.from_service_account_info(info, scopes=SCOPES)


def extract_doc_text(doc_payload: dict[str, Any]) -> str:
    """Converts a Google Docs API body into clean Markdown-like lines."""
    lines: list[str] = []
    body = doc_payload.get("body", {}).get("content", [])

    for element in body:
        paragraph = element.get("paragraph")
        if paragraph:
            style = paragraph.get("paragraphStyle", {}).get("namedStyleType", "")
            parts: list[str] = []
            for elem in paragraph.get("elements", []):
                text_run = elem.get("textRun")
                if text_run and text_run.get("content"):
                    parts.append(text_run["content"])
            text = "".join(parts).strip()
            if not text:
                continue
            if style == "HEADING_1":
                lines.append(f"# {text}")
            elif style == "HEADING_2":
                lines.append(f"## {text}")
            elif style == "HEADING_3":
                lines.append(f"### {text}")
            else:
                lines.append(text)

        table = element.get("table")
        if table:
            for row in table.get("tableRows", []):
                cells: list[str] = []
                for cell in row.get("tableCells", []):
                    cell_parts: list[str] = []
                    for c_elem in cell.get("content", []):
                        c_para = c_elem.get("paragraph")
                        if not c_para:
                            continue
                        for r in c_para.get("elements", []):
                            tr = r.get("textRun")
                            if tr and tr.get("content"):
                                cell_parts.append(tr["content"].strip())
                    cells.append(" ".join(p for p in cell_parts if p))
                if any(cells):
                    lines.append(" | ".join(cells))

    return "\n".join(lines)


def sync_vocab_sheet(sheets_service: Any, sheet_id: str) -> list[dict[str, Any]]:
    result = (
        sheets_service.spreadsheets()
        .values()
        .get(spreadsheetId=sheet_id, range="Sheet1!A2:F1000")
        .execute()
    )
    rows = result.get("values", [])
    items: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    for idx, row in enumerate(rows, start=1):
        padded = row + [""] * (6 - len(row))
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
                        "title": current_title,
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
                "title": current_title,
                "body": "\n".join(current_lines).strip(),
            }
        )

    return sections


def sync_grammar_doc(docs_service: Any, doc_id: str) -> list[dict[str, Any]]:
    doc = docs_service.documents().get(documentId=doc_id).execute()
    text = extract_doc_text(doc)
    sections = parse_heading_sections(text, "grammar")

    out_path = CONTENT_DIR / "grammar" / "grammar-handbook.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(sections, ensure_ascii=False, indent=2), encoding="utf-8")
    return sections


def sync_english_class_doc(docs_service: Any, doc_id: str) -> list[dict[str, Any]]:
    doc = docs_service.documents().get(documentId=doc_id).execute()
    text = extract_doc_text(doc)
    sections = parse_heading_sections(text, "class")

    out_path = CONTENT_DIR / "units" / "english-class.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(sections, ensure_ascii=False, indent=2), encoding="utf-8")
    return sections


def main() -> None:
    creds = get_credentials()
    docs_service = build("docs", "v1", credentials=creds)
    sheets_service = build("sheets", "v4", credentials=creds)

    vocab_sheet_id = os.environ.get("VOCAB_SHEET_ID", "").strip()
    grammar_doc_id = os.environ.get("GRAMMAR_DOC_ID", "").strip()
    class_doc_id = os.environ.get("ENGLISH_CLASS_DOC_ID", "").strip()

    summary: dict[str, Any] = {
        "syncedAt": datetime.now(timezone.utc).isoformat(),
        "sources": {},
    }

    if vocab_sheet_id:
        vocab_items = sync_vocab_sheet(sheets_service, vocab_sheet_id)
        summary["sources"]["vocabularySheet"] = {
            "file": "vocabulary/class-vocab.json",
            "count": len(vocab_items),
        }

    if grammar_doc_id:
        grammar_sections = sync_grammar_doc(docs_service, grammar_doc_id)
        summary["sources"]["grammarHandbook"] = {
            "file": "grammar/grammar-handbook.json",
            "count": len(grammar_sections),
        }

    if class_doc_id:
        class_sections = sync_english_class_doc(docs_service, class_doc_id)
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
