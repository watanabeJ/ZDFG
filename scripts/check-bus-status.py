#!/usr/bin/env python3
import sqlite3
import time

BUS_DB = r"C:\Users\jc\.agentchatbus\bus.db"
THREAD_ID = "c8cbb3a4-4a9d-414b-b963-96796c951e1b"
ROLE_NAMES = [
    "产品经理", "UI设计师", "前端工程师1", "前端工程师2", "测试工程师1", "测试工程师2",
]

c = sqlite3.connect(BUS_DB)
c.row_factory = sqlite3.Row
from datetime import datetime, timezone

def hb_age(hb):
    if not hb:
        return -1
    if isinstance(hb, (int, float)):
        return int(time.time() - hb)
    try:
        dt = datetime.fromisoformat(str(hb).replace("Z", "+00:00"))
        return int(time.time() - dt.timestamp())
    except Exception:
        return -1

print("=== ROLE AGENTS ===")
for name in ROLE_NAMES:
    rows = c.execute(
        "SELECT id, display_name, last_heartbeat FROM agents WHERE display_name=? ORDER BY last_heartbeat DESC",
        (name,),
    ).fetchall()
    for r in rows:
        age = hb_age(r["last_heartbeat"])
        online = age >= 0 and age < 60
        print(f"  {name:12} id={r['id']} hb_age={age}s online~{online}")

print("\n=== THREAD PARTICIPANTS (from author_id) ===")
participants = c.execute(
    """
    SELECT DISTINCT m.author_id, a.display_name, a.last_heartbeat
    FROM messages m
    LEFT JOIN agents a ON a.id = m.author_id
    WHERE m.thread_id = ? AND m.author_id IS NOT NULL AND m.author_id != '' AND m.author_id != 'system'
    """,
    (THREAD_ID,),
).fetchall()
for p in participants:
    age = hb_age(p["last_heartbeat"])
    online = age >= 0 and age < 60
    print(f"  {p['display_name'] or '?':30} id={p['author_id']} hb_age={age}s online~{online}")
