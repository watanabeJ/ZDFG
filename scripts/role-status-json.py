#!/usr/bin/env python3
"""Quick role status without Cursor agent pings."""
import json, pathlib, sqlite3, time
from datetime import datetime

BUS_DB = r"C:\Users\jc\.agentchatbus\bus.db"
THREAD_ID = "c8cbb3a4-4a9d-414b-b963-96796c951e1b"
ROLES = ["产品经理","UI设计师","前端工程师1","前端工程师2","测试工程师1","测试工程师2"]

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

c = sqlite3.connect(BUS_DB)
c.row_factory = sqlite3.Row
agents = {}
for name in ROLES:
    r = c.execute(
        "SELECT id, token, last_heartbeat FROM agents WHERE display_name=? ORDER BY last_heartbeat DESC LIMIT 1",
        (name,),
    ).fetchone()
    if r:
        age = hb_age(r["last_heartbeat"])
        agents[name] = {
            "id": r["id"], "token": r["token"][:8] + "...",
            "hb_age": age, "online": age >= 0 and age < 60,
        }

last_msgs = {}
for name in ROLES:
    r = c.execute("""
      SELECT m.seq, substr(m.content,1,120) as preview
      FROM messages m JOIN agents a ON m.author_id=a.id
      WHERE m.thread_id=? AND a.display_name=?
      ORDER BY m.seq DESC LIMIT 1
    """, (THREAD_ID, name)).fetchone()
    if r:
        last_msgs[name] = {"seq": r["seq"], "preview": r["preview"].replace("\n", " ")}

cursor_agents = {}
try:
    p = pathlib.Path(__file__).resolve().parent.parent / ".agentchatbus" / "cursor-agents.json"
    cursor_agents = json.loads(p.read_text(encoding="utf-8"))
except Exception:
    pass

out = pathlib.Path(__file__).resolve().parent.parent / ".agentchatbus" / "role-status.json"
out.write_text(json.dumps({"agents": agents, "last_reply": last_msgs, "cursor_agent_ids": cursor_agents}, ensure_ascii=False, indent=2), encoding="utf-8")
print("written", out)
