#!/usr/bin/env python3
"""Disable AgentChatBus auto administrator switch for debate thread."""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request

BUS_URL = "http://127.0.0.1:39765"
THREAD_ID = "c8cbb3a4-4a9d-414b-b963-96796c951e1b"


def api_get_settings() -> dict:
    with urllib.request.urlopen(f"{BUS_URL}/api/threads/{THREAD_ID}/settings", timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def api_disable_auto_admin() -> dict:
    body = json.dumps({"auto_administrator_enabled": False}).encode("utf-8")
    req = urllib.request.Request(
        f"{BUS_URL}/api/threads/{THREAD_ID}/settings",
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> int:
    try:
        before = api_get_settings()
        print("before:", json.dumps(before, ensure_ascii=False, indent=2))
        after = api_disable_auto_admin()
        print("after:", json.dumps(after, ensure_ascii=False, indent=2))
        if not after.get("auto_administrator_enabled"):
            print("OK: auto administrator disabled for thread")
            return 0
        print("WARN: setting may not have applied", file=sys.stderr)
        return 1
    except urllib.error.URLError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
