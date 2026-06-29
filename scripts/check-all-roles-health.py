#!/usr/bin/env python3
"""Smoke-test all 6 debate roles: heartbeat, msg_wait listener, Cursor agent ping."""

from __future__ import annotations

import asyncio
import json
import sqlite3
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cursor_agent_runner import close_all_agents, run_cursor_task  # noqa: E402

BUS_DB = Path(r"C:\Users\jc\.agentchatbus\bus.db")
BUS_URL = "http://127.0.0.1:39765"
MCP_SSE = f"{BUS_URL}/mcp/sse?lang=Chinese"
THREAD_ID = "c8cbb3a4-4a9d-414b-b963-96796c951e1b"

ROLE_NAMES = [
    "产品经理",
    "UI设计师",
    "前端工程师1",
    "前端工程师2",
    "测试工程师1",
    "测试工程师2",
]

PING_TASK = (
    "【健康检查】仅回复一行「{role} Cursor 智能体正常」。"
    "不要读文件、不要改代码、不要跑脚本。"
)


def load_roles() -> list[dict[str, str]]:
    conn = sqlite3.connect(BUS_DB)
    conn.row_factory = sqlite3.Row
    rows = conn.execute("SELECT id, display_name, token, last_heartbeat FROM agents").fetchall()
    conn.close()
    latest: dict[str, sqlite3.Row] = {}
    for row in rows:
        name = row["display_name"]
        if name not in ROLE_NAMES:
            continue
        if name not in latest or row["last_heartbeat"] > latest[name]["last_heartbeat"]:
            latest[name] = row
    return [
        {"name": name, "id": latest[name]["id"], "token": latest[name]["token"]}
        for name in ROLE_NAMES
        if name in latest
    ]


def check_server() -> tuple[bool, str]:
    try:
        with urllib.request.urlopen(f"{BUS_URL}/api/health", timeout=3) as r:
            return r.status == 200, "HTTP 39765 OK"
    except Exception as exc:
        return False, str(exc)


async def check_msg_wait(agent_id: str, token: str) -> tuple[bool, str]:
    from mcp import ClientSession
    from mcp.client.sse import sse_client

    try:
        async with sse_client(MCP_SSE, headers={"X-Agent-Token": token}) as (read, write):
            async with ClientSession(read, write) as session:
                await session.initialize()
                result = await session.call_tool(
                    "msg_wait",
                    {
                        "thread_id": THREAD_ID,
                        "agent_id": agent_id,
                        "token": token,
                        "after_seq": 99999,
                        "timeout_ms": 1500,
                        "return_format": "json",
                    },
                )
                text = result.content[0].text if result.content else "{}"
                data = json.loads(text)
                return True, f"msg_wait OK (seq={data.get('current_seq', '?')})"
    except Exception as exc:
        return False, str(exc)[:120]


def ping_cursor(role: str) -> tuple[bool, str]:
    try:
        body = run_cursor_task(role, PING_TASK.format(role=role), thread_id=THREAD_ID)
        ok = "❌" not in body and "失败" not in body
        summary = body.split("\n", 2)[-1][:80] if ok else body[:200]
        return ok, summary
    except Exception as exc:
        return False, str(exc)[:200]


def post_report(content: str) -> None:
    payload = json.dumps(
        {"author": "system", "content": content, "role": "system"},
        ensure_ascii=False,
    ).encode("utf-8")
    req = urllib.request.Request(
        f"{BUS_URL}/api/threads/{THREAD_ID}/messages",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        print(f"posted report status={r.status}")


async def main() -> int:
    now = time.time()
    roles = load_roles()
    srv_ok, srv_msg = check_server()
    print(f"server: {srv_msg}")

    lines = ["【系统】六角色健康检查报告", ""]
    lines.append(f"- 服务 39765: {'✅' if srv_ok else '❌'} {srv_msg}")
    lines.append(f"- 检查时间: {time.strftime('%H:%M:%S')}")
    lines.append("")

    all_ok = srv_ok

    for role in roles:
        name = role["name"]
        hb_age = int(now - (sqlite3.connect(BUS_DB).execute(
            "SELECT last_heartbeat FROM agents WHERE id=?", (role["id"],)
        ).fetchone()[0] or 0))
        hb_ok = hb_age < 60

        wait_ok, wait_msg = await check_msg_wait(role["id"], role["token"])
        print(f"[{name}] heartbeat={hb_ok} msg_wait={wait_ok} ... cursor ping", flush=True)
        cursor_ok, cursor_msg = ping_cursor(name)
        close_all_agents()

        row_ok = hb_ok and wait_ok and cursor_ok
        all_ok = all_ok and row_ok
        icon = "✅" if row_ok else "⚠️"
        lines.append(f"### {icon} {name}")
        lines.append(f"- 心跳: {'✅' if hb_ok else '❌'} ({hb_age}s)")
        lines.append(f"- 监听 msg_wait: {'✅' if wait_ok else '❌'} {wait_msg}")
        lines.append(f"- Cursor 智能体: {'✅' if cursor_ok else '❌'} {cursor_msg}")
        lines.append("")

    lines.append("---")
    lines.append(
        "全部正常 ✅ 可直接 `@角色名 + 具体任务` 派单（每次 1 个 Bug，等 1–3 分钟）。"
        if all_ok
        else "有异常角色 ⚠️ 请查看上方明细；派单前建议刷新页面并重试单项任务。"
    )

    report = "\n".join(lines)
    print(report)
    try:
        post_report(report)
    except urllib.error.HTTPError as exc:
        print(f"post failed: {exc}", file=sys.stderr)
    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
