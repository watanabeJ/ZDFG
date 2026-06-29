/**
 * 对比本地页面/弹窗表单字段与参考站 ui-ref 采集数据。
 * 输出：ui-ref/form-fields-issues.json
 */
const fs = require('fs');
const path = require('path');
const { OPTION_SETS } = require('./assets/js/select-options.js');

const PAGES_DIR = path.join(__dirname, 'pages');
const UI_REF = path.join(__dirname, 'ui-ref');

const PAGE_EXPECTED_LABELS = {
  zdSearch: ['归口部门/单位', '制度分类', '制度性质', '制度状态'],
  flowSearch: ['归口部门/单位', '业务板块', '流程性质', '流程状态'],
  feedback: ['归口部门/单位', '制度名称', '制度分类', '评价时间'],
  opinions: ['制度征求意见标题', '草案发起部门', '草案发起人', '征求意见时间', '状态'],
  declaration: ['计划类型', '审核状态', '拟建制度名称(暂定)', '申报部门', '计划完成时间'],
  unitDeclaration: ['计划类型', '审核状态', '拟建流程名称(暂定)', '申报部门', '计划完成时间'],
  institutional: ['制度名称', '制度文号', '制度分类', '业务板块', '归口部门', '公开类型', '状态'],
  capability: ['业务名称', '状态'],
  greater: ['上位制度名称', '上位制度文号', '状态'],
  flow: ['流程名称', '业务板块', '流程性质', '归口部门', '状态'],
  rule: ['细则名称', '细则文号', '归口部门', '制度分类', '状态'],
  deptMain: ['机构选择', '查询机构'],
  flowAnalysisPublish: ['年度', '填报截止时间', '1、公司业务流程适用情况表', '选送填报人员'],
  flowAnalysisHistory: ['年度', '状态'],
  flowAnalysisSubmission: ['年度', '状态'],
  notice: ['通知标题', '类型', '收件人', '发布时间'],
  myNotice: ['标题', '类型', '状态'],
};

const PICKER_LABELS = {
  zdSearch: ['归口部门/单位'],
  flowSearch: ['归口部门/单位'],
  feedback: ['归口部门/单位'],
  opinions: ['草案发起部门'],
  declaration: ['申报部门'],
  unitDeclaration: ['申报部门'],
  institutional: ['归口部门'],
  flow: ['归口部门'],
  rule: ['归口部门'],
};

const MODAL_EXPECTED = {
  'declaration-新建': ['制度计划类型', '拟建制度名称', '申报事由', '计划完成时间', '申报部门', '创建细则', '承办人'],
  'declaration-修订': ['制度计划类型', '旧制度名称', '拟建制度名称', '申报事由', '计划完成时间', '申报部门', '创建细则', '承办人'],
  'declaration-废止': ['制度计划类型', '旧制度名称', '申报事由', '计划完成时间', '申报部门', '承办人'],
  'unitDeclaration-新建': ['流程计划类型', '拟建流程名称', '申报事由', '计划完成时间', '申报部门'],
  'unitDeclaration-修订': ['流程计划类型', '旧流程名称', '拟建流程名称', '申报事由', '计划完成时间', '申报部门'],
  'institutional-修改': ['制度名称', '制度文号', '发布时间', '制度分类', '制度性质', '对应计划', '业务流程', '归口部门', '上位制度', '业务能力类别', '业务板块', '创建细则单位', '公开类型'],
  'rule-修改': ['细则名称', '细则文号', '隶属制度', '业务流程', '业务板块', '制度分类', '归口部门', '发布时间', '公开类型'],
  'flow-新增': ['流程名称', '业务板块', '流程性质', '对应计划', '归口部门', '归口单位'],
  'notice-发布通知': ['通知层级', '类型', '收件人', '选择部门', '选择用户', '通知标题', '通知内容', '截止时间'],
  'opinions-填写意见': ['征求意见标题', '草案发起部门', '草案发起人', '征求范围', '制度对应条款', '修订意见和建议', '修订原因', '填报单位（部门）', '填报人', '联系电话'],
};

const OPTION_KEY_BY_PAGE_LABEL = {
  'zdSearch:制度分类': 'regCategory',
  'zdSearch:制度性质': 'regNature',
  'flowSearch:业务板块': 'flowBizModule',
  'flowSearch:流程性质': 'flowNature',
  'feedback:制度分类': 'regCategory',
  'opinions:状态': 'opinionStatus',
  'declaration:计划类型': 'planType',
  'declaration:审核状态': 'auditStatus',
  'unitDeclaration:计划类型': 'flowPlanType',
  'unitDeclaration:审核状态': 'auditStatus',
  'institutional:制度分类': 'regCategory',
  'institutional:业务板块': 'bizPlate',
  'institutional:公开类型': 'institutionalPublic',
  'institutional:状态': 'validInvalid',
  'capability:状态': 'validInvalid',
  'greater:状态': 'validInvalid',
  'flow:业务板块': 'flowBizModule',
  'flow:流程性质': 'flowNature',
  'flow:状态': 'validInvalid',
  'rule:制度分类': 'regCategoryShort',
  'rule:状态': 'validInvalid',
  'flowAnalysisHistory:状态': 'analysisStatus',
  'flowAnalysisSubmission:状态': 'submitStatus',
  'notice:类型': 'noticeType',
  'myNotice:类型': 'noticeType',
  'myNotice:状态': 'readStatus',
};

/** 参考站 Playwright 探针已知误采（业务上以本地 OPTION_SETS 为准） */
const REF_PROBE_FALSE_POSITIVES = new Set([
  'myNotice:状态', // 探针误绑「类型」下拉，应为阅读状态 已读/未读 (B-111)
]);

function parseLocalPageFields(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  const labels = [...html.matchAll(/<label[^>]*>([^<]+)<\/label>/g)]
    .map((m) => m[1].trim().replace(/\*/g, ''))
    .filter((l) => l && l.length < 40 && !/^☑/.test(l));
  const selects = [...html.matchAll(/<select class="([^"]*)"/g)].length;
  const pickers = [...html.matchAll(/class="form-input picker-input"/g)].length;
  const dateRanges = [...html.matchAll(/class="date-range-picker"/g)].length;
  const datePickers = [...html.matchAll(/class="date-picker"/g)].length;
  const textInputs = [...html.matchAll(/<input class="form-input"(?![^>]*picker-input)/g)].length;
  const pickerKinds = [...html.matchAll(/data-picker-kind="([^"]+)"/g)].map((m) => m[1]);
  const filterSelects = [...html.matchAll(/<select class="filter-select"/g)].length;
  const headSelects = [...html.matchAll(/<select class="head-view-sel"/g)].length;
  return {
    labels: [...new Set(labels)],
    selects: selects + filterSelects + headSelects,
    pickers,
    dateRanges,
    datePickers,
    textInputs,
    pickerKinds,
  };
}

function loadModalAudit() {
  const p = path.join(UI_REF, 'modal-audit-full.json');
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
}

function loadSelectAudit() {
  const p = path.join(UI_REF, 'select-options-audit.json');
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
}

function compareLabels(pageId, local, expected) {
  const localSet = new Set(local.labels);
  const missing = expected.filter((l) => !local.labels.some((x) => x.includes(l) || l.includes(x)));
  const extra = local.labels.filter((l) => !expected.some((e) => l.includes(e) || e.includes(l)) && l.length < 20);
  return { page: pageId, type: 'page-labels', missingInLocal: missing, extraInLocal: extra.slice(0, 15) };
}

function comparePickers(pageId, local) {
  const expected = PICKER_LABELS[pageId] || [];
  if (!expected.length) return null;
  const issues = [];
  if (local.pickers < expected.length) {
    issues.push({ page: pageId, type: 'picker-count', expected: expected.length, actual: local.pickers, labels: expected });
  }
  return issues.length ? issues : null;
}

function compareSelectOptions(selectAudit) {
  const issues = [];
  for (const [pageId, pack] of Object.entries(selectAudit)) {
    for (const sel of pack.pageSelects || []) {
      if (!sel.label || !sel.options || sel.options.length < 2) continue;
      const mapKey = pageId + ':' + sel.label;
      if (REF_PROBE_FALSE_POSITIVES.has(mapKey)) continue;
      const key = OPTION_KEY_BY_PAGE_LABEL[mapKey];
      if (!key || !OPTION_SETS[key]) continue;
      const refOpts = [...new Set(sel.options.filter((o) => o && !/^请/.test(o)))];
      const localOpts = OPTION_SETS[key].filter((o) => o && !/^请/.test(o));
      const miss = refOpts.filter((o) => !localOpts.includes(o));
      const extra = localOpts.filter((o) => !refOpts.includes(o));
      if (miss.length || extra.length) {
        issues.push({ page: pageId, type: 'select-options', label: sel.label, optionKey: key, missingInLocal: miss, extraInLocal: extra });
      }
    }
  }
  return issues;
}

function compareModals(modalAudit) {
  const issues = [];
  const map = {
    declaration: { 新建: 'declaration-新建', 修订: 'declaration-修订', 废止: 'declaration-废止' },
    unitDeclaration: { 新建: 'unitDeclaration-新建', 修订: 'unitDeclaration-修订' },
    opinions: { 填写意见: 'opinions-填写意见' },
    notice: { 发布通知: 'notice-发布通知' },
  };
  for (const [pageId, triggers] of Object.entries(map)) {
    const pageModals = modalAudit[pageId] || {};
    for (const [trigger, key] of Object.entries(triggers)) {
      const expected = MODAL_EXPECTED[key] || [];
      const ref = pageModals[trigger];
      if (!ref || !ref.labels) continue;
      const refLabels = ref.labels.filter((l) => l.length < 30);
      const miss = expected.filter((l) => !refLabels.some((r) => r.includes(l) || l.includes(r)));
      const localMiss = miss;
      if (localMiss.length) {
        issues.push({ page: pageId, modal: trigger, type: 'modal-labels-ref-gap', missingInRef: localMiss, refLabels });
      }
    }
  }
  return issues;
}

(function main() {
  const issues = [];
  for (const [pageId, expected] of Object.entries(PAGE_EXPECTED_LABELS)) {
    const file = path.join(PAGES_DIR, pageId + '.html');
    if (!fs.existsSync(file)) {
      issues.push({ page: pageId, type: 'missing-page' });
      continue;
    }
    const local = parseLocalPageFields(file);
    const labelIssue = compareLabels(pageId, local, expected);
    if (labelIssue.missingInLocal.length || labelIssue.extraInLocal.length) issues.push(labelIssue);
    const pickerIssues = comparePickers(pageId, local);
    if (pickerIssues) issues.push(...pickerIssues);
  }

  const selectAudit = loadSelectAudit();
  issues.push(...compareSelectOptions(selectAudit));

  const modalAudit = loadModalAudit();
  issues.push(...compareModals(modalAudit));

  const out = path.join(UI_REF, 'form-fields-issues.json');
  fs.writeFileSync(out, JSON.stringify(issues, null, 2));
  console.log('Total form field issues:', issues.length);
  console.log(JSON.stringify(issues.filter((i) => i.missingInLocal?.length || i.type === 'picker-count'), null, 2));
  console.log('written', out);
})();
