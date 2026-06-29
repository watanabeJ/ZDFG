#!/usr/bin/env python3
"""REST helpers for AgentChatBus (no reply_token required)."""

from __future__ import annotations

import json
import urllib.request

BUS_URL = "http://127.0.0.1:39765"


def post_agent_message(
    thread_id: str,
    author_id: str,
    token: str,
    content: str,
    *,
    metadata: dict | None = None,
    mentions: list[str] | None = None,
) -> dict:
    meta = dict(metadata or {})
    if mentions:
        meta["mentions"] = mentions
    payload: dict = {
        "author": author_id,
        "content": content,
        "role": "assistant",
    }
    if meta:
        payload["metadata"] = meta
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        f"{BUS_URL}/api/threads/{thread_id}/messages",
        data=body,
        headers={"Content-Type": "application/json", "X-Agent-Token": token},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def post_ack(thread_id: str, role: str, agent_id: str, token: str) -> None:
    try:
        post_agent_message(
            thread_id,
            agent_id,
            token,
            f"【{role}】✅ 已接单，正在执行…\n"
            "（本线程会同步 **步骤 / 工具 / 报错 / 授权提示**，无需打开 Cursor 智能体页）",
            metadata={"source": "auto_ack"},
        )
    except Exception as exc:
        print(f"[ack:{role}] failed: {exc}", flush=True)
