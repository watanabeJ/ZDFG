const fs = require('fs');
const path = require('path');
const { OPTION_SETS, mkOpts, mkSelect } = require('./assets/js/select-options.js');
const { buildSeed } = require('./scripts/build-ref-seed.js');
const { writeUtf8File, writeUtf8Html, verifyUtf8File, verifyGeneratedPages } = require('./scripts/encoding-utils.js');

function patchZdSearchSeedFile() {
  const seedPath = path.join(__dirname, 'scripts', 'ref-seed-output.json');
  const livePath = path.join(__dirname, 'ui-ref', 'zd-search-rows-live.json');
  if (!fs.existsSync(livePath) || !fs.existsSync(seedPath)) return;
  function splitStatusPrivacy(combined) {
    const s = String(combined || '【有效】');
    return {
      status: s.includes('【作废】') ? '【作废】' : '【有效】',
      privacy: s.includes('【涉密】') ? '【涉密】' : '【公开】',
    };
  }
  const live = JSON.parse(fs.readFileSync(livePath, 'utf8'));
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const existing = seed.zdSearch?.items || [];
  const items = live.map((r, i) => {
    const { status, privacy } = splitStatusPrivacy(r.status);
    return {
      title: r.title,
      date: r.date || '',
      status,
      privacy,
      no: r.no || '',
      upper: (r.upperLinks && r.upperLinks.length) ? r.upperLinks.join('') : (r.upper || '/'),
      dept: r.dept || '',
      id: existing[i]?.id || `reg-${i + 1}`,
    };
  });
  seed.zdSearch = seed.zdSearch || {};
  seed.zdSearch.items = items.concat(existing.slice(items.length));
  writeUtf8File(seedPath, JSON.stringify(seed, null, 2), { bom: false });
}

patchZdSearchSeedFile();
const SEED = buildSeed();
const OUT = path.join(__dirname, 'pages');
const ASSET_VER = '20260756';

const ICONS = {
  dashboard: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M924.8 385.6a446.7 446.7 0 00-96-142.4 446.7 446.7 0 00-142.4-96C631.1 123.8 572.5 112 512 112s-119.1 11.8-174.4 35.2a446.7 446.7 0 00-142.4 96 446.7 446.7 0 00-96 142.4C75.8 440.9 64 499.5 64 560c0 132.7 58.3 257.7 159.9 343.1l1.7 1.4c5.8 4.8 13.1 7.5 20.6 7.5h531.7c7.5 0 14.8-2.7 20.6-7.5l1.7-1.4C901.7 817.7 960 692.7 960 560c0-60.5-11.9-119.1-35.2-174.4zM761.4 836H262.6A371.12 371.12 0 01140 560c0-99.4 38.7-192.8 109-263 70.3-70.3 163.7-109 263-109 99.4 0 192.8 38.7 263 109 70.3 70.3 109 163.7 109 263 0 105.6-44.5 205.5-122.6 276zM623.5 421.5a8.03 8.03 0 00-11.3 0L527.7 506c-18.7-5-39.4-.2-54.1 14.5a55.95 55.95 0 000 79.2 55.95 55.95 0 0079.2 0 55.87 55.87 0 0014.5-54.1l84.5-84.5c3.1-3.1 3.1-8.2 0-11.3l-28.3-28.3z"/></svg>',
  fileExcel: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M854.6 288.6L639.4 73.4c-6-6-14.1-9.4-22.6-9.4H192c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V311.3c0-8.5-3.4-16.7-9.4-22.7zM790.2 326H602V137.8L790.2 326zm1.8 562H232V136h302v216a42 42 0 0042 42h216v494z"/></svg>',
  filePdf: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M531.3 574.4l.3-1.4c5.8-23.9 13.1-53.7 7.4-80.7-3.8-21.3-19.5-29.6-32.9-30.2-15.8-.7-29.9 8.3-33.4 21.4-6.6 24-.7 56.8 10.1 98.6-13.6 32.4-35.3 79.5-51.2 107.5-29.6 15.3-69.3 38.9-75.2 68.7-1.2 5.5.2 12.5 3.5 18.8 3.7 7 9.6 12.4 16.5 15 3 1.1 6.6 2 10.8 2 17.6 0 46.1-14.2 84.1-79.4 5.8-1.9 11.8-3.9 17.6-5.9 27.2-9.2 55.4-18.8 80.9-23.1 28.2 15.1 60.3 24.8 82.1 24.8 21.6 0 30.1-12.8 33.3-20.5 5.6-13.5 2.9-30.5-6.2-39.6-13.2-13-45.3-16.4-95.3-10.2-24.6-15-40.7-35.4-52.4-65.8z"/></svg>',
  message: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M464 512a48 48 0 1096 0 48 48 0 10-96 0zm200 0a48 48 0 1096 0 48 48 0 10-96 0zm-400 0a48 48 0 1096 0 48 48 0 10-96 0zm661.2-173.6c-22.6-53.7-55-101.9-96.3-143.3a444.35 444.35 0 00-143.3-96.3C630.6 75.7 572.2 64 512 64h-2c-60.6.3-119.3 12.3-174.5 35.9a445.35 445.35 0 00-142 96.5c-40.9 41.3-73 89.3-95.2 142.8-23 55.4-34.6 114.3-34.3 174.9A449.4 449.4 0 00112 714v152a46 46 0 0046 46h152.1A449.4 449.4 0 00510 960h2.1c59.9 0 118-11.6 172.7-34.3a444.48 444.48 0 00142.8-95.2c41.3-40.9 73.8-88.7 96.5-142 23.6-55.2 35.6-113.9 35.9-174.5.3-60.9-11.5-120-34.8-175.6z"/></svg>',
  mail: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M928 160H96c-17.7 0-32 14.3-32 32v640c0 17.7 14.3 32 32 32h832c17.7 0 32-14.3 32-32V192c0-17.7-14.3-32-32-32zm-40 110.8V792H136V270.8l-27.6-21.5 39.3-50.5 42.8 33.3h643.1l42.8-33.3 39.3 50.5-27.7 21.5z"/></svg>',
  desktop: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M928 140H96c-17.7 0-32 14.3-32 32v496c0 17.7 14.3 32 32 32h380v112H304c-8.8 0-16 7.2-16 16v48c0 4.4 3.6 8 8 8h432c4.4 0 8-3.6 8-8v-48c0-8.8-7.2-16-16-16H548V700h380c17.7 0 32-14.3 32-32V172c0-17.7-14.3-32-32-32z"/></svg>',
  partition: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M640.6 429.8h257.1c7.9 0 14.3-6.4 14.3-14.3V158.3c0-7.9-6.4-14.3-14.3-14.3H640.6c-7.9 0-14.3 6.4-14.3 14.3v92.9H490.6c-3.9 0-7.1 3.2-7.1 7.1v221.5h-85.7v-96.5c0-7.9-6.4-14.3-14.3-14.3H126.3c-7.9 0-14.3 6.4-14.3 14.3v257.2c0 7.9 6.4 14.3 14.3 14.3h257.1c7.9 0 14.3-6.4 14.3-14.3V544h85.7v221.5c0 3.9 3.2 7.1 7.1 7.1h135.7v92.9c0 7.9 6.4 14.3 14.3 14.3h257.1c7.9 0 14.3-6.4 14.3-14.3v-257c0-7.9-6.4-14.3-14.3-14.3h-257c-7.9 0-14.3 6.4-14.3 14.3v100h-78.6v-393h78.6v100c0 7.9 6.4 14.3 14.3 14.3zm53.5-217.9h150V362h-150V211.9zM329.9 587h-150V437h150v150zm364.2 75.1h150v150.1h-150V662.1z"/></svg>',
  fileSearch: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M688 312v-48c0-4.4-3.6-8-8-8H296c-4.4 0-8 3.6-8 8v48c0 4.4 3.6 8 8 8h384c4.4 0 8-3.6 8-8zm-392 88c-4.4 0-8 3.6-8 8v48c0 4.4 3.6 8 8 8h184c4.4 0 8-3.6 8-8v-48c0-4.4-3.6-8-8-8H296zm144 452H208V148h560v344c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8V108c0-17.7-14.3-32-32-32H168c-17.7 0-32 14.3-32 32v784c0 17.7 14.3 32 32 32h272c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8zm445.7 51.5l-93.3-93.3C814.7 780.7 828 743.9 828 704c0-97.2-78.8-176-176-176s-176 78.8-176 176 78.8 176 176 176c35.8 0 69-10.7 96.8-29l94.7 94.7c1.6 1.6 3.6 2.3 5.6 2.3s4.1-.8 5.6-2.3l31-31a7.9 7.9 0 000-11.2zM652 816c-61.9 0-112-50.1-112-112s50.1-112 112-112 112 50.1 112 112-50.1 112-112 112z"/></svg>',
  diff: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M853 64H171c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h682c17.7 0 32-14.3 32-32V96c0-17.7-14.3-32-32-32zm-40 824H211V128h602v760zM429 361.6l-94.5 94.5a8.03 8.03 0 000 11.3l41 41c3.1 3.1 8.2 3.1 11.3 0l94.5-94.5c19.7 13.7 43.6 21.8 69.6 21.8 66.3 0 120-53.7 120-120s-53.7-120-120-120-120 53.7-120 120c0 26 8.1 49.9 21.8 69.6zm-69.6-69.6a56 56 0 1178.8 0 56 56 0 01-78.8 0zm384 293.1l-94.5 94.5a8.03 8.03 0 000 11.3l41 41c3.1 3.1 8.2 3.1 11.3 0l94.5-94.5c19.7 13.7 43.6 21.8 69.6 21.8 66.3 0 120-53.7 120-120s-53.7-120-120-120-120 53.7-120 120c0 26 8.1 49.9 21.8 69.6zm-69.6-69.6a56 56 0 1178.8 0 56 56 0 01-78.8 0z"/></svg>',
  fileText: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M854.6 288.6L639.4 73.4c-6-6-14.1-9.4-22.6-9.4H192c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V311.3c0-8.5-3.4-16.7-9.4-22.7zM790.2 326H602V137.8L790.2 326zm1.8 562H232V136h302v216a42 42 0 0042 42h216v494zM504 618H320c-4.4 0-8 3.6-8 8v48c0 4.4 3.6 8 8 8h184c4.4 0 8-3.6 8-8v-48c0-4.4-3.6-8-8-8z"/></svg>',
  bell: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M816 768h-24V428c0-141.1-104.3-257.7-240-277.1V112c0-22.1-17.9-40-40-40s-40 17.9-40 40v38.9c-135.7 19.4-240 136-240 277.1v340h-24c-17.7 0-32 14.3-32 32v32c0 4.4 3.6 8 8 8h216c0 61.8 50.2 112 112 112s112-50.2 112-112h216c4.4 0 8-3.6 8-8v-32c0-17.7-14.3-32-32-32zM512 888c-26.5 0-48-21.5-48-48h96c0 26.5-21.5 48-48 48zM304 768V428c0-55.6 21.6-107.8 60.9-147.1S456.4 220 512 220c55.6 0 107.8 21.6 147.1 60.9S720 372.4 720 428v340H304z"/></svg>',
  user: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M858.5 763.6a374 374 0 00-80.6-119.5 375.63 375.63 0 00-119.5-80.6c-.4-.2-.8-.3-1.2-.5C719.5 518 760 444.7 760 362c0-137-111-248-248-248S264 225 264 362c0 82.7 40.5 156 102.8 201.1-.4.2-.8.3-1.2.5-44.8 18.9-85 46-119.5 80.6a375.63 375.63 0 00-80.6 119.5A371.7 371.7 0 00136 901.8a8 8 0 008 8.2h60c4.4 0 7.9-3.5 8-7.8 2-77.2 33-149.5 87.8-204.3 56.7-56.7 132-87.9 212.2-87.9s155.5 31.2 212.2 87.9C779 752.7 810 825 812 902.2c.1 4.4 3.6 7.8 8 7.8h60a8 8 0 008-8.2c-1-47.8-10.9-94.3-29.5-138.2zM512 534c-45.9 0-89.1-17.9-121.6-50.4S340 407.9 340 362c0-45.9 17.9-89.1 50.4-121.6S466.1 190 512 190s89.1 17.9 121.6 50.4S684 316.1 684 362c0 45.9-17.9 89.1-50.4 121.6S557.9 534 512 534z"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>',
  reload: '<svg viewBox="64 64 896 896" width="16" height="16" fill="currentColor"><path d="M909.1 209.3l-56.4 44.1C775.8 155.1 656.2 92 521.9 92 290 92 102.3 279.5 102 511.5 101.7 743.7 289.8 932 521.9 932c181.3 0 335.8-104.6 408.9-256.5l-62.2 48.5C413.4 777.1 461.4 820 521.9 820c158.3 0 286.7-126.6 287.1-284.9.4-158.3-127.5-287.5-286-287.5-86 0-162.9 38.1-215.7 98.3l57.5-44.8V209.3h.1z"/></svg>',
  rollback: '<svg viewBox="64 64 896 896" width="16" height="16" fill="currentColor"><path d="M872 474H286.9l350.2-304c5.6-4.9 2.2-14-5.2-14h-88.5c-4.9 0-9.8 2.1-13.1 5.8L103 466.1c-6.2 5.4-6.2 15.2 0 20.6l349.1 305.3c3.3 3.8 8.2 5.8 13.1 5.8h88.5c7.4 0 10.8-9.1 5.2-14L286.9 550H872c4.4 0 8-3.6 8-8v-60c0-4.4-3.6-8-8-8z"/></svg>',
  plus: '<svg viewBox="64 64 896 896" width="16" height="16" fill="currentColor"><path d="M482 152h60q8 0 8 8v704q0 8-8 8h-60q-8 0-8-8V160q0-8 8-8z"/><path d="M176 474h672q8 0 8 8v60q0 8-8 8H176q-8 0-8-8v-60q0-8 8-8z"/></svg>',
};

const menu = [
  { id: 'cockpit', label: '业务驾驶舱', file: 'cockpit.html', icon: 'dashboard' },
  { id: 'zdSearch', label: '制度查询', file: 'zdSearch.html', icon: 'fileExcel' },
  { id: 'flowSearch', label: '流程查询', file: 'flowSearch.html', icon: 'filePdf' },
  { id: 'feedback', label: '评价反馈', file: 'feedback.html', icon: 'message' },
  { id: 'opinions', label: '征求意见', file: 'opinions.html', icon: 'mail' },
  { id: 'plan', label: '计划申报审批', icon: 'desktop', children: [
    { id: 'declaration', label: '制度计划申报', file: 'declaration.html' },
    { id: 'unitDeclaration', label: '流程计划申报', file: 'unitDeclaration.html' },
    { id: 'task', label: '待办任务', file: 'task.html' },
  ]},
  { id: 'maintain', label: '制度流程维护', icon: 'partition', children: [
    { id: 'institutional', label: '制度维护', file: 'institutional.html' },
    { id: 'flow', label: '流程维护', file: 'flow.html' },
    { id: 'rule', label: '细则维护', file: 'rule.html' },
    { id: 'deptMain', label: '组织机构维护', file: 'deptMain.html' },
  ]},
  { id: 'analysis', label: '流程适用性分析', icon: 'fileText', children: [
    { id: 'flowAnalysisPublish', label: '发起流程适用性分析', file: 'flowAnalysisPublish.html' },
    { id: 'flowAnalysisHistory', label: '历史分析', file: 'flowAnalysisHistory.html' },
    { id: 'flowAnalysisSubmission', label: '填报管理', file: 'flowAnalysisSubmission.html' },
    { id: 'flowAnalysisSubmissionReview', label: '填报审查', file: 'flowAnalysisSubmissionReview.html' },
  ]},
  { id: 'noticeGroup', label: '通知管理', icon: 'bell', children: [
    { id: 'notice', label: '通知管理', file: 'notice.html' },
    { id: 'myNotice', label: '我的通知', file: 'myNotice.html' },
  ]},
];

function icon(name) { return `<span class="ant-menu-item-icon">${ICONS[name] || ''}</span>`; }

const MAINTAIN_AUX_PAGES = new Set(['capability', 'greater']);

function renderMenu(activeId) {
  let html = '<ul class="ant-menu ant-menu-root ant-menu-inline ant-menu-dark">';
  for (const item of menu) {
    if (item.children) {
      const isOpen = item.children.some(c => c.id === activeId) ||
        (item.id === 'maintain' && MAINTAIN_AUX_PAGES.has(activeId));
      html += `<li class="ant-menu-submenu${isOpen ? ' open' : ''}">
        <div class="ant-menu-submenu-title" role="button" tabindex="0">
          ${icon(item.icon)}<span>${item.label}</span><i class="ant-menu-submenu-arrow"></i>
        </div>
        <ul class="ant-menu-sub">`;
      for (const child of item.children) {
        const sel = child.id === activeId ? ' active ant-menu-item-selected' : '';
        html += `<li><a class="ant-menu-item${sel}" href="${child.file}">${child.label}</a></li>`;
      }
      html += `</ul></li>`;
    } else {
      html += `<li><a class="ant-menu-item${item.id === activeId ? ' active ant-menu-item-selected' : ''}" href="${item.file}">${icon(item.icon)}<span>${item.label}</span></a></li>`;
    }
  }
  return html + '</ul>';
}

function breadcrumb(parts) {
  if (!parts || !parts.length) return '';
  const items = parts.map((p, i) => {
    const cls = i === parts.length - 1 ? ' class="current"' : '';
    return `<span${cls}>${p}</span><span class="sep">&gt;</span>`;
  }).join('');
  return `<div class="breadcrumb">当前位置：${items}</div>`;
}

function pickerInput(field, placeholder = '请选择', action = 'pick-org', pickerKind = '', pickerTitle = '') {
  const kindAttr = pickerKind ? ` data-picker-kind="${pickerKind}"` : '';
  const titleAttr = pickerTitle ? ` data-picker-title="${pickerTitle}"` : '';
  return `<div class="picker-field">
    <input class="form-input picker-input" data-picker-field="${field}" placeholder="${placeholder}" readonly${kindAttr}${titleAttr}>
    <button type="button" class="picker-open" data-action="${action}" data-target-field="${field}">⌕</button>
  </div>`;
}

function toolField(label, content, extraClass = '') {
  return `<div class="tool-field${extraClass ? ' ' + extraClass : ''}"><label>${label}</label>${content}</div>`;
}

function dateRangePicker(opts = {}) {
  const width = opts.width || '300px';
  const startField = opts.startField || 'dateStart';
  const endField = opts.endField || 'dateEnd';
  const swapSvg = '<svg viewBox="0 0 1024 1024" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M873.1 596.2l-164-208A32 32 0 00684 376h-64.8c-6.7 0-10.4 7.7-6.3 13l144.3 183H152c-4.4 0-8 3.6-8 8v60c0 4.4 3.6 8 8 8h695.9c26.8 0 41.7-30.8 25.2-51.8z"></path></svg>';
  const calSvg = '<svg viewBox="64 64 896 896" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M880 184H712v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H384v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H144c-17.7 0-32 14.3-32 32v664c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V216c0-17.7-14.3-32-32-32zm-40 656H184V460h656v380zM184 392V256h128v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h256v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h128v136H184z"></path></svg>';
  return `<div class="date-range-picker" data-field-start="${startField}" data-field-end="${endField}" style="width:${width}">` +
    '<div class="date-range-part date-range-part-start"><input type="text" readonly data-part="start" placeholder="开始日期" autocomplete="off"></div>' +
    `<span class="date-range-sep-icon" aria-hidden="true">${swapSvg}</span>` +
    '<div class="date-range-part date-range-part-end"><input type="text" readonly data-part="end" placeholder="结束日期" autocomplete="off"></div>' +
    `<span class="date-range-suffix" aria-hidden="true">${calSvg}</span>` +
    '</div>';
}

function datePicker(opts = {}) {
  const width = opts.width || '200px';
  const field = opts.field || '';
  const placeholder = opts.placeholder || '请选择日期';
  const disablePast = opts.disablePast ? ' data-disable-past="1"' : '';
  const calSvg = '<svg viewBox="64 64 896 896" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M880 184H712v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H384v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H144c-17.7 0-32 14.3-32 32v664c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V216c0-17.7-14.3-32-32-32zm-40 656H184V460h656v380zM184 392V256h128v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h256v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h128v136H184z"></path></svg>';
  const fieldAttr = field ? ` data-field="${field}"` : '';
  return `<div class="date-picker" style="width:${width}"${disablePast}>` +
    `<input type="text" readonly data-part="value"${fieldAttr} placeholder="${placeholder}" autocomplete="off">` +
    `<span class="date-picker-suffix" aria-hidden="true">${calSvg}</span>` +
    '</div>';
}

function pickerTagsStatic(name, pickerKind, placeholder) {
  return `<div class="picker-tags-field" data-picker-kind="${pickerKind}">` +
    `<div class="picker-tags-control" data-action="open-picker-tags" tabindex="0" role="button">` +
    `<div class="picker-tags-list"></div>` +
    `<span class="picker-tags-placeholder">${placeholder}</span>` +
    `<input type="hidden" class="picker-tags-value" data-field="${name}" value="">` +
    `</div></div>`;
}

function flowAnalysisPublishContent() {
  const year = new Date().getFullYear();
  return `<div class="page-declaration-box">
    <form class="plan-form flow-analysis-publish-form is-vertical" data-flow-publish-form="1">
      <div class="plan-form-item">
        <label class="plan-form-label"><span class="req">*</span>年度</label>
        <div class="plan-form-control">
          <input class="form-input is-readonly-field flow-publish-year" data-field="curYear" readonly disabled value="${year}">
        </div>
      </div>
      <div class="plan-form-item">
        <label class="plan-form-label"><span class="req">*</span>填报截止时间</label>
        <div class="plan-form-control">${datePicker({ field: 'deadlineTime', placeholder: '请选择填报截止时间', width: '240px', disablePast: true })}</div>
      </div>
      <div class="flow-publish-divider"><span class="flow-publish-divider-text">导入模版</span></div>
      <div class="plan-form-item align-top">
        <label class="plan-form-label"><span class="req">*</span><b>1、公司业务流程适用情况表</b></label>
        <div class="plan-form-control">
          <div class="flow-publish-upload">
            <button type="button" class="btn btn-primary" data-action="upload" data-upload-field="bussFlowFile">上传</button>
            <span class="flow-publish-upload-tip">支持xls、xlsx文件，单个文件不得大于10M</span>
            <div class="flow-publish-file-list" data-upload-list="bussFlowFile"></div>
            <input type="hidden" data-field="bussFlowFile" value="">
          </div>
        </div>
      </div>
      <div class="flow-publish-divider is-plain"></div>
      <div class="plan-form-item">
        <label class="plan-form-label"><span class="req">*</span>选送填报人员</label>
        <div class="plan-form-control">${pickerTagsStatic('userIds', 'flow-analysis-staff', '请选择，每个单位只有一个人填报，可以选多个单位')}</div>
      </div>
      <div class="plan-form-item flow-publish-submit-row">
        <label class="plan-form-label"></label>
        <div class="plan-form-control"><button type="button" class="btn btn-primary" data-action="submit">提交</button></div>
      </div>
    </form>
    <div class="flow-publish-warn" id="flowPublishWarn" hidden><span class="flow-publish-warn-icon" aria-hidden="true">!</span>该年度已有填报记录</div>
  </div>`;
}

function act(text, action, extra = '') {
  return `<a href="#" class="action-link" data-action="${action}"${extra}>${text}</a>`;
}

function barLink(text, action, extra = '') {
  return `<button type="button" class="bar-link" data-action="${action}"${extra}>${text}</button>`;
}

function barBtn(text, action, primary = false) {
  return `<button type="button" class="btn${primary ? ' btn-primary' : ''}" data-action="${action}">${text}</button>`;
}

function toolActionBtn(text, action, iconKey, primary = false, extraClass = '') {
  const icon = iconKey ? `<span class="tool-btn-icon" aria-hidden="true">${ICONS[iconKey]}</span>` : '';
  const cls = `btn${primary ? ' btn-primary' : ''}${extraClass ? ' ' + extraClass : ''}`;
  return `<button type="button" class="${cls}" data-action="${action}">${icon}${text}</button>`;
}

function buildAntPaginationHtml(total, page = 1, pageSize = 30, actionPrefix = 'page-') {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const showPages = Math.min(5, totalPages);
  let nums = '';
  for (let i = 1; i <= showPages; i++) {
    nums += `<li class="ant-pagination-item${i === page ? ' is-active' : ''}"><button type="button" class="page-num" data-page="${i}">${i}</button></li>`;
  }
  let ellipsis = '';
  if (totalPages > 5) {
    ellipsis = `<li class="ant-pagination-jump-ellipsis"><span class="page-ellipsis">•••</span></li>` +
      `<li class="ant-pagination-item${page === totalPages ? ' is-active' : ''}"><button type="button" class="page-num" data-page="${totalPages}">${totalPages}</button></li>`;
  }
  const prevDisabled = page <= 1 ? ' is-disabled' : '';
  const nextDisabled = page >= totalPages ? ' is-disabled' : '';
  const prevIcon = '<svg viewBox="64 64 896 896" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M724 218.3V141c0-6.7-7.7-10.4-12.9-6.3L260.3 486.8a31.86 31.86 0 000 50.3l450.8 352.1c5.3 4.1 12.9.4 12.9-6.3v-77.3c0-4.9-2.3-9.6-6.1-12.6l-360-281 360-281.1c3.8-3 6.1-7.7 6.1-12.6z"></path></svg>';
  const nextIcon = '<svg viewBox="64 64 896 896" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M765.7 486.8L314.9 134.7A7.97 7.97 0 00302 141v77.3c0 4.9 2.3 9.6 6.1 12.6l360 281.1-360 281.1c-3.9 3-6.1 7.7-6.1 12.6V883c0 6.7 7.7 10.4 12.9 6.3l450.8-352.1a31.96 31.96 0 000-50.3z"></path></svg>';
  const sizes = [10, 20, 30, 50].map(s =>
    `<option value="${s}"${s === pageSize ? ' selected' : ''}>${s} 条/页</option>`
  ).join('');
  return `<ul class="lookup-pagination ant-pagination-mini">
    <li class="ant-pagination-total-text">共 ${total} 条</li>
    <li class="ant-pagination-prev${prevDisabled}"><button type="button" data-action="${actionPrefix}prev" aria-label="上一页"${page <= 1 ? ' disabled' : ''}>${prevIcon}</button></li>
    ${nums}${ellipsis}
    <li class="ant-pagination-next${nextDisabled}"><button type="button" data-action="${actionPrefix}next" aria-label="下一页"${page >= totalPages ? ' disabled' : ''}>${nextIcon}</button></li>
    <li class="ant-pagination-options"><select class="form-select page-size">${sizes}</select></li>
    <li class="ant-pagination-options"><span class="page-jump-wrap">跳至<input class="form-input page-jump" type="number" min="1" max="${totalPages}" value="${page}">页</span></li>
  </ul>`;
}

function pagination(total, page = 1, pageSize = 30) {
  return `<div class="my-footer ant-table-pagination" data-total="${total}" data-display-total="${total}" data-page="${page}" data-page-size="${pageSize}">
    ${buildAntPaginationHtml(total, page, pageSize, 'page-')}
  </div>`;
}

function buildVirtualSeedRows(virtualKey, options = {}, pageSize = 30) {
  const pack = SEED[virtualKey];
  if (!pack || !pack.rows || !pack.rows.length) return '';
  const withCheck = !!options.withCheck;
  return pack.rows.slice(0, pageSize).map((r) => {
    const cells = r.cells || r;
    const tds = withCheck
      ? [`<td class="col-check"><input type="checkbox"></td>`, ...cells.map((c) => `<td>${c}</td>`)]
      : cells.map((c) => `<td>${c}</td>`);
    return `<tr>${tds.join('')}</tr>`;
  }).join('');
}

function proTable(searchHtml, barLeft, barRight, headers, rows, total, totalLabel, options = {}) {
  const withCheck = !!options.withCheck;
  const virtualKey = options.virtualKey;
  const th = (withCheck ? '<th class="col-check"><input type="checkbox" aria-label="全选"></th>' : '') + headers.map(h => `<th>${h}</th>`).join('');
  const tr = rows.length ? rows.map((r, ri) => {
    const cells = withCheck
      ? [`<td class="col-check"><input type="checkbox"></td>`, ...r.map(c => `<td>${c}</td>`)]
      : r.map(c => `<td>${c}</td>`);
    const attrs = options.rowAttrs?.[ri]
      ? ' ' + Object.entries(options.rowAttrs[ri]).map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`).join(' ')
      : '';
    return `<tr${attrs}>${cells.join('')}</tr>`;
  }).join('') : '';
  const colSpan = headers.length + (withCheck ? 1 : 0);
  const empty = (!virtualKey && !rows.length) ? '<tr><td colspan="' + colSpan + '"><div class="empty-state">暂无数据</div></td></tr>' : '';
  const virtualBody = virtualKey ? buildVirtualSeedRows(virtualKey, options) : '';
  const tbodyContent = options.capabilityTree ? '' : (virtualKey ? virtualBody : (tr + empty));
  const colgroup = options.colgroup || '';
  const tableExtraClass = options.tableClass ? ' ' + options.tableClass : '';
  const titleBlock = searchHtml ? `<div class="title"><div class="tool">${searchHtml}</div></div>` : '';
  const tableAttrs = virtualKey ? ` data-virtual-key="${virtualKey}"` : '';
  const treeAttr = options.capabilityTree ? ' data-capability-tree="1"' : '';
  const displayTotal = total !== undefined ? total : rows.length;
  const footer = total !== undefined || virtualKey
    ? pagination(displayTotal, 1, 30, totalLabel)
    : '';
  return `<div class="pro_table">
    ${titleBlock}
    ${barLeft || barRight ? `<div class="bar-main"><div class="bar-main-left">${barLeft || ''}</div><div class="bar-main-right">${barRight || ''}</div></div>` : ''}
    <div style="overflow-x:auto"><table class="data-table${tableExtraClass}"${tableAttrs}${treeAttr}>${colgroup}<thead><tr>${th}</tr></thead><tbody>${tbodyContent}</tbody></table></div>
    ${footer}
  </div>`;
}

function seedCells(rows) {
  return (rows || []).map(r => r.cells || r);
}

function escHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function tableDetailLink(text) {
  const t = String(text || '').trim();
  if (!t || t === '/') return escHtml(t || '/');
  return `<a href="#" class="action-link table-record-link" data-action="detail" title="${escHtml(t)}">${escHtml(t)}</a>`;
}

function ruleSeedCells(rows) {
  return seedCells(rows).map((cells) => {
    const c = cells.slice();
    if (c[0]) c[0] = tableDetailLink(c[0]);
    if (c[6]) c[6] = renderUpperStatic(c[6]);
    return c;
  });
}

function institutionalSeedCells(rows) {
  return seedCells(rows).map((cells) => {
    const c = cells.slice();
    if (c[0]) c[0] = tableDetailLink(c[0]);
    if (c[3]) c[3] = renderUpperStatic(c[3]);
    return c;
  });
}

function deptSeedCells(rows) {
  return seedCells(rows).map((cells) => {
    const c = cells.slice();
    if (c.length) c[c.length - 1] = '';
    return c;
  });
}

function myNoticeSeedCells(rows) {
  return seedCells(rows).map((cells) => {
    const c = cells.slice();
    if (c.length < 9) return c;
    const title = String(c[2] || '').trim();
    const content = String(c[3] || '').trim();
    const titleAttr = title ? ` title="${escHtml(title)}"` : '';
    const contentAttr = content ? ` title="${escHtml(content)}"` : '';
    c[2] = `<span class="cell-ellipsis-text"${titleAttr}>${escHtml(title)}</span>`;
    c[3] = `<span class="cell-ellipsis-text"${contentAttr}>${escHtml(content)}</span>`;
    c[8] = '<a href="#" class="action-link" data-action="detail">详情</a>';
    return c;
  });
}

function myNoticeToolbarHtml() {
  return `${toolField('标题', '<input class="form-input" placeholder="请输入">')}
   ${toolField('类型', mkSelect('noticeType'))}
   ${toolField('状态', mkSelect('readStatus'))}
   <div class="tool-actions notice-tool-actions">${toolActionBtn('查询', 'search', 'search', true)}${toolActionBtn('重置', 'reset', 'reload')}${toolActionBtn('全部已读', 'read-all', null, false, 'btn-notice-publish')}</div>`;
}

function noticeSeedCells(rows) {
  return seedCells(rows).map((cells) => {
    const c = cells.slice();
    if (c.length < 8) return c;
    const title = String(c[3] || '').trim();
    const content = String(c[4] || '').trim();
    const titleAttr = title ? ` title="${escHtml(title)}"` : '';
    const contentAttr = content ? ` title="${escHtml(content)}"` : '';
    c[3] = `<span class="cell-ellipsis-text"${titleAttr}>${escHtml(title)}</span>`;
    c[4] = `<span class="cell-ellipsis-text"${contentAttr}>${escHtml(content)}</span>`;
    c[7] = '<a href="#" class="action-link" data-action="detail">详情</a> <a href="#" class="action-link action-link-danger" data-action="delete">删除</a>';
    return c;
  });
}

function noticeToolbarHtml() {
  return `${toolField('通知标题', '<input class="form-input" placeholder="请输入">')}
   ${toolField('类型', mkSelect('noticeType'))}
   ${toolField('收件人', '<input class="form-input" placeholder="用户/部门名称">')}
   ${toolField('发布时间', `<span class="tool-range">${dateRangePicker({ width: '280px', startField: 'publishStart', endField: 'publishEnd' })}</span>`, 'tool-field-range')}
   <div class="tool-actions notice-tool-actions">${toolActionBtn('查询', 'search', 'search', true)}${toolActionBtn('重置', 'reset', 'reload')}${toolActionBtn('发布通知', 'publish', 'plus', false, 'btn-notice-publish')}</div>`;
}

function flowReviewDoneCells() {
  const overdue = '<span class="cell-overdue">超期</span>';
  const op = '<a href="#" class="action-link" data-action="review-detail">查看审查详情</a>';
  const data = [
    ['吴亚东', '重庆页岩气勘探开发有限责任公司/计划经营部', '2026-04-22', '1', '0', '退回'],
    ['王勇', '新能源事业部/机关/计划财务科', '2026-04-22', '0', '0', '已完成'],
    ['刘箐', '作业区机关', '2026-04-22', '0', '0', '已完成'],
    ['雷雷', '开发事业部/事业部机关/企管法规部', '2026-04-22', '0', '0', '已完成'],
    ['李娜', '成都岩通休管理中心', '2026-04-24', '0', '0', '已完成'],
    ['张理然', '重庆气矿/机关/企管法规部', '2026-04-22', '0', '0', '已完成'],
    ['查琪', '川中北部采气管理区/经营财务办公室', '2026-04-22', '0', '0', '已完成'],
    ['蔡育宗', '净化总厂/绵宁净化公司/综合办', '2026-04-22', '0', '0', '已完成'],
    ['杨余婷', '采气管理处/储气处机关/企管法规部', '2026-04-22', '2', '1', '已完成'],
    ['林毅', '川东北作业分公司/川东北作业分公司机关/办公室（党委办公室）', '2026-04-22', '0', '0', '已完成'],
    ['秦山', '勘探院数据中心', '2026-04-22', '0', '0', '已完成'],
    ['兰娜', '页岩气研究院/页岩气研究院机关/企管法规部', '2026-04-22', '0', '0', '已完成'],
  ];
  return data.map((d, i) => [
    String(i + 1), '2025', d[0], d[1], '2025-04-03', d[2], '-', overdue, d[3], d[4], d[5], op,
  ]);
}

function institutionalSeedRowAttrs(seedRows) {
  const planNames = [
    '《财务管理办法（修订）》',
    '《安全生产责任制》',
    '《采购管理办法》',
    '《人力资源管理制度》',
    '《工程建设项目管理办法》',
    '《节能节水统计管理办法》',
  ];
  const bizResourceByPlate = {
    '管理支持': '8.造价管理',
    '核心业务': '4.1.1矿权管理',
    '战略管理': '1.1.1公司章程',
    '党建业务': '2.1战略及政策研究',
  };
  const ruleUnits = ['蜀南气矿', '重庆气矿', '川中油气矿', '川西北气矿'];
  return (seedRows || []).map((r, i) => {
    const cells = r.cells || r;
    const plate = cells[5] || '管理支持';
    const meta = {
      bizResource: bizResourceByPlate[plate] || '8.造价管理',
      relatedPlan: planNames[i % planNames.length],
      ruleUnit: cells[7] && cells[7] !== '公司机关' ? cells[7] : ruleUnits[i % ruleUnits.length],
    };
    return { 'data-inst-meta': JSON.stringify(meta) };
  });
}

function zdSearchHeader() {
  return `<div class="header-view">
    <div class="header-view-flex">
      <a href="questions-answers.html" class="btn-qa mr-5"><img src="../assets/img/logo.svg" alt=""><span>制度知识问答</span></a>
      <div class="checkbox-group">
        <label class="checkbox-item"><input type="checkbox" data-scope="group">集团公司</label>
        <label class="checkbox-item"><input type="checkbox" data-scope="branch" checked>分公司</label>
        <label class="checkbox-item"><input type="checkbox" data-scope="unit">所属单位</label>
      </div>
      <div class="header-input-wrap">
        <div class="header-input-box">
          <select class="head-view-sel">${mkOpts('searchFieldType')}</select>
          <div class="v-divider"></div>
          <input class="head-view-inp" placeholder="请输入内容进行查询">
          <div class="v-divider"></div>
          <div class="head-view-sub">${ICONS.search}<span>查询</span></div>
        </div>
      </div>
      <div class="head-view-reset"><span>↺</span><span>重置</span></div>
    </div>
    <div class="filter-row">
      <div class="filter-item"><label>归口部门/单位</label>${pickerInput('zdSearchOrg', '请选择归口部门/单位', 'pick-org', 'org-tree')}</div>
      <div class="filter-item"><label>制度分类</label><select class="filter-select">${mkOpts('regCategory')}</select></div>
      <div class="filter-item"><label>制度性质</label><select class="filter-select">${mkOpts('regNature')}</select></div>
      <div class="filter-item"><label>制度状态</label><select class="filter-select has-value">${mkOpts('regStatusFilter', '有效')}</select></div>
    </div>
  </div>`;
}

function dashTodo({ type, content, time }) {
  const tagClass = type === '计划申报' ? 'ongoing' : 'ended';
  return `<li class="dash-todo-item"><span class="dash-todo-main"><span class="dash-status-tag ${tagClass}">${type}</span><span class="dash-todo-text">${content}</span></span><span class="dash-todo-time">${time}</span></li>`;
}

function dashNotice({ id, org, type, title, time, content, typeLabel }) {
  const idAttr = id != null ? ` data-notice-id="${id}"` : '';
  return `<div class="notice-item"${idAttr} data-notice-org="${org}" data-notice-type="${type}" data-notice-title="${title}" data-notice-time="${time}" data-notice-content="${content || ''}" data-notice-type-label="${typeLabel || '通知公告'}">
    <span class="notice-title">${title}</span><span class="time">${time}</span>
  </div>`;
}

function dashFeedback({ id, name, code, category, unit, dept, count }) {
  const displayName = String(name || '').startsWith('《') ? name : `《${name}》`;
  return `<div class="feedback-card" data-feedback-id="${id}">
    <div class="fb-row"><span class="fb-label">制度名称</span><span class="fb-val name">${displayName}</span></div>
    <div class="fb-row"><span class="fb-label">制度文号</span><span class="fb-val">${code}</span></div>
    <div class="fb-row"><span class="fb-label">制度分类</span><span class="fb-val">${category}</span></div>
    <div class="fb-row"><span class="fb-label">归口单位</span><span class="fb-val">${unit}</span></div>
    <div class="fb-row"><span class="fb-label">归口部门</span><span class="fb-val">${dept}</span></div>
    <div class="fb-row"><span class="fb-label">评价人数</span><span class="fb-val count" data-action="view-feedback" data-feedback-id="${id}">${count} &gt;</span></div>
  </div>`;
}

function dashOpinion({ title, dept, person, date, scope, start, end }) {
  return `<div class="opinion-block">
    <div class="opinion-grid">
      <div class="op-cell"><span class="op-label">开始日期</span><span class="op-val date">${start || date}</span></div>
      <div class="op-cell"><span class="op-label">征求意见标题</span><span class="op-val title">${title}</span></div>
      <div class="op-cell"><span class="op-label">草案发起部门</span><span class="op-val">${dept}</span></div>
      <div class="op-cell"><span class="op-label">草案发起人</span><span class="op-val">${person}</span></div>
      <div class="op-cell"><span class="op-label">征求范围</span><span class="op-val">${scope}</span></div>
      <div class="op-cell"><span class="op-label">结束日期</span><span class="op-val">${end}</span></div>
    </div>
  </div>`;
}

function mapAnnouncementNotice(a) {
  const typeMap = { '通知公告': 'announce', '文件通知': 'file', '提示信息': 'tip' };
  return dashNotice({
    id: a.id,
    org: a.level === '集团公司' ? 'group' : 'west',
    type: typeMap[a.type] || 'announce',
    title: a.title,
    time: a.time,
    content: a.content,
    typeLabel: a.type,
  });
}

function regActionBtn(action, label, iconKey, extraClass) {
  const icon = iconKey ? `<span class="btn-icon" aria-hidden="true">${ICONS[iconKey]}</span>` : '';
  const cls = extraClass ? `active-btn ${extraClass}` : 'active-btn';
  const disabled = extraClass === 'is-disabled' ? ' disabled' : '';
  const titleAttr = extraClass === 'is-disabled' ? ' title="未关联上位制度"' : '';
  return `<button type="button" class="${cls}" data-action="${action}"${disabled}${titleAttr}>${icon}<span>${label}</span></button>`;
}

function regHasUpper(upper) {
  const raw = String(upper || '').trim();
  if (!raw || raw === '/' || raw === '无') return false;
  return /《[^》]+》/.test(raw);
}

function renderUpperStatic(upper) {
  const raw = String(upper || '').trim();
  if (!raw || raw === '/' || raw === '无') {
    return `<span class="item-title-span3 a-text-ellipsis reg-upper-empty">${raw || '/'}</span>`;
  }
  const titles = [];
  const re = /《[^》]+》/g;
  let match;
  while ((match = re.exec(raw))) titles.push(match[0]);
  if (!titles.length) {
    return `<span class="item-title-span3 a-text-ellipsis">${raw}</span>`;
  }
  return titles.map((t) =>
    `<a href="#" class="action-link reg-upper-link" data-action="upper-preview" title="${t}">${t}</a>`
  ).join('');
}

function regItem({ title, date, status, privacy, no, upper, dept, id }) {
  const idAttr = id ? ` data-reg-id="${id}"` : '';
  return `<div class="reg-row"${idAttr}>
    <div class="chk"><input type="checkbox"></div>
    <div class="reg-main">
      <div class="table-item-title">${title}</div>
      <div class="reg-meta flex-jc-between">
        <div class="reg-meta-col-date"><span class="item-title-span1">发布时间 ${date || ''}</span></div>
        <div class="reg-meta-col-status"><span class="item-title-span2">${status}</span><span class="item-title-span3">${privacy}</span></div>
        <div class="text-ellipsis-box" title="${no}"><span class="item-title-span4">制度文号 </span><span class="item-title-span3">${no}</span></div>
        <div class="text-ellipsis-box reg-meta-upper" title="${upper}"><span class="item-title-span4">上位制度 </span>${renderUpperStatic(upper)}</div>
        <div class="text-ellipsis-box2" title="${dept}"><span class="item-title-span4">归口部门 </span><span class="item-title-span3">${dept}</span></div>
        <div class="reg-meta-ops">
          ${regActionBtn('comparison', '差异对比', 'diff', regHasUpper(upper) ? '' : 'is-disabled')}
          ${regActionBtn('relation', '关联关系', 'partition')}
          ${regActionBtn('preview', '文档预览', 'fileSearch')}
          ${regActionBtn('feedback', '评价反馈')}
        </div>
      </div>
    </div>
  </div>`;
}

function buildZdSearchListBody(pageSize = 30) {
  const items = (SEED.zdSearch?.items || []).slice(0, pageSize);
  return items.map((item) => regItem(item)).join('');
}

function layout({ activeId, pageId, breadcrumbParts, title, content, showTip = true, extraScripts = '' }) {
  const dataPage = pageId || activeId;
  return `<!DOCTYPE html>
<!-- AUTO-GENERATED by generate-pages.js — do not edit; run: node generate-pages.js -->
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - 规章制度管理系统</title>
  <link rel="stylesheet" href="../assets/css/common.css?v=${ASSET_VER}">
</head>
<body data-page="${dataPage}">
  <div class="app-layout">
    <header class="layout-header">
      <a class="layout-header-logo" href="cockpit.html"><h2 class="title">规章制度管理系统</h2></a>
      <div class="layout-header-action">
        <a class="notice-btn" href="myNotice.html" title="我的通知">${ICONS.bell}</a>
        <a class="user" href="#" title="唐燕">${ICONS.user}<span>唐燕</span></a>
      </div>
    </header>
    <div class="body-row">
      <aside class="layout-sider">
        <div class="sider-scroller">${renderMenu(activeId)}</div>
      </aside>
      <main class="layout-content">
        ${breadcrumb(breadcrumbParts)}
        <div class="page-container"><div class="pageContent">${content}</div></div>
      </main>
    </div>
  </div>
  ${showTip ? `<div class="system-tip" id="systemTip">
    <button type="button" class="close">×</button>
    <div class="system-tip-hd"><span class="warn">⚠</span>系统提示</div>
    <div class="system-tip-bd">推荐使用谷歌浏览器；360浏览器建议12.8版本以上；</div>
    <div class="system-tip-ft"><button type="button" class="btn">不再提醒</button><button type="button" class="btn btn-primary">知道了</button></div>
  </div>` : ''}
  <script src="../assets/js/org-tree-data.js?v=${ASSET_VER}"><\/script>
  <script src="../assets/js/biz-resource-tree-data.js?v=${ASSET_VER}"><\/script>
  <script src="../assets/js/select-options.js?v=${ASSET_VER}"><\/script>
  <script src="../assets/js/picker-data.js?v=${ASSET_VER}"><\/script>
  <script src="../assets/js/date-range-picker.js?v=${ASSET_VER}"><\/script>${extraScripts}
  <script src="../assets/js/app.js?v=${ASSET_VER}"><\/script>
</body>
</html>`;
}

const regItems = [];

const EMPTY_DASH_LIST = '<div class="empty-state"><div class="empty-icon"></div>暂无数据</div>';

const cockpitSeed = JSON.parse(fs.readFileSync(path.join(__dirname, 'scripts', 'cockpit-seed.json'), 'utf8'));
const cockpitTodos = (cockpitSeed.todos || []).map(dashTodo).join('') || EMPTY_DASH_LIST;
const cockpitNotices = (cockpitSeed.announcements || []).map(mapAnnouncementNotice).join('') || EMPTY_DASH_LIST;
const cockpitNoticeCount = (cockpitSeed.announcements || []).length;
const cockpitTodoCount = cockpitSeed.todoCount != null
  ? cockpitSeed.todoCount
  : (cockpitSeed.todos || []).length;
const cockpitFeedbacks = (cockpitSeed.feedbackPanel || []).map((f) => dashFeedback({
  id: f.id,
  name: f.name,
  code: f.code,
  category: f.category,
  unit: f.unit,
  dept: f.dept,
  count: f.count,
})).join('') || EMPTY_DASH_LIST;
const cockpitOpinions = (cockpitSeed.opinionPanel || []).map(dashOpinion).join('') || EMPTY_DASH_LIST;
const cockpitOpinionCount = (cockpitSeed.opinionPanel || []).length;
const cockpitFeedbackMore = cockpitSeed.feedbackMoreCount || 1276;
const kpi = cockpitSeed.kpis || {};
const cockpitSeedScript = '<script>window.COCKPIT_SEED=' + JSON.stringify(cockpitSeed).replace(/</g, '\\u003c') + ';<\/script>';

const pages = {
  cockpit: layout({
    activeId: 'cockpit', breadcrumbParts: [], title: '业务驾驶舱', showTip: true,
    extraScripts: cockpitSeedScript + '<script src="../assets/js/echarts.min.js?v=20260627"><\/script><script src="../assets/js/cockpit-charts.js?v=20260626"><\/script>',
    content: `<div class="tab-content"><div class="dashboard dashboard--ref">
      <div class="dash-col dash-col-left">
        <div class="dash-card"><div class="dash-card-hd">制度查询</div><div class="dash-card-bd"><div class="dash-search"><input id="cockpitSearchInput" placeholder="请输入关键字进行查询"><button type="button" data-action="cockpit-search" aria-label="查询">${ICONS.search}</button></div></div></div>
        <div class="dash-card dash-card-grow"><div class="dash-card-hd">待办任务<a class="more" href="task.html?showReturn=true">全部待办（${cockpitTodoCount}）</a></div><div class="dash-card-bd dash-card-bd--flush"><ul class="dash-todo-list">${cockpitTodos}</ul></div></div>
        <div class="dash-card dash-card-grow"><div class="dash-card-hd">征求意见发布<a class="more" href="opinions.html">更多（${cockpitOpinionCount}）</a></div><div class="dash-card-bd opinion-list">${cockpitOpinions}</div></div>
      </div>
      <div class="dash-col dash-col-main">
        <div class="dash-card"><div class="dash-card-hd"><img class="dash-card-icon" src="../assets/img/cockpit/title-icon.svg" alt="">现行制度统计</div><div class="dash-card-bd">
          <div class="stats-layout"><div class="stats-list stats-list--ref">
            <div class="stats-item stats-item--static" style="--bg:url(../assets/img/cockpit/hot_zone_01.svg)"><div class="stats-item-label">制度总数（件）</div><div class="stats-item-value">${kpi.total || '685'}</div></div>
            <div class="stats-item stats-item--active" data-kpi="company" role="button" tabindex="0" style="--bg:url(../assets/img/cockpit/hot_zone_02.svg)"><img class="stats-item-icon" src="../assets/img/cockpit/icon-active-kE.svg" alt=""><div class="stats-item-label">分公司（件）</div><div class="stats-item-value">${kpi.branch || '467'}</div></div>
            <div class="stats-item" data-kpi="unit" role="button" tabindex="0" style="--bg:url(../assets/img/cockpit/hot_zone_03.svg)"><img class="stats-item-icon" src="../assets/img/cockpit/icon-active-OE.svg" alt="" hidden><div class="stats-item-label">单位（件）</div><div class="stats-item-value">${kpi.unit || '209'}</div></div>
            <div class="stats-item" data-kpi="subsidiary" role="button" tabindex="0" style="--bg:url(../assets/img/cockpit/hot_zone_04.svg)"><img class="stats-item-icon" src="../assets/img/cockpit/icon-active-BE.svg" alt="" hidden><div class="stats-item-label">控参股企业</div><div class="stats-item-value">${kpi.corp || '7'}</div></div>
          </div></div>
          <div class="chart-toolbar"><button type="button" class="chart-back-btn" id="barDrillBackBtn" hidden>← 返回</button></div>
          <div id="cockpitBarChart" class="cockpit-chart cockpit-chart-bar" aria-label="部门制度统计"></div>
        </div></div>
        <div class="dash-card"><div class="dash-card-hd">分公司制度统计<button type="button" class="chart-back-btn chart-back-btn--inline" id="donutDrillBackBtn" hidden>← 返回</button></div><div class="dash-card-bd">
          <div class="donut-charts" id="donutChartsContainer">
            <div id="cockpitDonut1" class="cockpit-chart cockpit-chart-donut" aria-label="制度性质"></div>
            <div id="cockpitDonut2" class="cockpit-chart cockpit-chart-donut" aria-label="重要程度"></div>
            <div id="cockpitDonut3" class="cockpit-chart cockpit-chart-donut" aria-label="业务分类"></div>
          </div>
          <div id="cockpitDonutDrill" class="cockpit-chart cockpit-chart-donut-drill" hidden></div>
        </div></div>
        <div class="dash-card"><div class="dash-card-hd">流程统计<button type="button" class="chart-back-btn chart-back-btn--inline" id="processDrillBackBtn" hidden>← 返回</button></div><div class="dash-card-bd">
          <div class="flow-charts" id="processChartsContainer">
            <div id="cockpitFlowBar" class="cockpit-chart cockpit-chart-flow-bar" aria-label="流程柱状图"></div>
            <div id="cockpitFlowPie" class="cockpit-chart cockpit-chart-flow-pie" aria-label="流程饼图"></div>
          </div>
          <div id="cockpitProcessDrill" class="cockpit-chart cockpit-chart-process-drill" hidden></div>
        </div></div>
      </div>
      <div class="dash-col dash-col-right">
        <div class="dash-card dash-card-grow-2"><div class="dash-card-hd">通知公告</div><div class="dash-card-bd notice-panel">
          <div class="notice-tabs"><span class="notice-tab active" data-notice-org="group">集团公司</span><span class="notice-tab" data-notice-org="west">西油分公司</span></div>
          <div class="notice-subtabs"><span class="notice-subtab active" data-notice-type="announce">通知公告</span><span class="notice-subtab" data-notice-type="file">文件通知</span><span class="notice-subtab" data-notice-type="tip">提示信息</span><a class="notice-more" href="myNotice.html">全部通知（${cockpitNoticeCount}）</a></div>
          <div class="notice-list">${cockpitNotices}</div>
        </div></div>
        <div class="dash-card dash-card-grow-3"><div class="dash-card-hd">评价反馈<a class="more" href="feedback.html">更多（${cockpitFeedbackMore}）</a></div><div class="dash-card-bd feedback-list">${cockpitFeedbacks}</div></div>
      </div>
    </div></div>`
  }),

  comparison: layout({
    activeId: 'zdSearch', pageId: 'comparison', breadcrumbParts: ['制度查询', '制度差异对比'], title: '制度差异对比',
    extraScripts: '<script src="../assets/vendor/pdf.min.js?v=' + ASSET_VER + '"><\/script>' +
      '<script src="../assets/vendor/jszip.min.js?v=' + ASSET_VER + '"><\/script>' +
      '<script src="../assets/vendor/docx-preview.min.js?v=' + ASSET_VER + '"><\/script>' +
      '<script src="../assets/js/comparison-demo-blobs.js?v=' + ASSET_VER + '"><\/script>' +
      '<script src="../assets/js/comparison-ai.js?v=' + ASSET_VER + '"><\/script>',
    content: `<div class="comparison-page">
      <div class="comparison-wrap" data-comparison-root>
        <div class="comparison-hd">
          <img src="../assets/img/logo.svg" alt="">
          <div class="comparison-hd-text">
            <span class="comparison-hd-title">制度差异对比</span>
            <span class="comparison-hd-sub">AI 智能审查 · 解析 PDF/Word 并对比上位与分公司制度</span>
          </div>
          <div class="comparison-hd-actions">
            <div class="comparison-status" data-comparison-status data-status="idle">尚未分析</div>
            <div class="comparison-tool-actions">
              <button type="button" class="btn btn-primary" data-action="comparison-analyze" disabled>开始智能对比分析</button>
              <button type="button" class="btn comparison-export-btn" data-action="comparison-export" hidden>导出报告</button>
              <button type="button" class="btn comparison-back-btn" data-action="comparison-back">← 返回</button>
            </div>
          </div>
        </div>
        <div class="comparison-body">
          <div class="comparison-ux-annotate-bar is-hidden" data-comparison-ux-annotate-bar>
            <span class="comparison-ux-annotate-tip">原件差异标注：分析完成后自动在 PDF/Word 预览中标出全部差异点，点击标注可定位下方详情</span>
            <div class="comparison-annotate-legend">
              <span class="comparison-annotate-legend-item is-high">严重</span>
              <span class="comparison-annotate-legend-item is-medium">中等</span>
              <span class="comparison-annotate-legend-item is-low">轻微</span>
            </div>
          </div>
          <div class="comparison-preview-zone" data-comparison-preview-zone>
          <div class="comparison-workspace" data-comparison-workspace>
            <div class="comparison-sync-view" data-comparison-sync-view>
              <div class="comparison-sync-hd">
                <div class="comparison-sync-hd-col is-parent">
                  <span class="comparison-doc-tag is-parent">上位制度规定</span>
                  <div class="comparison-doc-hd-main">
                    <div class="comparison-doc-title" data-comparison-left-title>请选择或上传文档</div>
                    <div class="comparison-doc-file" data-comparison-left-file></div>
                    <div class="comparison-doc-meta" data-comparison-left-meta></div>
                  </div>
                </div>
                <div class="comparison-sync-hd-divider comparison-sync-hd-gap" aria-hidden="true"></div>
                <div class="comparison-sync-hd-col is-branch">
                  <span class="comparison-doc-tag is-branch">分公司制度</span>
                  <div class="comparison-doc-hd-main">
                    <div class="comparison-doc-title" data-comparison-right-title>请选择或上传文档</div>
                    <div class="comparison-doc-file" data-comparison-right-file></div>
                    <div class="comparison-doc-meta" data-comparison-right-meta></div>
                  </div>
                </div>
              </div>
              <div class="comparison-sync-bd" data-comparison-sync-body>
                <div class="comparison-file-preview">
                  <div class="comparison-file-preview-pane is-parent" data-comparison-preview-pane="left">
                    <div class="comparison-pdf-view" data-comparison-pdf-view="left" hidden>
                      <div class="comparison-pdf-loading" data-comparison-pdf-loading>正在加载 PDF 文档…</div>
                      <div class="comparison-pdf-scroll"><div data-comparison-pdf-container="left"></div></div>
                    </div>
                    <div class="comparison-docx-view" data-comparison-docx-view="left" hidden>
                      <div class="comparison-docx-loading" data-comparison-docx-loading>正在加载 Word 文档…</div>
                      <div class="comparison-docx-scroll"><div data-comparison-docx-container="left"></div></div>
                    </div>
                  </div>
                  <div class="comparison-splitter is-preview-columns" data-comparison-splitter="preview-columns" role="separator" aria-orientation="vertical" aria-label="拖动调整左右预览宽度" title="拖动调整左右预览宽度"></div>
                  <div class="comparison-file-preview-pane is-branch" data-comparison-preview-pane="right">
                    <div class="comparison-pdf-view" data-comparison-pdf-view="right" hidden>
                      <div class="comparison-pdf-loading" data-comparison-pdf-loading>正在加载 PDF 文档…</div>
                      <div class="comparison-pdf-scroll"><div data-comparison-pdf-container="right"></div></div>
                    </div>
                    <div class="comparison-docx-view" data-comparison-docx-view="right" hidden>
                      <div class="comparison-docx-loading" data-comparison-docx-loading>正在加载 Word 文档…</div>
                      <div class="comparison-docx-scroll"><div data-comparison-docx-container="right"></div></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <nav class="comparison-ux-float-nav is-hidden" data-comparison-ux-float-nav aria-label="差异步进导航">
            <button type="button" class="btn" data-action="comparison-diff-prev" disabled>‹ 上一处</button>
            <span class="comparison-ux-float-nav-info" data-comparison-ux-float-nav-info>—</span>
            <button type="button" class="btn btn-primary" data-action="comparison-diff-next">下一处 ›</button>
          </nav>
          <div class="comparison-splitter is-zone-sidebar is-hidden" data-comparison-splitter="sidebar" role="separator" aria-orientation="vertical" aria-label="拖动调整分析侧栏宽度" title="拖动调整分析侧栏宽度"></div>
          <aside class="comparison-ux-sidebar is-hidden" data-comparison-ux-sidebar aria-label="差异清单">
            <div class="comparison-ux-sidebar-list" data-comparison-ux-sidebar-list></div>
          </aside>
          </div>
          <div class="comparison-review-shell is-hidden" data-comparison-review-shell>
            <div class="comparison-review-shell-hd">
              <span class="comparison-review-shell-title">逐项核对</span>
              <span class="comparison-review-shell-meta" data-comparison-review-meta>1 / 3</span>
              <button type="button" class="btn comparison-review-exit-btn" data-action="comparison-review-exit">退出逐项核对</button>
            </div>
            <div class="comparison-review-shell-card" data-comparison-review-card></div>
            <div class="comparison-review-shell-nav">
              <button type="button" class="btn" data-action="comparison-diff-prev" disabled>‹ 上一处</button>
              <button type="button" class="btn btn-primary" data-action="comparison-diff-next">下一处 ›</button>
            </div>
          </div>
          <div class="comparison-result is-hidden" data-comparison-result>
            <div class="comparison-result-hd">差异分析结果</div>
            <div class="comparison-result-bd" data-comparison-result-body></div>
          </div>
        </div>
        <div class="app-modal comparison-ai-modal" data-comparison-progress-modal hidden>
          <div class="app-modal-mask"></div>
          <div class="app-modal-wrap is-modal-comparison-ai">
            <div class="app-modal-hd">
              <span class="app-modal-title">AI 智能对比分析</span>
            </div>
            <div class="app-modal-bd" data-comparison-progress></div>
            <div class="app-modal-ft comparison-ai-modal-ft">
              <button type="button" class="btn" data-action="comparison-cancel-analysis">取消分析</button>
            </div>
          </div>
        </div>
      </div>
    </div>`,
  }),

  'comparison-analyzing': layout({
    activeId: 'zdSearch',
    pageId: 'comparisonAnalyzing',
    breadcrumbParts: ['制度查询', '智能对比分析'],
    title: '智能对比分析',
    showTip: false,
    extraScripts: '<script src="../assets/js/comparison-ai.js?v=' + ASSET_VER + '"><\/script>',
    content: `<div class="comparison-analyzing-page" data-comparison-analyzing-root>
      <div class="comparison-analyzing-card">
        <div class="comparison-analyzing-brand">
          <img src="../assets/img/logo.svg" alt="">
          <h1>AI 智能对比分析中</h1>
          <p class="comparison-analyzing-sub">正在比对上位制度与分公司制度，请稍候…</p>
        </div>
        <div class="comparison-analyzing-pair" data-analyzing-pair></div>
        <div class="comparison-analyzing-progress" data-comparison-analyzing-progress></div>
        <div class="comparison-analyzing-actions">
          <button type="button" class="btn" data-action="comparison-analyzing-cancel">取消并返回</button>
        </div>
      </div>
    </div>`,
  }),

  zdSearch: layout({
    activeId: 'zdSearch', breadcrumbParts: ['制度查询'], title: '制度查询',
    extraScripts: '<script src="../assets/js/zd-search-data.js?v=20260724"><\/script>',
    content: `${zdSearchHeader()}<div class="content-view" data-reg-list>
      <div class="screen-header"><div class="head-view"><div class="head-view-left"><label class="check-all-label"><input type="checkbox" id="checkAll"> 全选</label><span class="keys-span selected-count">已选 0</span></div><div class="head-operate-bar"><span class="div-bar" data-action="compile">制度汇编</span><span class="oper-bar-divider"></span><span class="div-bar" data-action="batch-download">批量下载</span></div></div></div>
      <div class="reg-list-body">${buildZdSearchListBody(30)}</div>
      ${pagination(SEED.zdSearch.total, 1, 30)}
    </div>`
  }),

  flowSearch: layout({
    activeId: 'flowSearch', breadcrumbParts: ['流程查询'], title: '流程查询',
    extraScripts: '<script src="../assets/js/page-table-data.js?v=20260724"><\/script>',
    content: `<div class="header-view">
        <div class="header-view-flex is-flow">
          <div class="checkbox-group"><label class="checkbox-item"><input type="checkbox" data-scope="branch" checked>分公司</label><label class="checkbox-item"><input type="checkbox" data-scope="unit">所属单位</label></div>
          <div class="header-input-wrap">
            <div class="header-input-box"><span class="head-view-label">流程名称</span><div class="v-divider"></div><input class="head-view-inp" placeholder="请输入内容进行查询"><div class="v-divider"></div><div class="head-view-sub">${ICONS.search}<span>查询</span></div></div>
          </div>
          <div class="head-view-reset"><span>↺</span><span>重置</span></div>
        </div>
        <div class="filter-row">
          <div class="filter-item"><label>归口部门/单位</label>${pickerInput('flowSearchOrg', '请选择归口部门/单位', 'pick-org', 'org-tree')}</div>
          <div class="filter-item"><label>业务板块</label><select class="filter-select">${mkOpts('flowBizModule')}</select></div>
          <div class="filter-item"><label>流程性质</label><select class="filter-select">${mkOpts('flowNature')}</select></div>
          <div class="filter-item"><label>流程状态</label><select class="filter-select has-value">${mkOpts('flowStatus', '有效')}</select></div>
        </div>
      </div>
      ${proTable('', '', '', ['流程名称','业务板块','流程性质','归口单位','归口部门','状态','操作'], [], SEED.flowSearch.total, undefined, { withCheck: true, virtualKey: 'flowSearch' })}`
  }),

  feedback: layout({
    activeId: 'feedback', breadcrumbParts: ['评价反馈'], title: '评价反馈',
    extraScripts: '<script src="../assets/js/page-table-data.js?v=20260724"><\/script>',
    content: proTable(
      `<label>归口部门/单位</label>${pickerInput('feedbackOrg', '请选择归口部门/单位', 'pick-org', 'org-tree')}
       <label>制度名称</label><input class="form-input" placeholder="请输入">
       <label>制度分类</label>${mkSelect('regCategory')}
       <label>评价时间</label>${dateRangePicker()}
       <button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button><button type="button" class="btn" data-action="export">导出</button>`,
      '', '',
      ['序号','归口单位','归口部门','制度分类','制度名称','评价人数','评价条数','评价时间','操作'],
      [],
      SEED.feedback.total,
      undefined,
      { virtualKey: 'feedback' }
    )
  }),

  opinions: layout({
    activeId: 'opinions', breadcrumbParts: ['征求意见'], title: '征求意见',
    extraScripts: '<script src="../assets/js/opinion-ref-data.js?v=20260726"><\/script>',
    content: proTable(
      `${toolField('制度征求意见标题', '<input class="form-input" placeholder="请输入">')}
       ${toolField('草案发起部门', pickerInput('opinionDept', '请选择', 'pick-org', 'org-tree', '请选择'))}
       ${toolField('草案发起人', '<input class="form-input" placeholder="请输入">')}
       ${toolField('征求意见时间', `<span class="tool-range">${dateRangePicker()}</span>`, 'tool-field-range')}
       ${toolField('状态', mkSelect('opinionStatus'))}
       <div class="tool-actions"><button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button></div>
       <span class="tool-line-break"></span>
       <div class="tool-actions tool-actions-add"><button type="button" class="btn btn-primary" data-action="add">新增</button></div>`,
      '', '',
      ['序号', '制度征求意见标题', '草案发起部门', '草案发起人', '征求意见时间', '参与人数（人）', '意见条数（条）', '状态', '操作'],
      seedCells(SEED.opinions.rows),
      SEED.opinions.total
    )
  }),

  declaration: layout({
    activeId: 'declaration', breadcrumbParts: ['计划申报审批', '制度计划申报'], title: '制度计划申报',
    content: proTable(
      `${toolField('计划类型', mkSelect('planType'))}
       ${toolField('审核状态', mkSelect('auditStatus'))}
       ${toolField('拟建制度名称(暂定)', '<input class="form-input" placeholder="请输入拟建制度名称(暂定)">')}
       <div class="tool-actions"><button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button></div>
       <span class="tool-line-break"></span>
       ${toolField('申报部门', pickerInput('declarationFilterDept', '请选择', 'pick-org', 'org-tree', '请选择'))}
       ${toolField('计划完成时间', `<span class="tool-range">${dateRangePicker({ startField: 'finishDateStart', endField: 'finishDateEnd' })}</span>`, 'tool-field-range')}`,
      `${act('新建', 'add')} ${act('修订', 'revise')} ${act('废止', 'abolish')}`,
      `${barBtn('导入', 'import-file')} ${barBtn('导出', 'export')}`,
      ['制度计划类型','旧制度名称','旧制度文号','旧制度性质','拟建制度名称(暂定)','申报单位','申报部门','承办人','计划发起时间','计划完成时间','审核状态','操作'],
      []
    )
  }),

  unitDeclaration: layout({
    activeId: 'unitDeclaration', breadcrumbParts: ['计划申报审批', '流程计划申报'], title: '流程计划申报',
    content: proTable(
      `${toolField('计划类型', mkSelect('flowPlanType'))}
       ${toolField('审核状态', mkSelect('auditStatus'))}
       ${toolField('拟建流程名称(暂定)', '<input class="form-input" placeholder="请输入">')}
       <div class="tool-actions"><button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button></div>
       <span class="tool-line-break"></span>
       ${toolField('申报部门', pickerInput('unitDeclarationFilterDept', '请选择', 'pick-org', 'org-tree', '请选择'))}
       ${toolField('计划完成时间', `<span class="tool-range">${dateRangePicker({ startField: 'finishDateStart', endField: 'finishDateEnd' })}</span>`, 'tool-field-range')}`,
      `${act('新建', 'add')} ${act('修订', 'revise')} <a href="task.html">待办任务</a>`,
      `${act('导入', 'import-file')} ${barBtn('导出', 'export')}`,
      ['流程计划类型','旧流程名称','拟建流程名称(暂定)','申报单位','申报部门','计划发起时间','计划完成时间','审核状态','操作'],
      []
    )
  }),

  task: layout({
    activeId: 'task', breadcrumbParts: ['计划申报审批', '待办任务'], title: '待办任务',
    content: proTable(
      '', '', '',
      ['拟建制度名称','拟建流程名称','申报单位','申报部门','创建时间','制度计划申报类型','业务流程申报类型','操作'],
      [],
      0
    )
  }),

  institutional: layout({
    activeId: 'institutional', breadcrumbParts: ['制度流程维护', '制度维护'], title: '制度维护',
    content: proTable(
      `<label>制度名称</label><input class="form-input" placeholder="请输入制度名称">
       <label>制度文号</label><input class="form-input" placeholder="请输入">
       <label>制度分类</label>${mkSelect('regCategory')}
       <button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button><button type="button" class="btn" data-action="expand">展开</button>
       <div class="tool-advanced"><label>业务板块</label>${mkSelect('bizPlate')}
       <label>归口部门</label>${pickerInput('institutionalFilterDept', '请选择归口部门', 'pick-org', 'org-tree')}
       <label>公开类型</label>${mkSelect('institutionalPublic')}
       <label>状态</label>${mkSelect('validInvalid', 'form-select', '有效')}</div>`,
      `${act('+新增制度', 'add')} ${barLink('修订', 'revise', ' disabled')} ${barLink('作废', 'abolish', ' disabled')} <a href="capability.html">业务能力维护</a> <a href="greater.html">上位制度管理</a>`,
      `${barLink('导入模版', 'import-template')} ${barLink('导入文件', 'import-file')} ${barLink('导出', 'export')}`,
      ['制度名称','制度文号','制度分类','上位制度','业务流程','业务板块','制度性质','归口单位','归口部门','公开类型','发布时间','状态','操作'],
      institutionalSeedCells(SEED.institutional.rows),
      SEED.institutional.total,
      undefined,
      { withCheck: true, rowAttrs: institutionalSeedRowAttrs(SEED.institutional.rows) }
    )
  }),

  capability: layout({
    activeId: 'institutional', breadcrumbParts: ['制度流程维护', '业务能力维护'], title: '业务能力维护',
    content: proTable(
      `<label>业务名称</label><input class="form-input cap-filter-name" placeholder="请输入业务名称">
       <label>状态</label>${mkSelect('validInvalid', 'form-select cap-filter-status', '有效')}
       <div class="tool-actions-cap">${toolActionBtn('查询', 'search', 'search', true)}${toolActionBtn('重置', 'reset', 'reload')}${toolActionBtn('返回', 'back', 'rollback')}</div>`,
      act('新增业务板块', 'add'), `${barLink('导出', 'export')}`,
      ['业务名称','状态','是否开启','作用位置','操作'],
      [],
      SEED.capability.total,
      undefined,
      { withCheck: true, capabilityTree: true }
    )
  }),

  greater: layout({
    activeId: 'institutional', breadcrumbParts: ['制度流程维护', '上位制度管理'], title: '上位制度管理',
    extraScripts: '<script src="../assets/js/page-table-data.js?v=20260724"><\/script>',
    content: proTable(
      `<label>上位制度名称</label><input class="form-input" placeholder="请输入">
       <label>上位制度文号</label><input class="form-input" placeholder="请输入">
       <label>状态</label>${mkSelect('validInvalid', 'form-select', '有效')}
       <button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button><button type="button" class="btn" data-action="back" onclick="location.href='institutional.html'">返回</button>`,
      act('+新增', 'add'),
      `${barBtn('导入模版', 'import-template')} ${barBtn('导入文件', 'import-file')} ${barBtn('导出', 'export')}`,
      ['上位制度名称','上位制度文号','状态','操作'],
      [],
      SEED.greater.total,
      undefined,
      { virtualKey: 'greater', withCheck: true }
    )
  }),

  flow: layout({
    activeId: 'flow', breadcrumbParts: ['制度流程维护', '流程维护'], title: '流程维护',
    content: proTable(
      `<label>流程名称</label><input class="form-input" placeholder="请输入">
       <label>业务板块</label>${mkSelect('flowBizModule')}
       <label>流程性质</label>${mkSelect('flowNature')}
       <button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button><button type="button" class="btn" data-action="expand">展开</button>
       <div class="tool-advanced"><label>归口部门</label>${pickerInput('flowFilterDept', '请选择归口部门', 'pick-org', 'org-tree')}
       <label>状态</label>${mkSelect('validInvalid', 'form-select', '有效')}</div>`,
      `${act('+新增', 'add')} ${barBtn('作废', 'abolish')}`,
      `${barBtn('导入模版', 'import-template')} ${barBtn('导入文件', 'import-file')} ${barBtn('导出', 'export')}`,
      ['流程名称','业务板块','流程性质','归口单位','归口部门','状态','操作'],
      [],
      undefined,
      undefined,
      { withCheck: true }
    )
  }),

  rule: layout({
    activeId: 'rule', breadcrumbParts: ['制度流程维护', '细则维护'], title: '细则维护',
    content: proTable(
      `<label>细则名称</label><input class="form-input" placeholder="请输入">
       <label>细则文号</label><input class="form-input" placeholder="请输入">
       <label>归口部门</label>${pickerInput('ruleFilterDept', '请选择归口部门', 'pick-org', 'org-tree')}
       <button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button><button type="button" class="btn" data-action="expand">展开</button>
       <div class="tool-advanced"><label>制度分类</label>${mkSelect('regCategoryShort')}
       <label>状态</label>${mkSelect('validInvalid', 'form-select', '有效')}</div>`,
      `${act('+新增细则', 'add')} ${barBtn('修订', 'revise')} ${barBtn('作废', 'abolish')}`,
      barBtn('导出', 'export'),
      ['细则名称','细则文号','归口单位','归口部门','制度分类','制度性质','隶属制度','流程名称','公开类型','发布时间','状态','操作'],
      ruleSeedCells(SEED.rule.rows),
      SEED.rule.total,
      undefined,
      { withCheck: true }
    )
  }),

  deptMain: layout({
    activeId: 'deptMain', breadcrumbParts: ['制度流程维护', '组织机构维护'], title: '组织机构维护',
    content: `<div class="dept-layout">
      <div class="dept-tree">
        <div style="margin-bottom:12px"><label style="font-weight:500">机构选择</label><input class="form-input" style="width:100%;margin-top:4px" placeholder="搜索"></div>
      </div>
      <div class="dept-panel">${proTable(
        `<label>查询机构</label><input class="form-input" placeholder="请输入部门名称"><button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button>`,
        '', `${act('合并机构', 'merge-org')} ${barBtn('导出', 'export')}`,
        ['机构名称','排序','组织机构ID','父级机构','操作'],
        deptSeedCells(SEED.deptMain.rows),
        SEED.deptMain.total,
        undefined,
        { withCheck: true }
      )}</div>
    </div>`
  }),

  flowAnalysisPublish: layout({
    activeId: 'flowAnalysisPublish', breadcrumbParts: ['流程适用性分析', '发起流程适用性分析'], title: '发起流程适用性分析',
    content: flowAnalysisPublishContent()
  }),

  flowAnalysisHistory: layout({
    activeId: 'flowAnalysisHistory', breadcrumbParts: ['流程适用性分析', '历史分析'], title: '历史分析',
    content: proTable(
      `<label>年度</label><input class="form-input" placeholder="请输入年度"><label>状态</label>${mkSelect('analysisStatus')}
       <button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button>`, '', '',
      ['序号','年度','选送单位（家）','填报完成单位（家）','发起时间','填报截止时间','状态','操作'],
      seedCells(SEED.flowAnalysisHistory.rows),
      SEED.flowAnalysisHistory.total
    )
  }),

  flowAnalysisSubmission: layout({
    activeId: 'flowAnalysisSubmission', breadcrumbParts: ['流程适用性分析', '填报管理'], title: '填报管理',
    content: proTable(
      `<label>年度</label><input class="form-input" placeholder="请输入年度"><label>状态</label>${mkSelect('submitStatus')}
       <button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button>`, '', '',
      ['序号','年度','发起时间','填报截止时间','初次填报时间','时间超限','退回次数','修改次数','状态','操作'],
      seedCells(SEED.flowAnalysisSubmission.rows),
      SEED.flowAnalysisSubmission.total
    )
  }),

  flowAnalysisSubmissionReview: layout({
    activeId: 'flowAnalysisSubmissionReview', breadcrumbParts: ['流程适用性分析', '填报审查'], title: '填报审查',
    content: `<div class="page-tabs"><div class="page-tab active" data-panel="todo">待办</div><div class="page-tab" data-panel="done">已办</div></div>
      <div data-tab-panel="todo">
      ${proTable(`<button type="button" class="btn btn-primary" data-action="search">查询</button>`, '', '<button type="button" class="btn" data-action="batch-download">批量下载</button>',
        ['序号','年度','填报人','填报单位','发起时间','填报截止时间','初次填报时间','时间超限','退回次数','修改次数','状态','操作'],
        [], 0, undefined, { withCheck: true })}
      </div>
      <div data-tab-panel="done" hidden>
      ${proTable(`<label>状态</label>${mkSelect('reviewStatus')}
        <button type="button" class="btn btn-primary" data-action="search">查询</button><button type="button" class="btn" data-action="reset">重置</button>`,
        '', '<button type="button" class="btn" data-action="batch-download">批量下载</button>',
        ['序号','年度','填报人','填报单位','发起时间','填报截止时间','初次填报时间','时间超限','退回次数','修改次数','状态','操作'],
        flowReviewDoneCells(), flowReviewDoneCells().length, undefined, { withCheck: true })}
      </div>`
  }),

  notice: layout({
    activeId: 'notice', breadcrumbParts: ['通知管理', '通知管理'], title: '通知管理',
    content: proTable(
      noticeToolbarHtml(), '', '',
      ['序号','类型','发布人','通知标题','内容','发布时间','截止时间','操作'],
      noticeSeedCells(SEED.notice.rows),
      SEED.notice.total,
      undefined,
      {
        tableClass: 'notice-table',
        colgroup: '<colgroup><col style="width:60px"><col style="width:96px"><col style="width:88px"><col style="width:18%"><col style="width:26%"><col style="width:152px"><col style="width:152px"><col style="width:120px"></colgroup>',
      }
    )
  }),

  myNotice: layout({
    activeId: 'myNotice', breadcrumbParts: ['通知管理', '我的通知'], title: '我的通知',
    content: proTable(
      myNoticeToolbarHtml(), '', '',
      ['序号','类型','通知标题','内容','发布人','发布时间','截止时间','阅读状态','操作'],
      myNoticeSeedCells(SEED.myNotice.rows),
      SEED.myNotice.total,
      undefined,
      {
        tableClass: 'notice-table',
        colgroup: '<colgroup><col style="width:60px"><col style="width:96px"><col style="width:18%"><col style="width:24%"><col style="width:88px"><col style="width:152px"><col style="width:152px"><col style="width:96px"><col style="width:80px"></colgroup>',
      }
    )
  }),

  'questions-answers': layout({
    activeId: 'zdSearch', pageId: 'questionsAnswers', breadcrumbParts: ['制度知识问答'], title: '制度知识问答',
    content: `<div class="qa-page">
      <div class="qa-chat-panel" data-qa-route="/questions-answers">
        <div class="qa-chat-hd"><img src="../assets/img/logo.svg" alt=""><span>制度知识问答助手</span></div>
        <div class="qa-quick-list" aria-label="快捷提问">
          <button type="button" class="qa-quick-item" data-action="qa-quick" data-question="差旅费报销标准是什么？">差旅费报销标准是什么？</button>
          <button type="button" class="qa-quick-item" data-action="qa-quick" data-question="制度修订流程有哪些步骤？">制度修订流程有哪些步骤？</button>
          <button type="button" class="qa-quick-item" data-action="qa-quick" data-question="如何查看上位制度关联关系？">如何查看上位制度关联关系？</button>
        </div>
        <div class="qa-messages" id="qaMessages" aria-live="polite">
          <div class="qa-msg qa-msg-bot">您好！我是制度知识问答助手，请输入您要咨询的制度相关问题，我将基于制度知识库为您解答。</div>
        </div>
        <div class="qa-input-bar">
          <textarea class="qa-input" rows="3" placeholder="例如：差旅费报销标准是什么？"></textarea>
          <button type="button" class="btn btn-primary" data-action="qa-send">发送</button>
        </div>
      </div>
    </div>`,
  }),
};

function buildPickerData() {
  const zdItems = SEED.zdSearch?.items || [];
  const flowRows = SEED.flowSearch?.rows || [];
  const institutionPickerRows = zdItems.slice(0, 30).map(function (item, idx) {
    var natures = ['一般', '重要', '重大'];
    var levels = ['集团公司', '分公司', '所属单位'];
    var dept = item.dept || '综合管理';
    var deptUnit = dept.indexOf('公司机关') >= 0 || dept.indexOf('气矿') >= 0 ? dept : ('公司机关/' + dept);
    return {
      name: item.title,
      docNo: item.no || '',
      deptUnit: deptUnit,
      level: levels[idx % levels.length],
      nature: natures[idx % natures.length],
    };
  });
  const flowPickerRows = flowRows.slice(0, 30).map(function (r) {
    var name = r.cells[0] || '';
    return {
      name: name.replace(/-[^-\s]+$/, ''),
      bizCategory: r.cells[1] || '管理支持',
      nature: r.cells[2] || '一般',
      level: '分公司',
      status: r.cells[5] || '有效',
    };
  });
  const personSeeds = [
    { name: '唐燕', code: '99000001', org: '四川川港燃气有限责任公司/四川川港燃气有限责任公司' },
    { name: '唐燕', code: '99000001', org: '西南油气田公司/公司机关/企管法规部' },
    { name: '毛云峰', code: '50239169', org: '西南油气田公司/公司机关/办公室' },
    { name: '刘晓蛟', code: '99063020', org: '西南油气田公司/公司机关/人力资源部（党委组织部）' },
    { name: '李超', code: '99022787', org: '西南油气田公司/公司机关/气田开发管理部' },
    { name: '张三', code: '99010001', org: '西南油气田公司/蜀南气矿' },
    { name: '李四', code: '99010002', org: '西南油气田公司/重庆气矿' },
    { name: '王五', code: '99010003', org: '西南油气田公司/公司机关/企管法规部' },
  ];
  const personPickerRows = [];
  for (let i = 0; i < 30; i++) {
    const seed = personSeeds[i % personSeeds.length];
    personPickerRows.push({ name: seed.name, code: seed.code, org: seed.org });
  }
  const planPickerRows = [
    { name: '《财务管理办法（修订）》', planNo: '2025-01', unit: '公司机关', level: '公司机关', dept: '财务部', chargeUnit: '公司机关', batch: '2025-01', sort: '1', status: '有效', createTime: '2025-06-10' },
    { name: '《安全生产责任制》', planNo: '2025-01', unit: '公司机关', level: '公司机关', dept: '质量安全环保部', chargeUnit: '公司机关', batch: '2025-01', sort: '2', status: '有效', createTime: '2025-06-11' },
    { name: '《采购管理办法》', planNo: '2025-02', unit: '公司机关', level: '公司机关', dept: '物资采购管理部', chargeUnit: '公司机关', batch: '2025-02', sort: '3', status: '有效', createTime: '2025-06-12' },
    { name: '《人力资源管理制度》', planNo: '2025-02', unit: '公司机关', level: '公司机关', dept: '人力资源部（党委组织部）', chargeUnit: '公司机关', batch: '2025-02', sort: '4', status: '有效', createTime: '2025-06-13' },
    { name: '《工程建设项目管理办法》', planNo: '2025-03', unit: '公司机关', level: '公司机关', dept: '工程技术部', chargeUnit: '公司机关', batch: '2025-03', sort: '5', status: '有效', createTime: '2025-06-14' },
    { name: '《节能节水统计管理办法》', planNo: '2025-03', unit: '公司机关', level: '公司机关', dept: '发展计划部', chargeUnit: '公司机关', batch: '2025-03', sort: '6', status: '有效', createTime: '2025-06-15' },
  ];
  const greaterSeedRows = SEED.greater?.rows || [];
  const greaterPickerRows = [];
  for (let i = 0; i < 30; i++) {
    const r = greaterSeedRows[i % Math.max(greaterSeedRows.length, 1)] || { cells: ['', '', '有效'] };
    greaterPickerRows.push({
      name: r.cells[0] || '',
      docNo: r.cells[1] || '',
      status: r.cells[2] || '有效',
    });
  }
  return {
    institutionPickerRows,
    flowPickerRows,
    personPickerRows,
    planPickerRows,
    greaterPickerRows,
    institutionLookup: institutionPickerRows.map(function (r) { return r.name; }).slice(0, 8),
    displayTotals: { institution: 469, flow: 3304, person: 12227, greater: SEED.greater?.total || 398 },
  };
}

function buildZdSearchData() {
  return SEED.zdSearch.items;
}

function buildPageTableData() {
  const out = {};
  ['flowSearch', 'feedback', 'greater'].forEach(key => {
    if (SEED[key]) {
      out[key] = { total: SEED[key].total, rows: SEED[key].rows };
    }
  });
  return out;
}

const pickerData = buildPickerData();
writeUtf8File(
  path.join(__dirname, 'assets', 'js', 'picker-data.js'),
  'window.PICKER_DATA = ' + JSON.stringify(pickerData) + ';\n',
  { bom: false }
);
const opinionScopePath = path.join(__dirname, 'ui-ref', 'opinion-scope.txt');
const opinionScope = fs.existsSync(opinionScopePath)
  ? fs.readFileSync(opinionScopePath, 'utf8').trim()
  : '';
writeUtf8File(
  path.join(__dirname, 'assets', 'js', 'opinion-ref-data.js'),
  'window.OPINION_REF_SCOPE = ' + JSON.stringify(opinionScope) + ';\n',
  { bom: false }
);
console.log('Generated: picker-data.js (' + pickerData.institutionPickerRows.length + ' institution / ' + pickerData.flowPickerRows.length + ' flow / ' + pickerData.planPickerRows.length + ' plan picker rows)');

writeUtf8File(
  path.join(__dirname, 'assets', 'js', 'zd-search-data.js'),
  'window.REG_SEARCH_DATA = ' + JSON.stringify(buildZdSearchData()) + ';\n',
  { bom: false }
);
console.log('Generated: zd-search-data.js (' + buildZdSearchData().length + ' records)');

writeUtf8File(
  path.join(__dirname, 'assets', 'js', 'page-table-data.js'),
  'window.PAGE_TABLE_DATA = ' + JSON.stringify(buildPageTableData()) + ';\n',
  { bom: false }
);
console.log('Generated: page-table-data.js (flowSearch/feedback/greater)');

fs.mkdirSync(OUT, { recursive: true });
for (const [name, html] of Object.entries(pages)) {
  writeUtf8Html(path.join(OUT, `${name}.html`), html);
  console.log('Generated:', name + '.html');
}

writeUtf8Html(path.join(__dirname, 'index.html'), `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><meta http-equiv="refresh" content="0;url=pages/cockpit.html"><title>规章制度管理系统</title></head>
<body><p>正在跳转... <a href="pages/cockpit.html">点击这里</a></p></body></html>`);

const pageCount = verifyGeneratedPages(OUT);
verifyUtf8File(path.join(__dirname, 'index.html'), ['规章制度管理系统']);
console.log('Encoding check passed:', pageCount, 'pages + index.html');

console.log('Done!', Object.keys(pages).length, 'pages');
