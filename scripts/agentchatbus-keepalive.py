#!/usr/bin/env python3
"""Keep AgentChatBus role agents online via periodic REST heartbeats."""

from __future__ import annotations

import json
import sqlite3
import sys
import time
import urllib.error
import urllib.request

BUS_DB = r"C:\Users\jc\.agentchatbus\bus.db"
BUS_URL = "http://127.0.0.1:39765"
INTERVAL_SEC = 25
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
            print(f"[warn] missing agent for role: {name}", file=sys.stderr)
            continue
        agents.append(
            {
                "role": name,
                "agent_id": row["id"],
                "token": row["token"],
            }
        )
    return agents


def heartbeat(agent_id: str, token: str) -> bool:
    payload = json.dumps({"agent_id": agent_id, "token": token}).encode("utf-8")
    req = urllib.request.Request(
        f"{BUS_URL}/api/agents/heartbeat",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status == 200
    except urllib.error.URLError as exc:
        print(f"[error] heartbeat failed for {agent_id}: {exc}", file=sys.stderr)
        return False


def main() -> None:
    agents = load_role_agents()
    if not agents:
        print("[fatal] no role agents found in bus.db", file=sys.stderr)
        sys.exit(1)

    print(f"[keepalive] watching {len(agents)} agents every {INTERVAL_SEC}s", flush=True)
    for agent in agents:
        print(f"  - {agent['role']}: {agent['agent_id']}", flush=True)

    while True:
        ok_count = 0
        for agent in agents:
            if heartbeat(agent["agent_id"], agent["token"]):
                ok_count += 1
        print(f"[keepalive] {ok_count}/{len(agents)} heartbeats ok", flush=True)
        time.sleep(INTERVAL_SEC)


if __name__ == "__main__":
    main()
