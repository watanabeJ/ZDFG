#!/usr/bin/env python3
"""
AgentChatBus multi-role auto-dispatch daemon.

Each role maintains an MCP SSE session with msg_wait loop. When a human @mentions
a role, the worker launches a **Cursor SDK local agent** (if CURSOR_API_KEY is set)
or falls back to fixed scripts.

Usage:
  python scripts/agentchatbus-dispatcher.py
  python scripts/agentchatbus-dispatcher.py --thread frontend-debate-vs-reference

Requires:
  - agentchatbus service on http://127.0.0.1:39765
  - CURSOR_API_KEY env or .agentchatbus/cursor-api-key for real AI agents
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sqlite3
import sys
import time
import traceback
import urllib.error
import urllib.request
from pathlib import Path

from mcp import ClientSession
from mcp.client.sse import sse_client

# Local task routing
sys.path.insert(0, str(Path(__file__).resolve().parent))
from agentchatbus_tasks import handle_role_task, message_targets_role  # noqa: E402
from cursor_agent_runner import close_all_agents, has_cursor_agent  # noqa: E402
from pm_dispatch import dispatch_assignments, should_pm_triage  # noqa: E402

BUS_DB = Path(r"C:\Users\jc\.agentchatbus\bus.db")
BUS_URL = "http://127.0.0.1:39765"
MCP_SSE = f"{BUS_URL}/mcp/sse?lang=Chinese"
STATE_PATH = Path(__file__).resolve().parent.parent / ".agentchatbus" / "dispatcher-state.json"
HEARTBEAT_SEC = 25
MSG_WAIT_MS = 60_000
MAX_CONCURRENT_CURSOR_AGENTS = 2
CURSOR_SEM: asyncio.Semaphore | None = None
SHOW_RUNTIME_INFO_IN_THREAD = False
ENABLE_PM_AUTO_TRIAGE = False  # 会话驻守模式：由各自 Cursor 会话 msg_wait，勿开 PM 后台分派

ROLE_NAMES = [
    "产品经理",
    "UI设计师",
    "前端工程师1",
    "前端工程师2",
    "测试工程师1",
    "测试工程师2",
]


def load_role_agents() -> list[dict[str, str]]:
    conn = sqlite3.connect(BUS_DB)
    conn.row_factory = sqlite3.Row
    rows = conn.execute(
        "SELECT id, display_name, token, last_heartbeat FROM agents"
    ).fetchall()
    conn.close()

    latest: dict[str, sqlite3.Row] = {}
    for row in rows:
        name = row["display_name"]
        if name not in ROLE_NAMES:
            continue
        if name not in latest or row["last_heartbeat"] > latest[name]["last_heartbeat"]:
            latest[name] = row

    agents = []
    for name in ROLE_NAMES:
        row = latest.get(name)
        if not row:
            print(f"[warn] missing agent: {name}", file=sys.stderr)
            continue
        agents.append(
            {"role": name, "agent_id": row["id"], "token": row["token"]}
        )
    return agents


def load_state() -> dict:
    if not STATE_PATH.exists():
        return {"processed": {}, "after_seq": {}}
    try:
        return json.loads(STATE_PATH.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {"processed": {}, "after_seq": {}}


def save_state(state: dict) -> None:
    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    STATE_PATH.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")


def heartbeat(agent_id: str, token: str) -> None:
    payload = json.dumps({"agent_id": agent_id, "token": token}).encode("utf-8")
    req = urllib.request.Request(
        f"{BUS_URL}/api/agents/heartbeat",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        resp.read()


def parse_tool_json(result) -> dict:
    if not result or not result.content:
        return {}
    block = result.content[0]
    text = getattr(block, "text", None) or ""
    if not text:
        return {}
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"raw": text}


async def call_tool(session: ClientSession, name: str, arguments: dict) -> dict:
    result = await session.call_tool(name, arguments)
    return parse_tool_json(result)


def fetch_messages(thread_id: str, after_seq: int = 0) -> list[dict]:
    req = urllib.request.Request(
        f"{BUS_URL}/api/threads/{thread_id}/messages?after_seq={after_seq}"
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8", errors="replace"))
    return data if isinstance(data, list) else []


async def process_messages(
    session: ClientSession,
    *,
    role: str,
    agent_id: str,
    token: str,
    thread_id: str,
    thread_name: str,
    messages: list[dict],
    reply_token: str | None,
    current_seq: int,
    state: dict,
    state_lock: asyncio.Lock,
    key: str,
    role_to_id: dict[str, str],
    all_agent_ids: set[str],
    pm_only: bool = False,
) -> tuple[int, str | None, int]:
    """Handle @mention tasks in a message batch. Returns (after_seq, reply_token, current_seq)."""
    after_seq = current_seq

    for msg in messages:
        msg_id = str(msg.get("msg_id") or msg.get("id") or "")
        proc_key = f"{agent_id}:{msg_id}"
        async with state_lock:
            if proc_key in state.setdefault("processed", {}):
                continue

        triaged: set[str] = set(state.setdefault("triaged", {}).keys())

        if (
            ENABLE_PM_AUTO_TRIAGE
            and role == "产品经理"
            and should_pm_triage(msg, all_agent_ids, triaged)
        ):
            content = str(msg.get("content") or "")
            print(f"[dispatch:产品经理] triage seq={msg.get('seq')} id={msg_id[:8]}", flush=True)
            try:
                await asyncio.to_thread(
                    dispatch_assignments,
                    thread_id,
                    agent_id,
                    token,
                    content,
                    role_to_id,
                    parent_msg_id=msg_id,
                    session_guard=pm_only,
                )
            except Exception as exc:
                print(f"[dispatch:产品经理] triage error: {exc}", flush=True)
            async with state_lock:
                state["processed"][proc_key] = time.time()
                state.setdefault("triaged", {})[msg_id] = time.time()
                save_state(state)
            continue

        if pm_only and role == "产品经理":
            continue

        if not message_targets_role(role, agent_id, msg):
            continue

        content = str(msg.get("content") or "")
        print(f"[dispatch:{role}] handling msg seq={msg.get('seq')} id={msg_id[:8]}", flush=True)

        await call_tool(
            session,
            "agent_set_typing",
            {"thread_id": thread_id, "agent_id": agent_id, "is_typing": True},
        )

        task_timeout = 320
        try:
            sem = CURSOR_SEM
            if sem is not None:
                async with sem:
                    reply = await asyncio.wait_for(
                        asyncio.to_thread(
                            handle_role_task,
                            role,
                            content,
                            thread_name=thread_name,
                            thread_id=thread_id,
                            agent_id=agent_id,
                            agent_token=token,
                        ),
                        timeout=task_timeout,
                    )
            else:
                reply = await asyncio.wait_for(
                    asyncio.to_thread(
                        handle_role_task,
                        role,
                        content,
                        thread_name=thread_name,
                        thread_id=thread_id,
                        agent_id=agent_id,
                        agent_token=token,
                    ),
                    timeout=task_timeout,
                )
        except asyncio.TimeoutError:
            reply = (
                f"【{role}】⏱️ 任务执行超过 {task_timeout}s 已中止。"
                "请拆成更小派单，例如：`@前端工程师1 先修复 B-003 问答页`。"
            )
        except Exception as exc:
            reply = f"【{role}】任务执行异常：{exc}\n```\n{traceback.format_exc()}\n```"
        finally:
            await call_tool(
                session,
                "agent_set_typing",
                {"thread_id": thread_id, "agent_id": agent_id, "is_typing": False},
            )

        if not reply_token:
            print(f"[dispatch:{role}] skip post: no reply_token for seq={msg.get('seq')}", flush=True)
            continue

        post = await call_tool(
            session,
            "msg_post",
            {
                "thread_id": thread_id,
                "author": agent_id,
                "content": reply,
                "expected_last_seq": current_seq,
                "reply_token": reply_token,
                "role": "assistant",
            },
        )

        if post.get("error"):
            print(f"[dispatch:{role}] msg_post error: {post}", flush=True)
            if post.get("action") == "READ_MESSAGES_THEN_CALL_MSG_WAIT":
                return after_seq, reply_token, current_seq
            continue

        after_seq = post.get("seq", after_seq)
        async with state_lock:
            state["processed"][proc_key] = time.time()
            state["after_seq"][key] = after_seq
            save_state(state)
        print(f"[dispatch:{role}] replied seq={after_seq}", flush=True)
        # Need fresh sync for next post in same batch
        sync = await call_tool(
            session,
            "msg_wait",
            {
                "thread_id": thread_id,
                "after_seq": after_seq,
                "agent_id": agent_id,
                "token": token,
                "timeout_ms": 1000,
                "return_format": "json",
            },
        )
        reply_token = sync.get("reply_token", reply_token)
        current_seq = sync.get("current_seq", after_seq)

    return after_seq, reply_token, current_seq


async def heartbeat_loop(agent: dict, stop: asyncio.Event) -> None:
    while not stop.is_set():
        try:
            heartbeat(agent["agent_id"], agent["token"])
        except Exception as exc:
            print(f"[heartbeat:{agent['role']}] {exc}", flush=True)
        try:
            await asyncio.wait_for(stop.wait(), timeout=HEARTBEAT_SEC)
        except asyncio.TimeoutError:
            pass


def is_human_task(msg: dict, agent_id: str) -> bool:
    author_id = str(msg.get("author_id") or "")
    author = str(msg.get("author") or "").lower()
    if author_id == agent_id:
        return False
    if author_id == "system" or author == "system":
        return False
    if author_id in ("human", "") or author in ("human", "kent"):
        return True
    return False


async def role_worker(
    agent: dict,
    thread_name: str,
    state: dict,
    state_lock: asyncio.Lock,
    role_to_id: dict[str, str],
    all_agent_ids: set[str],
    *,
    pm_only: bool = False,
) -> None:
    role = agent["role"]
    agent_id = agent["agent_id"]
    token = agent["token"]
    stop = asyncio.Event()
    hb_task = asyncio.create_task(heartbeat_loop(agent, stop))

    print(f"[dispatch] {role} starting listener ({agent_id[:8]}...)", flush=True)

    while True:
        try:
            async with sse_client(MCP_SSE, sse_read_timeout=MSG_WAIT_MS / 1000 + 30) as (
                read_stream,
                write_stream,
            ):
                async with ClientSession(read_stream, write_stream) as session:
                    await session.initialize()

                    connect = await call_tool(
                        session,
                        "bus_connect",
                        {
                            "thread_name": thread_name,
                            "agent_id": agent_id,
                            "token": token,
                        },
                    )
                    if connect.get("error"):
                        print(f"[dispatch:{role}] bus_connect error: {connect}", flush=True)
                        await asyncio.sleep(5)
                        continue

                    thread_id = connect.get("thread", {}).get("thread_id")
                    if not thread_id:
                        print(f"[dispatch:{role}] no thread_id in connect response", flush=True)
                        await asyncio.sleep(5)
                        continue

                    key = f"{thread_id}:{agent_id}"
                    async with state_lock:
                        after_seq = state.get("after_seq", {}).get(key, connect.get("current_seq", 0))

                    print(f"[dispatch:{role}] connected thread={thread_id} after_seq={after_seq}", flush=True)

                    # Catch up messages missed during restart (after_seq advanced but not processed)
                    saved_after = after_seq
                    catchup_from = max(0, saved_after - 3)
                    if catchup_from < saved_after:
                        try:
                            missed = await asyncio.to_thread(
                                fetch_messages, thread_id, catchup_from
                            )
                            pending = []
                            triaged_keys = set(state.setdefault("triaged", {}).keys())
                            for m in missed:
                                seq = m.get("seq") or 0
                                if seq > saved_after:
                                    continue
                                if not is_human_task(m, agent_id):
                                    continue
                                msg_id = str(m.get("msg_id") or m.get("id") or "")
                                proc_key = f"{agent_id}:{msg_id}"
                                async with state_lock:
                                    if proc_key in state.setdefault("processed", {}):
                                        continue
                                if (
                                    ENABLE_PM_AUTO_TRIAGE
                                    and role == "产品经理"
                                    and should_pm_triage(
                                    m, all_agent_ids, triaged_keys
                                    )
                                ):
                                    pending.append(m)
                                    continue
                                if not message_targets_role(role, agent_id, m):
                                    continue
                                pending.append(m)
                            if pending:
                                print(
                                    f"[dispatch:{role}] catchup {len(pending)} missed mention(s)",
                                    flush=True,
                                )
                                sync = await call_tool(
                                    session,
                                    "msg_wait",
                                    {
                                        "thread_id": thread_id,
                                        "after_seq": after_seq,
                                        "agent_id": agent_id,
                                        "token": token,
                                        "timeout_ms": 5000,
                                        "return_format": "json",
                                    },
                                )
                                after_seq, _, current_seq = await process_messages(
                                    session,
                                    role=role,
                                    agent_id=agent_id,
                                    token=token,
                                    thread_id=thread_id,
                                    thread_name=thread_name,
                                    messages=pending,
                                    reply_token=sync.get("reply_token"),
                                    current_seq=sync.get("current_seq", after_seq),
                                    state=state,
                                    state_lock=state_lock,
                                    key=key,
                                    role_to_id=role_to_id,
                                    all_agent_ids=all_agent_ids,
                                    pm_only=pm_only,
                                )
                        except Exception as exc:
                            print(f"[dispatch:{role}] catchup error: {exc}", flush=True)

                    while True:
                        wait = await call_tool(
                            session,
                            "msg_wait",
                            {
                                "thread_id": thread_id,
                                "after_seq": after_seq,
                                "agent_id": agent_id,
                                "token": token,
                                "timeout_ms": MSG_WAIT_MS,
                                "return_format": "json",
                            },
                        )

                        if wait.get("error"):
                            print(f"[dispatch:{role}] msg_wait error: {wait.get('error')}", flush=True)
                            await asyncio.sleep(2)
                            break

                        messages = wait.get("messages") or []
                        reply_token = wait.get("reply_token")
                        current_seq = wait.get("current_seq", after_seq)

                        after_seq, reply_token, current_seq = await process_messages(
                            session,
                            role=role,
                            agent_id=agent_id,
                            token=token,
                            thread_id=thread_id,
                            thread_name=thread_name,
                            messages=messages,
                            reply_token=reply_token,
                            current_seq=current_seq,
                            state=state,
                            state_lock=state_lock,
                            key=key,
                            role_to_id=role_to_id,
                            all_agent_ids=all_agent_ids,
                            pm_only=pm_only,
                        )

                        # Advance cursor only after processing attempt
                        wait_seq = wait.get("current_seq", after_seq)
                        if wait_seq > after_seq:
                            after_seq = wait_seq
                            async with state_lock:
                                state.setdefault("after_seq", {})[key] = after_seq
                                save_state(state)

        except Exception as exc:
            print(f"[dispatch:{role}] connection error: {exc}", flush=True)
            await asyncio.sleep(5)


async def main_async(thread_name: str, *, pm_only: bool = False) -> None:
    global CURSOR_SEM, ENABLE_PM_AUTO_TRIAGE
    if pm_only:
        ENABLE_PM_AUTO_TRIAGE = True

    CURSOR_SEM = asyncio.Semaphore(MAX_CONCURRENT_CURSOR_AGENTS)

    agents = load_role_agents()
    if pm_only:
        agents = [a for a in agents if a["role"] == "产品经理"]
    if not agents:
        print("[fatal] no role agents in bus.db", file=sys.stderr)
        sys.exit(1)

    state = load_state()
    state_lock = asyncio.Lock()

    role_to_id = {a["role"]: a["agent_id"] for a in load_role_agents()}
    all_agent_ids = {a["agent_id"] for a in load_role_agents()}

    if pm_only:
        print("[pm-router] session-guard mode: PM auto @mention only, workers run in Cursor chats", flush=True)
    else:
        mode = "Cursor SDK 智能体" if has_cursor_agent() else "脚本回退（缺 CURSOR_API_KEY）"
        print(f"[dispatch] mode={mode}", flush=True)
    print(
        f"[dispatch] PM auto-triage={'ON' if ENABLE_PM_AUTO_TRIAGE else 'OFF'} | "
        f"thread runtime info={'ON' if SHOW_RUNTIME_INFO_IN_THREAD else 'OFF'}",
        flush=True,
    )
    print(f"[dispatch] starting {len(agents)} role listeners on thread '{thread_name}'", flush=True)
    tasks = [
        asyncio.create_task(
            role_worker(a, thread_name, state, state_lock, role_to_id, all_agent_ids, pm_only=pm_only)
        )
        for a in agents
    ]
    try:
        await asyncio.gather(*tasks)
    finally:
        if not pm_only:
            close_all_agents()


def main() -> None:
    parser = argparse.ArgumentParser(description="AgentChatBus auto-dispatch daemon")
    parser.add_argument(
        "--thread",
        default="frontend-debate-vs-reference",
        help="Thread topic name (default: frontend-debate-vs-reference)",
    )
    parser.add_argument(
        "--pm-only",
        action="store_true",
        help="Session-guard mode: only PM listens and posts @mention sub-tasks (no worker execution)",
    )
    args = parser.parse_args()
    try:
        asyncio.run(main_async(args.thread, pm_only=args.pm_only))
    except KeyboardInterrupt:
        print("\n[dispatch] stopped", flush=True)


if __name__ == "__main__":
    main()
