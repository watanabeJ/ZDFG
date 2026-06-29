# UI 设计师对照审计（参考站 vs 本地 pages）

**参考**：http://47.109.51.69:8121/  
**本地**：`pages/*.html`（由 `generate-pages.js` 生成）  
**审计日期**：2026-06-25  
**数据来源**：`ui-ref/*.json`、`docs/frontend-bug-report-vs-reference.md`、代码静态核对

---

## 一、全局布局 / 颜色 / 间距

| 维度 | 参考站 | 本地 | 优先级 | 状态 |
|------|--------|------|--------|------|
| 主色 | `#00489d` | `--primary: #00489d` | — | ✅ 一致 |
| 菜单选中色 | `rgb(0, 172, 255)` | `--menu-active: #00acff` | — | ✅ 一致 |
| 表头背景 | `rgb(65, 136, 220)` / `#4188dc` | `--table-head: #4188dc` | — | ✅ 一致 |
| 侧栏宽度 | 220px（`metrics.json`） | `212px`（`common.css` `.layout-sider`） | P2 | ⚠️ 差 8px |
| 顶栏高度 | 52px（`original-layout.css`） | 36px（`common.css` `.layout-header`） | P2 | ⚠️ 偏低 |
| 系统标题字号 | 20px | 28px | P2 | ⚠️ 偏大 |
| 制度/流程查询搜索条 | `padding: 28px 20px`，高 136px，蓝底 | `.header-view` 已对齐 | — | ✅ 基本一致 |
| 维护类工具栏 | `padding: 10px`，灰底 `#f6f8fc` | `--toolbar-bg: #f6f8fc` | — | ✅ 一致 |
| 评价反馈列表表头 padding | `12px 8px` | 全局 `16px 8px` | P2 | ⚠️ 待按页覆盖 |

---

## 二、面包屑

参考格式：`当前位置：计划申报审批>制度计划申报>`（末级后保留 `>`）。

| 页面 | 参考（`all-pages.json`） | 本地（`pages/*.html`） | 状态 |
|------|--------------------------|------------------------|------|
| 单级页（制度查询等） | `制度查询>` | `制度查询>` + 尾部 `sep` | ✅ |
| 双级页（制度维护等） | `制度流程维护>制度维护>` | 同左 | ✅ |
| capability / greater | 参考曾探测为 `当前位置：>`（参考站子路由无面包屑组件） | 已补 `制度流程维护>业务能力维护>` / `上位制度管理>` | ✅ 本地优于参考探测 |
| 制度知识问答 | 参考独立路由 | `制度知识问答>` | ✅ 本地已有 `questions-answers.html` |

`generate-pages.js` 的 `breadcrumb()` 已在末级追加 `<span class="sep">&gt;</span>`，B-106 **本地侧已满足**。

---

## 三、弹窗：宽度与字段

### 3.1 弹窗宽度（参考 `modal-audit-full.json`）

| 页面 | 动作 | 参考宽度 | 本地实现 | 状态 |
|------|------|----------|----------|------|
| zdSearch / flowSearch | 文档预览 | 900px | app.js 详情弹窗 | 待交互回归 |
| feedback | 查看评价详情 | **1200px** | 需核对 `.feedback-detail-modal` | P1 |
| opinions | 填写意见 / 详情 | **1366px** | `ui-ref/opinion-fill-modal.html` 有样例 | P1 |
| declaration | 新建/修订/废止 | 700px | plan-form | 待回归 |
| institutional | 修订制度 | **800px**（`institutional-revise-probe.json`） | 参考 15 字段 | P1 |
| notice / myNotice | 通知详情 | 720px | app.js | 待回归 |
| greater / rule | 详情 | 900px | app.js | 待回归 |

### 3.2 制度维护「修订」弹窗字段（B-107）

参考 15 项（`institutional-revise-probe.json`）：

修订前制度名称、制度名称、修订前制度文号、制度文号、发布时间、制度分类、制度性质、对应计划、业务流程、归口部门、上位制度、业务能力类别、业务板块、创建细则单位、公开类型。

本地 `app.js` 的 `instMaintainModalHtml` 需逐项对照必填星号、字数计数（50/30）、TreeSelect/Tags 形态。

### 3.3 发布通知弹窗（B-115）

参考「发布通知」按钮在 Playwright 探针中 `hasModal: false`（可能未点开或权限问题）。  
本地 `noticePublishModalHtml()` 已实现 8 项：

通知层级、类型、收件人（所有人/按部门/指定用户）、选择部门、选择用户、通知标题、通知内容、截止时间。

**结论**：本地字段集已对齐产品设计；需人工点开参考站「发布通知」二次确认。

### 3.4 征求意见「填写意见」

参考 18 个 label（标题、发起信息、征求范围、正文附件、意见表列等），弹窗宽 1366px。本地需保证 `.opinion-fill-modal` 双栏 Descriptions + 意见表列宽与参考一致。

---

## 四、表格列宽 / 列序

| 页面 | 差异说明 | 优先级 |
|------|----------|--------|
| flowAnalysisSubmission | 列序：序号、年度、发起时间、填报截止时间、初次填报时间、时间超限、退回次数、修改次数、状态、操作 | ✅ 与参考一致 |
| flowAnalysisSubmissionReview | 待办/已办 12 列 + 复选框；参考同结构 | ✅ 列序一致；空数据时 API 报错文案需保留 |
| feedback 详情弹窗内表 | 参考列宽：序号 64px、单位 160px、填报人 90px、电话 110px（`opinion-feedback-table`） | P2 |
| feedback 列表表头 | 参考 th padding 12px，本地 16px | P2 |
| institutional | 13 列：制度名称…操作 | ✅ 与参考 headers 一致 |
| rule | 12 列含「详情/修改/删除」 | ✅ HTML 已生成，待交互回归（B-208） |
| zdSearch 卡片列表 | 非传统 table；上位制度链展示差异见种子数据（B-110） | P0 数据 |

---

## 五、下拉 / 筛选项错配（P1）

| ID | 页面 | 字段 | 参考 | 本地（修复前） | 处理 |
|----|------|------|------|----------------|------|
| B-111 | myNotice | 状态 | 探针误绑为「类型」选项 | 错用 `noticeType` | **已改** `readStatus`（已读/未读） |
| B-112 | declaration | 审核状态 | 探针显示计划类型选项（疑似探针 bug） | `auditStatus` | 待人工点开参考确认 |
| B-113 | unitDeclaration | 审核状态 | 同上 | `auditStatus` | 待人工确认 |
| B-114 | flow | 业务板块筛选项 | 战略/核心/管理支持（无党建） | `flowBizModule` 已无党建 | ✅ |
| — | institutional | 业务板块筛选项 | 含党建业务 | `bizPlate` 含党建 | ✅ 与参考业务能力树一致 |
| B-108 | flowSearch / flow | 流程性质 | 战略/核心/管理支持 | 已修复 | ✅ |

---

## 六、文案与菜单

| ID | 项 | 参考 | 本地 | 状态 |
|----|-----|------|------|------|
| B-101 | 驾驶舱通知 Tab | 西油分公司 | 西油分公司 | ✅ |
| B-105 | 侧栏父级 | 制度计划审批（bundle meta） | 计划申报审批 | 待产品确认 |
| B-109 | myNotice 操作列 | 「详情」 | 「详情」链接 | ✅ |

---

## 七、噪声项（对比脚本可忽略）

以下出现在 `local-vs-ref-issues.json` 的 `extraInLocal`，**非真实 UI 缺陷**：

- 分页数字 `1/2/3…`
- 浏览器推荐条「不再提醒」「知道了」
- 空表页工具栏按钮（参考无数据时 `ref: []`）

---

## 八、本轮 UI 设计师动作

1. **修复** `generate-pages.js`：`myNotice` 筛选「状态」由 `noticeType` 改为 `readStatus`（B-111）。
2. **产出** 本文档至 `ui-ref/ui-design-audit-2026-06-25.md`。
3. **验证命令**（需在本机执行）：

```bash
node generate-pages.js
node audit-local-vs-ref.js
node audit-all-form-fields.js
```

4. **AgentChatBus** 同步失败（MCP 审批受限），健康检查：**UI设计师 Cursor 正常**。

---

## 九、建议下一轮优先级（UI 视角）

| 优先级 | 任务 | 责任 |
|--------|------|------|
| P1 | 制度维护修订弹窗 15 字段 + 800px 宽 | 前端 + UI |
| P1 | 评价反馈详情 1200px、征求意见 1366px 弹窗像素回归 | UI |
| P2 | 顶栏 52px、侧栏 220px、标题 20px 与参考对齐 | UI/CSS |
| P2 | feedback 表头 padding 12px | CSS |
| P2 | 驾驶舱 KPI / 图表配色（B-202） | 前端 + UI |
