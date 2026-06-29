#!/usr/bin/env python3
"""Full AgentChatBus group-chat diagnostic report."""

from __future__ import annotations

import json
import sqlite3
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

BUS_URL = "http://127.0.0.1:39765"
BUS_DB = Path(r"C:\Users\jc\.agentchatbus\bus.db")
THREAD_ID = "c8cbb3a4-4a9d-414b-b963-96796c951e1b"
THREAD_NAME = "frontend-debate-vs-reference"
ROLES = ["产品经理", "UI设计师", "前端工程师1", "前端工程师2", "测试工程师1", "测试工程师2"]


def get_json(path: str) -> tuple[int, object]:
    try:
        with urllib.request.urlopen(BUS_URL + path, timeout=12) as r:
            body = r.read().decode("utf-8", errors="replace")
            if not body.strip() or body.lstrip().startswith("<"):
                return r.status, {"html": True, "len": len(body)}
            return r.status, json.loads(body)
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")[:300]
        return e.code, {"error": body}
    except urllib.error.URLError as e:
        return 0, {"error": str(e)}


def hb_age(hb) -> int:
    if not hb:
        return -1
    if isinstance(hb, (int, float)):
        return int(time.time() - hb)
    try:
        dt = datetime.fromisoformat(str(hb).replace("Z", "+00:00"))
        return int(time.time() - dt.timestamp())
    except Exception:
        return -1


def main() -> int:
    lines: list[str] = []
    issues: list[str] = []

    # 1. HTTP
    code, root = get_json("/")
    http_ok = code == 200
    lines.append(f"## 1. HTTP 服务 (39765): {'✅' if http_ok else '❌'} (status={code})")
    if not http_ok:
        issues.append("HTTP 服务未运行 → 运行任务 AgentChatBus: 全部启动")

    # 2. Thread settings
    code, settings = get_json(f"/api/threads/{THREAD_ID}/settings")
    if code == 200 and isinstance(settings, dict):
        auto_admin = settings.get("auto_administrator_enabled")
        lines.append(f"## 2. 线程设置: auto_admin={auto_admin}, timeout={settings.get('timeout_seconds')}s")
    else:
        lines.append(f"## 2. 线程设置: ❌ {settings}")

    # 3. Agents from API
    code, agents = get_json("/api/agents")
    role_api: dict[str, dict] = {}
    if code == 200 and isinstance(agents, list):
        for a in agents:
            name = a.get("display_name") or ""
            if name in ROLES:
                role_api[name] = a
        lines.append("## 3. 六角色 API 状态")
        for name in ROLES:
            a = role_api.get(name)
            if not a:
                lines.append(f"- {name}: ❌ 未注册")
                issues.append(f"角色 {name} 未在 bus 注册")
                continue
            online = a.get("is_online")
            sse = a.get("is_sse_connected")
            act = a.get("last_activity")
            age = hb_age(a.get("last_heartbeat") or a.get("last_activity_time"))
            state = "Listening" if sse and act == "msg_wait" else (
                "Working" if sse else ("Online(hb)" if online else "Offline")
            )
            icon = "⏳" if state == "Listening" else ("🔌" if sse else ("🟢" if online else "⚫"))
            lines.append(f"- {name}: {icon} {state} | sse={sse} activity={act} hb_age={age}s")
            if not sse and not online:
                issues.append(f"{name}: 离线且无 SSE 监听")
            elif not sse and online:
                issues.append(f"{name}: 仅有心跳，未 msg_wait（Cursor 会话未驻守）")
    else:
        lines.append(f"## 3. Agents API: ❌ {agents}")
        issues.append("无法读取 /api/agents")

    # 4. Recent messages
    code, msgs = get_json(f"/api/threads/{THREAD_ID}/messages?after_seq=0")
    if code == 200 and isinstance(msgs, list):
        lines.append(f"## 4. 线程消息: 共 {len(msgs)} 条, 最新 seq={msgs[-1].get('seq') if msgs else 0}")
        human_recent = []
        role_recent = {r: None for r in ROLES}
        for m in msgs[-30:]:
            author_id = m.get("author_id") or ""
            content = (m.get("content") or "")[:80].replace("\n", " ")
            seq = m.get("seq")
            # map author
            for name, a in role_api.items():
                if a.get("id") == author_id:
                    role_recent[name] = seq
            meta = m.get("metadata")
            if isinstance(meta, str):
                try:
                    meta = json.loads(meta)
                except Exception:
                    meta = {}
            if meta and meta.get("source") == "pm_dispatch":
                continue
            if author_id not in {a.get("id") for a in role_api.values()} and m.get("author") not in ("system",):
                if "human" in str(m.get("author", "")).lower() or author_id in ("human", "kent", ""):
                    human_recent.append((seq, content))

        if human_recent:
            lines.append(f"- 最近人类消息: seq {human_recent[-1][0]} — {human_recent[-1][1]}")
        unreplied = []
        if human_recent:
            last_human_seq = human_recent[-1][0]
            any_reply_after = any(
                (s or 0) > last_human_seq for s in role_recent.values()
            )
            if not any_reply_after:
                issues.append(f"最近人类消息 seq={last_human_seq} 之后无角色回复")
                unreplied.append(last_human_seq)
        for name in ROLES:
            s = role_recent[name]
            lines.append(f"- {name} 最后回复 seq: {s or '无'}")
    else:
        lines.append(f"## 4. 消息: ❌ {msgs}")

    # 5. DB wait states
    if BUS_DB.exists():
        c = sqlite3.connect(BUS_DB)
        c.row_factory = sqlite3.Row
        try:
            waits = c.execute(
                "SELECT agent_id, entered_at FROM thread_wait_states WHERE thread_id=?",
                (THREAD_ID,),
            ).fetchall()
            id_to_name = {a.get("id"): n for n, a in role_api.items()}
            lines.append(f"## 5. msg_wait 等待中: {len(waits)} 个")
            for w in waits:
                name = id_to_name.get(w["agent_id"], w["agent_id"][:8])
                lines.append(f"  - {name} since {w['entered_at']}")
            if len(waits) == 0:
                issues.append("无任何角色在 msg_wait → @ 消息不会被自动接收")
        except sqlite3.OperationalError:
            lines.append("## 5. thread_wait_states 表不可用")
        c.close()

    # 6. Process hints
    lines.append("## 6. 应有后台进程")
    lines.append("- agentchatbus --port 39765 (HTTP)")
    lines.append("- agentchatbus-keepalive.py (心跳)")
    lines.append("- agentchatbus-dispatcher.py --pm-only (PM 智能分派)")
    lines.append("- 5× Cursor 角色会话 msg_wait (执行)")

    # Summary
    lines.append("")
    lines.append("## 诊断结论")
    if not issues:
        lines.append("未发现明显阻断项；若仍无回复，检查 Cursor MCP agentchatbus 是否批准。")
    else:
        for i, x in enumerate(issues, 1):
            lines.append(f"{i}. {x}")

    report = "\n".join(lines)
    out = Path(__file__).resolve().parent.parent / ".agentchatbus" / "group-chat-diagnostic.md"
    out.write_text(report, encoding="utf-8")
    # Avoid Windows console emoji encoding errors
    sys.stdout.buffer.write(report.encode("utf-8", errors="replace") + b"\n")
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
