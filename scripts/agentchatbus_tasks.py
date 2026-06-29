#!/usr/bin/env python3
"""Per-role task handlers for AgentChatBus auto-dispatch."""

from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

from cursor_agent_runner import has_cursor_agent, run_cursor_task
from pm_dispatch import BUG_ID_RE, is_broad_task

WORKSPACE = Path(__file__).resolve().parent.parent


def _run(cmd: list[str], cwd: Path | None = None) -> tuple[int, str]:
    try:
        proc = subprocess.run(
            cmd,
            cwd=str(cwd or WORKSPACE),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=600,
        )
        out = (proc.stdout or "") + (proc.stderr or "")
        return proc.returncode, out.strip()
    except subprocess.TimeoutExpired:
        return 1, "command timed out after 600s"
    except OSError as exc:
        return 1, str(exc)


def _tail(text: str, limit: int = 3500) -> str:
    text = text.strip()
    if len(text) <= limit:
        return text
    return "...(truncated)...\n" + text[-limit:]


def _script_fallback(role: str, content: str) -> str:
    """Legacy script-only handlers when Cursor SDK is unavailable."""
    lower = content.lower()

    if role == "测试工程师1":
        code, out = _run(["node", "audit-local-vs-ref.js"])
        summary = "DOM 对比完成。" if code == 0 else "DOM 对比脚本执行失败。"
        return f"【{role}】{summary}\n\n```\n{_tail(out)}\n```"

    if role == "测试工程师2":
        code, out = _run(["node", "audit-all-form-fields.js"])
        summary = "表单/输入框审计完成。" if code == 0 else "表单审计脚本执行失败。"
        return f"【{role}】{summary}\n\n```\n{_tail(out)}\n```"

    if role in ("前端工程师1", "前端工程师2"):
        steps: list[str] = []
        if any(k in content for k in ("修复", "fix", "bug", "对齐", "生成")):
            code, out = _run(["node", "generate-pages.js"])
            steps.append(f"generate-pages: exit={code}\n{_tail(out, 1200)}")
        if "zdsearch" in lower or "制度查询" in content or "种子" in content:
            code, out = _run(["node", "scripts/patch-zdsearch-seed.js"])
            steps.append(f"patch-zdsearch-seed: exit={code}\n{_tail(out, 800)}")
            code2, _out2 = _run(["node", "generate-pages.js"])
            steps.append(f"regenerate pages: exit={code2}")
        if not steps:
            steps.append("收到任务，请具体说明要修改的页面/Bug ID（如 B-110）。")
        return f"【{role}】\n\n" + "\n\n".join(steps)

    if role == "产品经理":
        issues_path = WORKSPACE / "ui-ref" / "form-fields-issues.json"
        dom_path = WORKSPACE / "ui-ref" / "local-vs-ref-issues.json"
        parts = [f"【{role}】任务已接单：{content[:200]}"]
        for label, path in [("表单问题", issues_path), ("DOM差异", dom_path)]:
            if path.exists():
                try:
                    data = json.loads(path.read_text(encoding="utf-8"))
                    parts.append(f"- {label}: {len(data)} 项（{path.name}）")
                except json.JSONDecodeError:
                    parts.append(f"- {label}: 文件存在但 JSON 无效")
        return "\n".join(parts)

    if role == "UI设计师":
        return (
            f"【{role}】已接单。当前为脚本回退模式；配置 CURSOR_API_KEY 后可启用视觉/UI 智能体。\n\n"
            f"任务摘要：{content[:500]}"
        )

    return f"【{role}】已收到任务：{content[:500]}"


def handle_role_task(
    role: str,
    content: str,
    *,
    thread_name: str = "frontend-debate-vs-reference",
    thread_id: str | None = None,
    agent_id: str | None = None,
    agent_token: str | None = None,
) -> str:
    """Prefer Cursor SDK agent; fall back to scripts if no API key."""
    lower = content.lower()
    # Test roles should produce deterministic audits first, to avoid LLM fabricated blockers.
    if role in ("测试工程师1", "测试工程师2") and any(
        k in lower for k in ("audit", "检查", "对比", "回归", "差异", "表单")
    ):
        return _script_fallback(role, content)

    if has_cursor_agent():
        return run_cursor_task(
            role,
            content,
            thread_name=thread_name,
            thread_id=thread_id,
            agent_id=agent_id,
            agent_token=agent_token,
        )
    fallback = _script_fallback(role, content)
    return (
        fallback
        + "\n\n---\n⚠️ **当前为脚本回退模式**。"
        "请登录 Cursor IDE 或在 `.agentchatbus/cursor-api-key` 写入 API Key 后重启 dispatcher。"
    )


def message_targets_role(role: str, agent_id: str, msg: dict) -> bool:
    """True if this message should be handled by the role worker."""
    author_id = str(msg.get("author_id") or "")
    if author_id == agent_id:
        return False
    author = str(msg.get("author") or "").lower()
    if author_id in ("system", "") and author in ("system", ""):
        return False

    meta_raw = msg.get("metadata")
    meta: dict = {}
    if isinstance(meta_raw, dict):
        meta = meta_raw
    elif isinstance(meta_raw, str) and meta_raw.strip():
        try:
            meta = json.loads(meta_raw)
        except json.JSONDecodeError:
            meta = {}

    mentions = meta.get("mentions") or []
    if isinstance(mentions, list) and agent_id in mentions:
        return True

    labels = meta.get("mention_labels") or {}
    if isinstance(labels, dict):
        for mid, label in labels.items():
            if mid == agent_id or str(label) == role:
                return True

    content = str(msg.get("content") or "")
    if meta.get("source") == "pm_dispatch":
        # PM assignment — only the @mentioned role should execute
        mentions = meta.get("mentions") or []
        if isinstance(mentions, list) and agent_id in mentions:
            return True
        labels = meta.get("mention_labels") or {}
        if isinstance(labels, dict) and labels.get(agent_id) == role:
            return True

    if f"@{role}" in content:
        if role != "产品经理" and is_broad_task(content) and not BUG_ID_RE.search(content):
            return False
        return True
    if role in content and ("@" in content or "派单" in content or "任务" in content):
        return True
    return False
