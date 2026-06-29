#!/usr/bin/env python3
"""Product-manager triage: detect human requests and @mention sub-tasks to roles."""

from __future__ import annotations

import json
import re
import urllib.error
import urllib.request
from pathlib import Path

WORKSPACE = Path(__file__).resolve().parent.parent
BUS_URL = "http://127.0.0.1:39765"

ROLE_NAMES = [
    "产品经理",
    "UI设计师",
    "前端工程师1",
    "前端工程师2",
    "测试工程师1",
    "测试工程师2",
]

# Open bugs — sync with latest audit (ui-ref/local-vs-ref-issues.json)
BACKLOG: list[tuple[str, str, str]] = [
    ("P0", "前端工程师1", "修复 myNotice：操作列补 4 条标题链接（非仅「详情」）"),
    ("P0", "前端工程师1", "修复 questions-answers：弹窗补「取消」「确定」按钮"),
    ("P0", "前端工程师1", "确认 B-003 questions-answers 路由与骨架完整"),
    ("P0", "前端工程师2", "梳理 B-001 API 联调缺口（静态站无法完成部分列清单）"),
    ("P1", "前端工程师1", "修复 B-106：面包屑末项补尾部 `>`"),
    ("P1", "前端工程师2", "修复 B-110：制度查询种子与参考站对齐"),
    ("P1", "前端工程师1", "修复 B-107：制度修订/作废弹窗字段对齐 ui-ref"),
    ("P1", "UI设计师", "检查 B-115：发布通知弹窗 8 字段与参考站差异"),
    ("P1", "UI设计师", "确认 B-112/B-113：申报页审核状态下拉是否探针误报"),
    ("P1", "前端工程师1", "修复 B-114：流程维护业务板块去掉多余「党建业务」"),
    ("P2", "测试工程师1", "跑 node audit-local-vs-ref.js，输出真 Bug Top10（过滤分页/提示条噪声）"),
    ("P2", "测试工程师2", "跑 node audit-all-form-fields.js 全页表单回归"),
]

MENTION_RE = re.compile(
    r"@(" + "|".join(re.escape(r) for r in ROLE_NAMES) + r")\s*([^\n@]+)"
)
BUG_ID_RE = re.compile(r"B-\d{3}", re.I)


def is_human_message(msg: dict, agent_ids: set[str]) -> bool:
    author_id = str(msg.get("author_id") or "")
    author = str(msg.get("author") or "").lower()
    if author_id in agent_ids:
        return False
    if author_id == "system" or author == "system":
        return False
    if author_id in ("human", "") or author in ("human", "kent", ""):
        return True
    return author_id not in agent_ids and author not in ("assistant",)


def _meta(msg: dict) -> dict:
    raw = msg.get("metadata")
    if isinstance(raw, dict):
        return raw
    if isinstance(raw, str) and raw.strip():
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            return {}
    return {}


def mentioned_roles(content: str) -> list[str]:
    found: list[str] = []
    for m in MENTION_RE.finditer(content):
        role = m.group(1)
        if role not in found:
            found.append(role)
    for role in ROLE_NAMES:
        if f"@{role}" in content and role not in found:
            found.append(role)
    return found


def is_broad_task(content: str) -> bool:
    lower = content.lower()
    if BUG_ID_RE.search(content) and len(BUG_ID_RE.findall(content)) == 1:
        return False
    broad_kw = (
        "p0到p2", "p0-p2", "p0~p2", "全部修复", "所有bug", "所有 bug",
        "分工", "分配", "派单", "协调", "自动", "问题修复",
    )
    if any(k in lower.replace(" ", "") for k in broad_kw):
        return True
    if re.search(r"P0.*P[12]", content, re.I):
        return True
    if "修复" in content and len(content) > 80 and BUG_ID_RE.search(content) is None:
        return True
    return False


def is_direct_role_assignment(content: str) -> bool:
    """Human @exactly-one worker role → that role should handle it, not PM router."""
    roles = mentioned_roles(content)
    if len(roles) != 1 or roles[0] == "产品经理":
        return False
    # Explicit @测试工程师1 / @前端工程师1 等 — 直接派给该角色
    if f"@{roles[0]}" in content:
        return True
    return False


def should_pm_triage(msg: dict, agent_ids: set[str], triaged: set[str]) -> bool:
    msg_id = str(msg.get("msg_id") or msg.get("id") or "")
    if msg_id in triaged:
        return False
    meta = _meta(msg)
    if meta.get("source") == "pm_dispatch":
        return False
    if not is_human_message(msg, agent_ids):
        return False

    content = str(msg.get("content") or "")
    roles = mentioned_roles(content)

    # 已 @ 具体角色 → 不抢单，让该角色会话接单
    if is_direct_role_assignment(content):
        return False

    if "@产品经理" in content or "产品经理" in roles:
        if any(k in content for k in ("汇总", "进度", "状态", "报告", "清单")) and not is_broad_task(content):
            return False
        if any(k in content for k in ("分工", "分配", "派单", "协调", "拆解")):
            return True
        if is_broad_task(content):
            return True
        return False
    if any(k in content for k in ("分工", "分配", "派单", "协调", "任务分配")):
        return True
    if is_broad_task(content):
        return True
    if not roles:
        return True
    return False


def _priority_filter(content: str) -> set[str]:
    lower = content.replace(" ", "").lower()
    want: set[str] = set()
    if re.search(r"p0", lower, re.I):
        want.add("P0")
    if re.search(r"p1", lower, re.I):
        want.add("P1")
    if re.search(r"p2", lower, re.I):
        want.add("P2")
    if not want or "到" in content or "-" in content or "~" in content:
        if re.search(r"p0.*p2", lower, re.I):
            return {"P0", "P1", "P2"}
    if not want:
        return {"P0", "P1", "P2"}
    return want


def plan_assignments(human_content: str, role_to_id: dict[str, str]) -> list[dict]:
    """Rule-based task breakdown (fast, no Cursor wait)."""
    priorities = _priority_filter(human_content)
    items = [x for x in BACKLOG if x[0] in priorities]

    # Cap per wave so workers are not overwhelmed
    max_per_role = 2
    per_role: dict[str, int] = {}
    out: list[dict] = []
    for prio, role, task in items:
        if per_role.get(role, 0) >= max_per_role:
            continue
        agent_id = role_to_id.get(role)
        if not agent_id:
            continue
        out.append(
            {
                "role": role,
                "agent_id": agent_id,
                "priority": prio,
                "task": task,
                "content": f"@{role} {task}",
            }
        )
        per_role[role] = per_role.get(role, 0) + 1

    # If human @ a single role with specific bugs in text, add those
    for role in mentioned_roles(human_content):
        if role == "产品经理":
            continue
        agent_id = role_to_id.get(role)
        if not agent_id:
            continue
        for bug in BUG_ID_RE.findall(human_content):
            task = f"修复 {bug.upper()}（见 docs/frontend-bug-report-vs-reference.md）"
            key = (role, bug.upper())
            if any(a["role"] == role and bug.upper() in a["task"] for a in out):
                continue
            out.append(
                {
                    "role": role,
                    "agent_id": agent_id,
                    "priority": "P1",
                    "task": task,
                    "content": f"@{role} {task}",
                }
            )

    return out[:8]


def parse_assignments_from_text(text: str, role_to_id: dict[str, str]) -> list[dict]:
    out: list[dict] = []
    for m in MENTION_RE.finditer(text):
        role = m.group(1)
        task = m.group(2).strip()
        if role == "产品经理" or not task:
            continue
        agent_id = role_to_id.get(role)
        if not agent_id:
            continue
        out.append(
            {
                "role": role,
                "agent_id": agent_id,
                "priority": "P1",
                "task": task,
                "content": f"@{role} {task}",
            }
        )
    return out


def post_rest_message(
    thread_id: str,
    author_id: str,
    token: str,
    content: str,
    *,
    mentions: list[str] | None = None,
    metadata: dict | None = None,
) -> dict:
    meta = dict(metadata or {})
    if mentions:
        meta["mentions"] = mentions
    payload = {
        "author": author_id,
        "content": content,
        "role": "assistant",
        "metadata": meta if meta else None,
    }
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        f"{BUS_URL}/api/threads/{thread_id}/messages",
        data=body,
        headers={
            "Content-Type": "application/json",
            "X-Agent-Token": token,
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def dispatch_assignments(
    thread_id: str,
    pm_id: str,
    pm_token: str,
    human_content: str,
    role_to_id: dict[str, str],
    *,
    parent_msg_id: str = "",
    session_guard: bool = True,
) -> tuple[str, list[dict]]:
    """Post PM ack + per-role @mention tasks. Returns (summary, assignments)."""
    assignments = plan_assignments(human_content, role_to_id)
    if not assignments:
        assignments = [
            {
                "role": "测试工程师2",
                "agent_id": role_to_id["测试工程师2"],
                "priority": "P2",
                "task": "跑 node audit-all-form-fields.js 并汇报",
                "content": "@测试工程师2 跑 node audit-all-form-fields.js 并汇报",
            }
        ]

    post_rest_message(
        thread_id,
        pm_id,
        pm_token,
        f"【产品经理】📋 已接收任务，自动拆解为 **{len(assignments)}** 条子任务并派单（无需再手动 @）。",
        metadata={"source": "pm_dispatch", "parent_msg_id": parent_msg_id},
    )

    for i, item in enumerate(assignments, 1):
        post_rest_message(
            thread_id,
            pm_id,
            pm_token,
            f"【产品经理·派单 {i}/{len(assignments)}】{item['content']}",
            mentions=[item["agent_id"]],
            metadata={
                "source": "pm_dispatch",
                "parent_msg_id": parent_msg_id,
                "priority": item.get("priority", "P1"),
                "mention_labels": {item["agent_id"]: item["role"]},
            },
        )

    lines = ["【产品经理】✅ 任务分配完成", "", "| 优先级 | 角色 | 任务 |", "|--------|------|------|"]
    for item in assignments:
        lines.append(f"| {item.get('priority', '')} | {item['role']} | {item['task'][:60]} |")
    lines.append("")
    if session_guard:
        lines.append(
            "各角色 **Cursor 驻守会话** 将自动接单；请到对应「辩论xxx」窗口查看执行过程。"
        )
    else:
        lines.append("各角色调度器将自动接单执行，请等待 1–3 分钟查看回复。")
    summary = "\n".join(lines)
    post_rest_message(
        thread_id,
        pm_id,
        pm_token,
        summary,
        metadata={"source": "pm_dispatch", "parent_msg_id": parent_msg_id},
    )
    return summary, assignments
