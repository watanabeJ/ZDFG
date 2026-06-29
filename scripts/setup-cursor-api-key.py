#!/usr/bin/env python3
"""One-shot setup: validate/save Cursor User API Key and restart workers."""

from __future__ import annotations

import re
import subprocess
import sys
import time
import webbrowser
from pathlib import Path

import httpx

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent
sys.path.insert(0, str(SCRIPTS))

from cursor_api_key import KEY_FILE, load_from_file, save_to_file  # noqa: E402

KEY_RE = re.compile(r"^(crsr_[A-Za-z0-9_-]{20,}|cursor_[A-Za-z0-9_-]{20,})$")
DASHBOARD = "https://cursor.com/dashboard?tab=integrations"


def validate_key(key: str) -> tuple[bool, str]:
    key = key.strip()
    if not KEY_RE.match(key):
        return False, "格式应为 crsr_... 或 cursor_..."
    try:
        r = httpx.get(
            "https://api.cursor.com/v1/me",
            auth=(key, ""),
            timeout=15,
        )
        if r.status_code == 200:
            data = r.json()
            name = data.get("apiKeyName") or data.get("userEmail") or "ok"
            return True, f"验证通过: {name}"
        return False, f"API 返回 {r.status_code}: {r.text[:120]}"
    except httpx.HTTPError as exc:
        return False, f"网络错误: {exc}"


def try_clipboard() -> str | None:
    try:
        import tkinter as tk

        root = tk.Tk()
        root.withdraw()
        text = root.clipboard_get().strip()
        root.destroy()
        if KEY_RE.match(text):
            return text
    except Exception:
        pass
    return None


def restart_workers() -> None:
    ps1 = SCRIPTS / "start-agentchatbus-workers.ps1"
    if ps1.exists():
        subprocess.Popen(
            ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ps1)],
            cwd=str(ROOT),
            creationflags=getattr(subprocess, "CREATE_NEW_CONSOLE", 0),
        )


def main() -> int:
    existing = load_from_file()
    if existing and KEY_RE.match(existing):
        ok, msg = validate_key(existing)
        if ok:
            print(f"[setup] 已有有效 Key: {msg}")
            return 0
        print(f"[setup] 已有 Key 无效: {msg}")

    clip = try_clipboard()
    if clip:
        ok, msg = validate_key(clip)
        if ok:
            save_to_file(clip)
            print(f"[setup] 已从剪贴板保存 Key: {msg}")
            restart_workers()
            return 0
        print(f"[setup] 剪贴板 Key 无效: {msg}")

    if len(sys.argv) > 1 and KEY_RE.match(sys.argv[1].strip()):
        key = sys.argv[1].strip()
        ok, msg = validate_key(key)
        if ok:
            save_to_file(key)
            print(f"[setup] 已保存 Key: {msg}")
            restart_workers()
            return 0
        print(f"[setup] 提供的 Key 无效: {msg}")
        return 1

    print("[setup] 未找到有效 Cursor User API Key")
    print(f"[setup] 正在打开: {DASHBOARD}")
    print("[setup] 请在页面创建 API Key，复制后：")
    print(f"  python scripts/setup-cursor-api-key.py <你的Key>")
    print("  或直接复制到剪贴板后重新运行本脚本")
    webbrowser.open(DASHBOARD)

    for i in range(120):
        time.sleep(2)
        clip = try_clipboard()
        if not clip:
            continue
        ok, msg = validate_key(clip)
        if ok:
            save_to_file(clip)
            print(f"\n[setup] 检测到剪贴板 Key，已保存: {msg}")
            restart_workers()
            return 0
        if i % 15 == 0:
            print(f"[setup] 等待剪贴板... ({i*2}s)")

    print("[setup] 超时。请手动运行: python scripts/setup-cursor-api-key.py <Key>")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
