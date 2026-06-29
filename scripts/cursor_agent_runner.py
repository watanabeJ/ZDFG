#!/usr/bin/env python3
"""Launch per-role Cursor SDK agents for AgentChatBus task dispatch."""

from __future__ import annotations

import json
import sys
import threading
import traceback
import urllib.request
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeout
from pathlib import Path

WORKSPACE = Path(__file__).resolve().parent.parent
BUS_URL = "http://127.0.0.1:39765"
BUS_MCP_SSE = "http://127.0.0.1:39765/mcp/sse?lang=Chinese"
THREAD_NAME = "frontend-debate-vs-reference"
TASK_TIMEOUT_SEC = 300
AGENT_STORE = WORKSPACE / ".agentchatbus" / "cursor-agents.json"

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cursor_api_key import has_cursor_agent, resolve_api_key  # noqa: E402
from cursor_bridge import get_client  # noqa: E402

ROLE_PERSONAS: dict[str, str] = {
    "产品经理": (
        "你是产品经理。负责拆解需求、排优先级、汇总各角色产出。"
        "阅读 docs/frontend-bug-report-vs-reference.md 与 ui-ref/*-issues.json，"
        "输出可执行的 Bug 清单与分工建议。"
    ),
    "UI设计师": (
        "你是 UI 设计师。对照参考站 http://47.109.51.69:8121/ 与本地 pages/，"
        "检查布局、间距、颜色、弹窗字段、表格列宽；差异写入 ui-ref/ 或直接在回复中列出。"
    ),
    "前端工程师1": (
        "你是前端工程师1（主力开发）。工作区是静态 HTML 克隆项目，"
        "页面由 generate-pages.js 生成，改模板请编辑 generate-pages.js 后运行 node generate-pages.js。"
        "对照参考站修复 Bug 文档中的 P0/P1/P2 项，直接改代码并验证。"
    ),
    "前端工程师2": (
        "你是前端工程师2（协作开发）。与前端工程师1 分工：可负责种子数据、"
        "select-options、scripts/sync-*.js、ui-ref 探针数据。改完必须 regenerate pages。"
    ),
    "测试工程师1": (
        "你是测试工程师1，负责 DOM/页面对比。运行 node audit-local-vs-ref.js，"
        "分析 ui-ref/local-vs-ref-issues.json，区分真 Bug 与分页/提示条噪声。"
    ),
    "测试工程师2": (
        "你是测试工程师2，负责表单/输入框全页审计。"
        "运行 node audit-all-form-fields.js，解读 ui-ref/form-fields-issues.json 并定位根因。"
    ),
}

_client = None
_client_lock = threading.Lock()
_agents: dict[str, object] = {}
_agent_lock = threading.Lock()


def build_task_prompt(
    role: str,
    task_content: str,
    *,
    thread_name: str = THREAD_NAME,
    thread_id: str | None = None,
) -> str:
    persona = ROLE_PERSONAS.get(role, f"你是 {role}。")
    tid = f"\n- 线程 ID: {thread_id}" if thread_id else ""
    return f"""{persona}

## 协作上下文
- AgentChatBus 线程: {thread_name}{tid}
- 工作区: {WORKSPACE}
- 参考站: http://47.109.51.69:8121/
- Bug 文档: docs/frontend-bug-report-vs-reference.md

## 派单内容
{task_content}

## 执行要求
1. **直接动手**：读代码、改文件、跑 node 脚本验证，不要只给空泛建议。
2. 前端页面改动优先改 generate-pages.js，然后 `node generate-pages.js`。
3. 完成后用中文汇报：做了什么、改了哪些文件、验证命令与结果。
4. 若任务过大，先完成最高优先级子项并说明剩余项。
5. 若派单含「P0/P1/P2」或「全部修复」，**先完成 P0 和最容易的 P1**，不要试图一次改完 26 项；每轮汇报进度即可。
6. **遇阻塞必报**：若需用户授权、MCP 审批、命令被拒绝或长时间无进展，请用 `msg_post` 向本线程发一条「🛑 阻塞说明」。
"""


def _load_agent_ids() -> dict[str, str]:
    if not AGENT_STORE.exists():
        return {}
    try:
        return json.loads(AGENT_STORE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {}


def _save_agent_id(role: str, agent_id: str) -> None:
    AGENT_STORE.parent.mkdir(parents=True, exist_ok=True)
    data = _load_agent_ids()
    data[role] = agent_id
    AGENT_STORE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def _drop_role_agent(role: str) -> None:
    """Discard cached/resumed agent after corruption or internal errors."""
    with _agent_lock:
        agent = _agents.pop(role, None)
        if agent is not None:
            try:
                agent.close()
            except Exception:
                pass
    data = _load_agent_ids()
    if role in data:
        data.pop(role, None)
        AGENT_STORE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def _get_shared_client():
    global _client
    with _client_lock:
        if _client is None:
            _client = get_client(WORKSPACE)
        return _client


def _agent_options(api_key: str, role: str):
    from cursor_sdk import AgentOptions, LocalAgentOptions, SseMcpServerConfig

    return AgentOptions(
        api_key=api_key,
        model="auto",
        name=role,
        local=LocalAgentOptions(
            cwd=str(WORKSPACE),
            auto_review=True,
            setting_sources=["project", "user"],
        ),
        mcp_servers={
            "agentchatbus": SseMcpServerConfig(url=BUS_MCP_SSE),
        },
    )


def _create_role_agent(role: str, api_key: str, *, fresh: bool = False):
    from cursor_sdk import CursorAgentError

    # 持久 resume 容易 internal error；默认每次新建智能体更稳
    _drop_role_agent(role)

    with _agent_lock:
        client = _get_shared_client()
        opts = _agent_options(api_key, role)
        agent = client.agents.create(opts)
        _save_agent_id(role, agent.agent_id)
        print(f"[cursor:{role}] created {agent.agent_id[:12]}...", flush=True)
        _agents[role] = agent
        return agent


def _execute_prompt(
    role: str,
    agent,
    prompt: str,
    *,
    reporter=None,
) -> tuple[str, object]:
    from cursor_sdk import CursorAgentError

    def _run() -> tuple[str, object]:
        print(f"[cursor:{role}] sending task ({len(prompt)} chars)...", flush=True)
        if reporter:
            reporter.started(getattr(agent, "agent_id", "")[:12])
        run = agent.send(prompt)
        chunks: list[str] = []
        for message in run.messages():
            if getattr(message, "type", None) == "assistant":
                msg = getattr(message, "message", None)
                if msg is None:
                    continue
                for block in getattr(msg, "content", []) or []:
                    if getattr(block, "type", None) == "text":
                        text = getattr(block, "text", "") or ""
                        if text:
                            chunks.append(text)
        result = run.wait()
        if reporter:
            reporter.done()
        print(f"[cursor:{role}] done status={result.status} run={result.id}", flush=True)
        body = "".join(chunks).strip() or (result.result or "").strip()
        if not body:
            body = f"（智能体已完成，status={result.status}，无文本输出）"
        if result.status == "error":
            if reporter:
                reporter.failed(body)
            raise CursorAgentError(f"run failed: {body}")
        return body, result

    with ThreadPoolExecutor(max_workers=1) as pool:
        fut = pool.submit(_run)
        try:
            return fut.result(timeout=TASK_TIMEOUT_SEC)
        except FuturesTimeout:
            _drop_role_agent(role)
            if reporter:
                reporter.failed(f"任务超时（>{TASK_TIMEOUT_SEC}s）")
            raise CursorAgentError(
                f"任务超时（>{TASK_TIMEOUT_SEC}s），已重置智能体。请拆成更小的派单重试。"
            )


def run_cursor_task(
    role: str,
    task_content: str,
    *,
    thread_name: str = THREAD_NAME,
    thread_id: str | None = None,
    agent_id: str | None = None,
    agent_token: str | None = None,
) -> str:
    """Run a Cursor local agent for the role. Returns markdown reply."""
    api_key = resolve_api_key()
    if not api_key:
        return (
            f"【{role}】❌ 无法获取 Cursor 凭据。\n\n"
            "请确保已登录 Cursor IDE，或在 `.agentchatbus/cursor-api-key` 写入 User API Key。"
        )

    from cursor_sdk import CursorAgentError

    prompt = build_task_prompt(
        role, task_content, thread_name=thread_name, thread_id=thread_id
    )

    reporter = None

    last_exc: Exception | None = None
    for attempt in range(2):
        fresh = attempt > 0
        try:
            agent = _create_role_agent(role, api_key, fresh=fresh)
            body, _result = _execute_prompt(role, agent, prompt, reporter=reporter)
            return f"【{role}】🤖 Cursor 智能体已完成\n\n{body}"
        except CursorAgentError as exc:
            last_exc = exc
            print(f"[cursor:{role}] attempt {attempt + 1} failed: {exc}", flush=True)
            if reporter:
                reporter.warn(f"第 {attempt + 1} 次尝试失败：{exc}")
            _drop_role_agent(role)
            if attempt == 0:
                continue
        except Exception as exc:
            if reporter:
                reporter.failed(str(exc))
            return (
                f"【{role}】❌ 智能体异常：{exc}\n```\n{traceback.format_exc()}\n```"
            )

    if reporter and last_exc:
        reporter.failed(str(last_exc))
    return (
        f"【{role}】❌ Cursor 智能体启动失败：{last_exc}\n"
        f"retryable={getattr(last_exc, 'is_retryable', False)}"
    )


def close_all_agents() -> None:
    with _agent_lock:
        for role, agent in list(_agents.items()):
            try:
                agent.close()
            except Exception as exc:
                print(f"[cursor:{role}] close error: {exc}", file=sys.stderr)
        _agents.clear()
