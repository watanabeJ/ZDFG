#!/usr/bin/env python3
"""Stream task execution visibility to AgentChatBus thread."""

from __future__ import annotations

import re
import time

from bus_rest import post_agent_message

_APPROVAL_HINTS = re.compile(
    r"approval|permission|authorize|allowlist|denied|blocked|"
    r"授权|确认|拒绝|等待.*批准|需要.*权限",
    re.I,
)


class TaskProgressReporter:
    """Post throttled progress; always post warnings and approval hints."""

    def __init__(
        self,
        thread_id: str,
        role: str,
        agent_id: str,
        token: str,
        *,
        min_interval_sec: float = 10.0,
    ) -> None:
        self.thread_id = thread_id
        self.role = role
        self.agent_id = agent_id
        self.token = token
        self.min_interval = min_interval_sec
        self._last_post = 0.0
        self._step = 0

    def _post(self, content: str, *, force: bool = False, kind: str = "step") -> None:
        now = time.time()
        if not force and (now - self._last_post) < self.min_interval:
            return
        self._last_post = now
        try:
            post_agent_message(
                self.thread_id,
                self.agent_id,
                self.token,
                content,
                metadata={"source": "task_progress", "kind": kind},
            )
        except Exception as exc:
            print(f"[progress:{self.role}] post failed: {exc}", flush=True)

    def started(self, agent_label: str = "") -> None:
        extra = f"（{agent_label}）" if agent_label else ""
        self._post(
            f"【{self.role}】▶️ 智能体已启动{extra}，执行中…",
            force=True,
            kind="started",
        )

    def step(self, text: str) -> None:
        self._step += 1
        self._post(f"【{self.role}】📍 步骤 {self._step}：{text[:280]}")

    def tool(self, name: str, status: str, detail: str = "") -> None:
        icon = {"running": "🔧", "completed": "✅", "error": "❌"}.get(status, "🔧")
        line = f"【{self.role}】{icon} 工具 `{name}` · {status}"
        if detail:
            line += f"\n> {detail[:240]}"
        force = status in ("error",)
        self._post(line, force=force, kind="tool")

    def warn(self, text: str) -> None:
        self._post(f"【{self.role}】⚠️ {text[:400]}", force=True, kind="warn")

    def approval_needed(self, text: str = "") -> None:
        hint = text.strip() or "智能体可能在等待 Cursor 授权/确认"
        self._post(
            f"【{self.role}】🛑 **需要关注**：{hint}\n\n"
            "后台 SDK 执行时授权弹窗不会出现在本网页。"
            "请到 **Cursor IDE** 查看是否有待批准项；"
            "或检查项目 `.cursor/permissions.json` 是否放行 MCP/终端。",
            force=True,
            kind="approval",
        )

    def failed(self, text: str) -> None:
        self._post(f"【{self.role}】❌ 执行失败：{text[:500]}", force=True, kind="error")

    def done(self) -> None:
        self._post(f"【{self.role}】🏁 执行结束，正在整理结果…", force=True, kind="done")


def describe_sdk_message(message: object) -> tuple[str, str] | None:
    """Return (kind, summary) for notable SDK stream events."""
    mtype = getattr(message, "type", None) or ""
    if mtype == "tool_call":
        name = str(getattr(message, "name", "") or "tool")
        status = str(getattr(message, "status", "") or "running")
        result = getattr(message, "result", None)
        detail = ""
        if result is not None:
            detail = str(result)[:240]
        return ("tool", f"{name}|{status}|{detail}")
    if mtype == "status":
        text = str(getattr(message, "message", "") or getattr(message, "status", "") or "")
        if _APPROVAL_HINTS.search(text):
            return ("approval", text)
        if text:
            return ("step", text[:200])
    if mtype == "request":
        return ("approval", "等待 Cursor 侧响应（可能是授权/确认）")
    if mtype == "task":
        text = str(getattr(message, "text", "") or getattr(message, "status", "") or "")
        if text:
            return ("step", text[:200])
    return None


def report_sdk_message(reporter: TaskProgressReporter | None, message: object) -> None:
    if reporter is None:
        return
    parsed = describe_sdk_message(message)
    if not parsed:
        return
    kind, summary = parsed
    if kind == "tool":
        name, status, _, detail = (summary.split("|", 3) + ["", "", ""])[:4]
        reporter.tool(name, status, detail)
    elif kind == "approval":
        reporter.approval_needed(summary)
    elif kind == "step":
        reporter.step(summary)
