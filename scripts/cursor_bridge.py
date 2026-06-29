#!/usr/bin/env python3
"""Windows-safe Cursor SDK bridge launcher (avoids selector bug on stderr pipe)."""

from __future__ import annotations

import json
import os
import subprocess
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from cursor_sdk._bridge import READY_LINE_PREFIX, parse_discovery_line
from cursor_sdk._vendor import resolve_bridge_path

BRIDGE_INFO = Path(__file__).resolve().parent.parent / ".agentchatbus" / "bridge.json"


@dataclass
class BridgeInfo:
    url: str
    auth_token: str
    pid: int | None = None

    @classmethod
    def from_discovery(cls, discovery: dict[str, Any]) -> "BridgeInfo":
        url = str(discovery.get("url") or "")
        if not url:
            host = str(discovery.get("host") or "")
            port = discovery.get("port")
            if host and port:
                url = f"http://{host}:{port}"
        token = str(discovery.get("authToken") or "")
        token_file = discovery.get("authTokenFile")
        if not token and token_file:
            token = Path(str(token_file)).read_text(encoding="utf-8").strip()
        if not url or not token:
            raise RuntimeError(f"Invalid bridge discovery: {discovery}")
        pid = discovery.get("pid")
        return cls(url=url, auth_token=token, pid=int(pid) if pid else None)

    def save(self) -> None:
        BRIDGE_INFO.parent.mkdir(parents=True, exist_ok=True)
        BRIDGE_INFO.write_text(
            json.dumps({"url": self.url, "auth_token": self.auth_token, "pid": self.pid}, indent=2),
            encoding="utf-8",
        )

    @classmethod
    def load(cls) -> "BridgeInfo | None":
        if not BRIDGE_INFO.exists():
            return None
        try:
            data = json.loads(BRIDGE_INFO.read_text(encoding="utf-8"))
            return cls(
                url=data["url"],
                auth_token=data["auth_token"],
                pid=data.get("pid"),
            )
        except (json.JSONDecodeError, KeyError, OSError):
            return None


_bridge_proc: subprocess.Popen[str] | None = None
_bridge_lock = threading.Lock()


def _read_discovery_from_stderr(proc: subprocess.Popen[str], timeout: float = 45) -> dict[str, Any]:
    """Read discovery line from bridge stderr via background thread (Windows-safe)."""
    import queue

    assert proc.stderr is not None
    lines: queue.Queue[str | None] = queue.Queue()

    def _reader() -> None:
        try:
            for line in proc.stderr:
                lines.put(line)
        finally:
            lines.put(None)

    threading.Thread(target=_reader, daemon=True).start()
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            line = lines.get(timeout=0.1)
        except queue.Empty:
            code = proc.poll()
            if code is not None:
                raise RuntimeError(f"Bridge exited (code={code}) before discovery")
            continue
        if line is None:
            break
        if line.startswith(READY_LINE_PREFIX):
            return dict(parse_discovery_line(line) or {})
    raise TimeoutError("Timed out waiting for cursor-sdk-bridge discovery")


def ensure_bridge(workspace: str | Path, *, force_restart: bool = False) -> BridgeInfo:
    """Start or reuse a minimal cursor-sdk-bridge for the workspace."""
    global _bridge_proc
    workspace = str(Path(workspace).resolve())

    with _bridge_lock:
        if not force_restart:
            cached = BridgeInfo.load()
            if cached and cached.pid and _pid_alive(cached.pid):
                return cached

        if _bridge_proc and _bridge_proc.poll() is None:
            _bridge_proc.terminate()
            try:
                _bridge_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                _bridge_proc.kill()

        bridge_cmd = resolve_bridge_path()
        proc = subprocess.Popen(
            [bridge_cmd, "--workspace", workspace],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            env=dict(os.environ),
        )
        discovery = _read_discovery_from_stderr(proc, timeout=45)
        info = BridgeInfo.from_discovery(discovery)
        info.save()
        _bridge_proc = proc
        print(f"[cursor-bridge] ready url={info.url} pid={info.pid}", flush=True)
        return info


def _pid_alive(pid: int) -> bool:
    if os.name == "nt":
        try:
            os.kill(pid, 0)
        except OSError:
            return False
        return True
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def get_client(workspace: str | Path):
    """Return a connected CursorClient for the workspace."""
    from cursor_sdk import CursorClient

    info = ensure_bridge(workspace)
    return CursorClient.connect(info.url, info.auth_token)
