#!/usr/bin/env python3
"""Resolve Cursor User API Key — only accepts crsr_/cursor_ integration keys."""

from __future__ import annotations

import os
import re
from pathlib import Path

WORKSPACE = Path(__file__).resolve().parent.parent
KEY_FILE = WORKSPACE / ".agentchatbus" / "cursor-api-key"
KEY_RE = re.compile(r"^(crsr_[A-Za-z0-9_-]{20,}|cursor_[A-Za-z0-9_-]{20,})$")


def _normalize(key: str | None) -> str | None:
    if not key:
        return None
    key = key.strip()
    return key if KEY_RE.match(key) else None


def load_from_file() -> str | None:
    if not KEY_FILE.exists():
        return None
    text = KEY_FILE.read_text(encoding="utf-8").strip()
    if text.startswith("#") or not text:
        return None
    return _normalize(text)


def save_to_file(key: str) -> None:
    key = _normalize(key)
    if not key:
        raise ValueError("Invalid Cursor API key format (expected crsr_... or cursor_...)")
    KEY_FILE.parent.mkdir(parents=True, exist_ok=True)
    KEY_FILE.write_text(key + "\n", encoding="utf-8")


def resolve_api_key() -> str | None:
    return _normalize(os.environ.get("CURSOR_API_KEY")) or load_from_file()


def has_cursor_agent() -> bool:
    return bool(resolve_api_key())


def configure_from_arg(key: str) -> None:
    save_to_file(key.strip())
    os.environ["CURSOR_API_KEY"] = key.strip()


if __name__ == "__main__":
    key = resolve_api_key()
    if key:
        print(f"ok prefix={key[:16]}...")
    else:
        print("missing — run: python scripts/setup-cursor-api-key.py")
