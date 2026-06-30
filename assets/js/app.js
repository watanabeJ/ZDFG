(function () {
  'use strict';

  function getOpts(key) {
    var sets = (typeof window !== 'undefined' && window.OPTION_SETS) ? window.OPTION_SETS : {};
    return sets[key] ? sets[key].slice() : [];
  }

  function getPickerRows(key) {
    if (typeof window !== 'undefined' && window.PICKER_DATA && window.PICKER_DATA[key]) {
      return window.PICKER_DATA[key].slice();
    }
    if (typeof window !== 'undefined' && window.SelectOptions && window.SelectOptions.getPickerRows) {
      return window.SelectOptions.getPickerRows(key);
    }
    var sets = (typeof window !== 'undefined' && window.OPTION_SETS) ? window.OPTION_SETS : {};
    return sets[key] ? sets[key].slice() : [];
  }

  function getOrgTree() {
    if (typeof window !== 'undefined' && window.SelectOptions && window.SelectOptions.getOrgTree) {
      return window.SelectOptions.getOrgTree();
    }
    if (typeof window !== 'undefined' && window.ORG_TREE_NESTED) return window.ORG_TREE_NESTED;
    return { root: '西南油气田公司', children: [] };
  }

  function getRuleUnitOrgTree() {
    if (typeof window !== 'undefined' && window.RULE_UNIT_ORG_TREE) return window.RULE_UNIT_ORG_TREE;
    return getOrgTree();
  }

  function resolveFieldOptions(field) {
    if (field.optionKey) return getOpts(field.optionKey);
    return field.options || [];
  }

  var ROUTES = {
    cockpit: 'cockpit.html',
    zdSearch: 'zdSearch.html',
    flowSearch: 'flowSearch.html',
    feedback: 'feedback.html',
    opinions: 'opinions.html',
    declaration: 'declaration.html',
    unitDeclaration: 'unitDeclaration.html',
    task: 'task.html',
    institutional: 'institutional.html',
    capability: 'capability.html',
    greater: 'greater.html',
    flow: 'flow.html',
    rule: 'rule.html',
    deptMain: 'deptMain.html',
    flowAnalysisPublish: 'flowAnalysisPublish.html',
    flowAnalysisHistory: 'flowAnalysisHistory.html',
    flowAnalysisSubmission: 'flowAnalysisSubmission.html',
    flowAnalysisSubmissionReview: 'flowAnalysisSubmissionReview.html',
    notice: 'notice.html',
    myNotice: 'myNotice.html',
    questionsAnswers: 'questions-answers.html',
    comparison: 'comparison.html',
    comparisonAnalyzing: 'comparison-analyzing.html',
  };

  function go(page) {
    var target = ROUTES[page] || page;
    if (target && !/\.html$/.test(target)) target += '.html';
    window.location.href = target;
  }

  function currentPage() {
    return document.body.getAttribute('data-page') || '';
  }

  function pageStateKey() {
    return 'regsys_state_v2_' + currentPage();
  }

  function toast(msg) {
    var el = document.getElementById('appToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'app-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function rowText(el) {
    var tr = el.closest('tr');
    if (tr) {
      return Array.from(tr.cells).map(function (c) { return c.textContent.trim(); }).join(' | ');
    }
    var regRow = el.closest('.reg-row');
    if (regRow) {
      var title = regRow.querySelector('.table-item-title');
      var meta = regRow.querySelector('.reg-meta');
      return [title?.textContent.trim() || '', meta?.textContent.trim() || ''].filter(Boolean).join(' | ');
    }
    return '';
  }

  function getRegRows(scope) {
    var root = scope?.closest('main') || scope || document;
    return Array.from(root.querySelectorAll('.content-view .reg-row'));
  }

  function getSearchContainers(scope) {
    var main = scope?.closest('main') || scope || document.querySelector('main');
    var containers = [];
    if (!main) return containers;
    main.querySelectorAll('.header-view').forEach(function (h) { containers.push(h); });
    var tool = main.querySelector('.pro_table .title .tool');
    if (tool) containers.push(tool);
    return containers;
  }

  function collectAllFilters(scope) {
    var filters = [];
    getSearchContainers(scope).forEach(function (container) {
      collectFilters(container).forEach(function (f) { filters.push(f); });
    });
    return filters;
  }

  function getSelectedRegRows(scope) {
    if (isRegDataListMode()) {
      return Array.from(regDataStore.selected).map(function (id) {
        return { getAttribute: function () { return id; }, dataset: { regId: id } };
      });
    }
    var root = scope?.closest('main') || scope || document.querySelector('main');
    return Array.from(root.querySelectorAll('.content-view .reg-row .chk input[type="checkbox"]:checked'))
      .map(function (cb) { return cb.closest('.reg-row'); })
      .filter(Boolean);
  }

  var regDataStore = { all: [], filtered: [], selected: new Set(), isFiltered: false };

  function getRegListContainer() {
    return document.querySelector('.content-view[data-reg-list]');
  }

  function isRegDataListMode() {
    return !!getRegListContainer() && Array.isArray(window.REG_SEARCH_DATA);
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  function parseBookTitles(text) {
    var raw = String(text || '').trim();
    if (!raw || raw === '/' || raw === '无') return [];
    var titles = [];
    var re = /《[^》]+》/g;
    var match;
    while ((match = re.exec(raw))) titles.push(match[0]);
    if (!titles.length) titles.push(raw);
    return titles;
  }

  var REG_ACTION_ICONS = {
    partition: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M640.6 429.8h257.1c7.9 0 14.3-6.4 14.3-14.3V158.3c0-7.9-6.4-14.3-14.3-14.3H640.6c-7.9 0-14.3 6.4-14.3 14.3v92.9H490.6c-3.9 0-7.1 3.2-7.1 7.1v221.5h-85.7v-96.5c0-7.9-6.4-14.3-14.3-14.3H126.3c-7.9 0-14.3 6.4-14.3 14.3v257.2c0 7.9 6.4 14.3 14.3 14.3h257.1c7.9 0 14.3-6.4 14.3-14.3V544h85.7v221.5c0 3.9 3.2 7.1 7.1 7.1h135.7v92.9c0 7.9 6.4 14.3 14.3 14.3h257.1c7.9 0 14.3-6.4 14.3-14.3v-257c0-7.9-6.4-14.3-14.3-14.3h-257c-7.9 0-14.3 6.4-14.3 14.3v100h-78.6v-393h78.6v100c0 7.9 6.4 14.3 14.3 14.3zm53.5-217.9h150V362h-150V211.9zM329.9 587h-150V437h150v150zm364.2 75.1h150v150.1h-150V662.1z"/></svg>',
    fileSearch: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M688 312v-48c0-4.4-3.6-8-8-8H296c-4.4 0-8 3.6-8 8v48c0 4.4 3.6 8 8 8h384c4.4 0 8-3.6 8-8zm-392 88c-4.4 0-8 3.6-8 8v48c0 4.4 3.6 8 8 8h184c4.4 0 8-3.6 8-8v-48c0-4.4-3.6-8-8-8H296zm144 452H208V148h560v344c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8V108c0-17.7-14.3-32-32-32H168c-17.7 0-32 14.3-32 32v784c0 17.7 14.3 32 32 32h272c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8zm445.7 51.5l-93.3-93.3C814.7 780.7 828 743.9 828 704c0-97.2-78.8-176-176-176s-176 78.8-176 176 78.8 176 176 176c35.8 0 69-10.7 96.8-29l94.7 94.7c1.6 1.6 3.6 2.3 5.6 2.3s4.1-.8 5.6-2.3l31-31a7.9 7.9 0 000-11.2zM652 816c-61.9 0-112-50.1-112-112s50.1-112 112-112 112 50.1 112 112-50.1 112-112 112z"/></svg>',
    diff: '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor"><path d="M853 64H171c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h682c17.7 0 32-14.3 32-32V96c0-17.7-14.3-32-32-32zm-40 824H211V128h602v760zM429 361.6l-94.5 94.5a8.03 8.03 0 000 11.3l41 41c3.1 3.1 8.2 3.1 11.3 0l94.5-94.5c19.7 13.7 43.6 21.8 69.6 21.8 66.3 0 120-53.7 120-120s-53.7-120-120-120-120 53.7-120 120c0 26 8.1 49.9 21.8 69.6zm-69.6-69.6a56 56 0 1178.8 0 56 56 0 01-78.8 0zm384 293.1l-94.5 94.5a8.03 8.03 0 000 11.3l41 41c3.1 3.1 8.2 3.1 11.3 0l94.5-94.5c19.7 13.7 43.6 21.8 69.6 21.8 66.3 0 120-53.7 120-120s-53.7-120-120-120-120 53.7-120 120c0 26 8.1 49.9 21.8 69.6zm-69.6-69.6a56 56 0 1178.8 0 56 56 0 01-78.8 0z"/></svg>'
  };

  function regActionBtn(action, label, iconKey, extraClass) {
    var icon = iconKey && REG_ACTION_ICONS[iconKey]
      ? '<span class="btn-icon" aria-hidden="true">' + REG_ACTION_ICONS[iconKey] + '</span>'
      : '';
    var cls = 'active-btn' + (extraClass ? ' ' + extraClass : '');
    var disabled = extraClass === 'is-disabled' ? ' disabled' : '';
    var titleAttr = extraClass === 'is-disabled' ? ' title="未关联上位制度"' : '';
    return '<button type="button" class="' + cls + '" data-action="' + action + '"' + disabled + titleAttr + '>' + icon + '<span>' + label + '</span></button>';
  }

  function renderUpperLinks(upper) {
    var titles = parseBookTitles(upper);
    if (!titles.length) {
      return '<span class="item-title-span3 a-text-ellipsis reg-upper-empty">' + escapeHtml(upper || '/') + '</span>';
    }
    return titles.map(function (title) {
      return '<a href="#" class="action-link reg-upper-link" data-action="upper-preview" title="' + escapeHtml(title) + '">' + escapeHtml(title) + '</a>';
    }).join('');
  }

  function openRegDocumentPreview(el, kind) {
    var fileLabels = kind === 'upper'
      ? ['上位制度文件', '正文文件', '上位制度附件', '附件文件']
      : ['制度文件', '制度附件', '废止文件'];
    openModal('详情', detailFilesHtml(fileLabels), '', null, fileDetailModalOptions());
  }

  function regDocFileName(title, ext) {
    var base = String(title || '').replace(/^[《〈](.+)[》〉]$/, '$1').trim() || '制度文件';
    var e = String(ext || 'pdf').toLowerCase().replace(/^\./, '');
    if (e !== 'doc' && e !== 'docx') e = 'pdf';
    return base + '.' + e;
  }

  var COMPARISON_RETURN_KEY = 'comparison_return_url';

  function rememberComparisonReturnUrl(url) {
    if (!url) {
      var path = window.location.pathname.split('/').pop() || 'zdSearch.html';
      url = path + window.location.search + window.location.hash;
    }
    var base = String(url).split('?')[0].split('#')[0];
    if (/comparison\.html$/i.test(base)) return;
    sessionStorage.setItem(COMPARISON_RETURN_KEY, url);
  }

  function getComparisonReturnUrl() {
    var url = sessionStorage.getItem(COMPARISON_RETURN_KEY);
    if (url) {
      var base = url.split('?')[0].split('#')[0];
      if (!/comparison\.html$/i.test(base)) return url;
    }
    return 'zdSearch.html';
  }

  function ensureComparisonReturnUrl() {
    if (sessionStorage.getItem(COMPARISON_RETURN_KEY)) return;
    try {
      var ref = document.referrer;
      if (!ref) return;
      var refUrl = new URL(ref, window.location.href);
      if (refUrl.origin !== window.location.origin) return;
      var path = refUrl.pathname.split('/').pop() || '';
      if (!path || /comparison\.html$/i.test(path)) return;
      sessionStorage.setItem(COMPARISON_RETURN_KEY, path + refUrl.search + refUrl.hash);
    } catch (err) { /* ignore */ }
  }

  window.rememberComparisonReturnUrl = rememberComparisonReturnUrl;
  window.getComparisonReturnUrl = getComparisonReturnUrl;

  function navigateToComparisonFromRegRow(row) {
    if (!row) return;
    var regId = row.getAttribute('data-reg-id') || '';
    var title = row.querySelector('.table-item-title')?.textContent?.trim() || '';
    var upperBox = row.querySelector('.reg-meta-upper');
    var upper = (upperBox && upperBox.getAttribute('title')) || '';
    var upperTitles = parseBookTitles(upper);
    if (!upperTitles.length) {
      toast('该制度未关联上位制度，无法进行差异对比');
      return;
    }
    var dateText = row.querySelector('.reg-meta-col-date .item-title-span1')?.textContent?.replace('发布时间', '').trim() || '';
    var statusText = row.querySelector('.reg-meta-col-status .item-title-span2')?.textContent?.trim() || '';
    var privacyText = row.querySelector('.reg-meta-col-status .item-title-span3')?.textContent?.trim() || '';
    var noText = '';
    var noBox = row.querySelector('.text-ellipsis-box[title]');
    if (noBox && noBox.querySelector('.item-title-span4')) {
      noText = noBox.getAttribute('title') || noBox.querySelector('.item-title-span3')?.textContent?.trim() || '';
    }
    var deptText = row.querySelector('.text-ellipsis-box2')?.getAttribute('title') || row.querySelector('.text-ellipsis-box2 .item-title-span3')?.textContent?.trim() || '';
    var regItem = null;
    if (Array.isArray(window.REG_SEARCH_DATA)) {
      regItem = window.REG_SEARCH_DATA.find(function (item) { return item.id === regId; });
    }
    sessionStorage.setItem('comparison_prefill', JSON.stringify({
      mode: 'upper',
      regId: regId,
      rightTitle: title,
      leftTitle: upperTitles[0],
      upper: upper,
      rightDocNo: (regItem && regItem.no) || noText,
      rightDate: (regItem && regItem.date) || dateText,
      rightStatus: (regItem && regItem.status) || statusText,
      rightPrivacy: (regItem && regItem.privacy) || privacyText,
      dept: (regItem && regItem.dept) || deptText,
      leftDocNo: '中油企〔2020〕15号',
      leftIssuer: '中国石油天然气集团有限公司',
      leftDate: '2020-06-01',
      leftFileExt: 'pdf',
      rightFileExt: 'docx',
      leftFileName: regDocFileName(upperTitles[0], 'pdf'),
      rightFileName: regDocFileName(title, 'docx'),
      leftFileUrl: '../assets/demo/comparison/parent.pdf',
      rightFileUrl: '../assets/demo/comparison/branch.docx',
    }));
    rememberComparisonReturnUrl();
    window.location.href = 'comparison-analyzing.html?regId=' + encodeURIComponent(regId);
  }

  function regItemSearchText(item) {
    return normalizeText([item.title, item.date, item.status, item.privacy, item.no, item.upper, item.dept, item.category].join(' '));
  }

  function renderRegDataRow(item) {
    var checked = regDataStore.selected.has(item.id) ? ' checked' : '';
    return '<div class="reg-row" data-reg-id="' + escapeHtml(item.id) + '">' +
      '<div class="chk"><input type="checkbox"' + checked + '></div>' +
      '<div class="reg-main">' +
      '<div class="table-item-title">' + escapeHtml(item.title) + '</div>' +
      '<div class="reg-meta flex-jc-between">' +
      '<div class="reg-meta-col-date"><span class="item-title-span1">发布时间 ' + escapeHtml(item.date || '') + '</span></div>' +
      '<div class="reg-meta-col-status"><span class="item-title-span2">' + escapeHtml(item.status) + '</span><span class="item-title-span3">' + escapeHtml(item.privacy) + '</span></div>' +
      '<div class="text-ellipsis-box" title="' + escapeHtml(item.no) + '"><span class="item-title-span4">制度文号 </span><span class="item-title-span3">' + escapeHtml(item.no) + '</span></div>' +
      '<div class="text-ellipsis-box reg-meta-upper" title="' + escapeHtml(item.upper) + '"><span class="item-title-span4">上位制度 </span>' + renderUpperLinks(item.upper) + '</div>' +
      '<div class="text-ellipsis-box2" title="' + escapeHtml(item.dept) + '"><span class="item-title-span4">归口部门 </span><span class="item-title-span3">' + escapeHtml(item.dept) + '</span></div>' +
      '<div class="reg-meta-ops">' +
      regActionBtn('comparison', '差异对比', 'diff', parseBookTitles(item.upper).length ? '' : 'is-disabled') +
      regActionBtn('relation', '关联关系', 'partition') +
      regActionBtn('preview', '文档预览', 'fileSearch') +
      regActionBtn('feedback', '评价反馈') +
      '</div></div></div></div>';
  }

  function updateRegDataSelectedCount(container) {
    var countEl = container.querySelector('.selected-count, .keys-span');
    if (countEl) countEl.textContent = '已选 ' + regDataStore.selected.size;
  }

  function bindRegDataListChecks(container) {
    var master = container.querySelector('#checkAll');
    var rows = Array.from(container.querySelectorAll('.reg-list-body .reg-row'));
    rows.forEach(function (row) {
      var cb = row.querySelector('.chk input[type="checkbox"]');
      if (!cb) return;
      if (cb.dataset.regBound === '1') return;
      cb.dataset.regBound = '1';
      cb.addEventListener('change', function () {
        var id = row.getAttribute('data-reg-id');
        if (!id) return;
        if (cb.checked) regDataStore.selected.add(id);
        else regDataStore.selected.delete(id);
        updateRegDataSelectedCount(container);
        syncRegDataMasterState(container, master, rows);
      });
    });
    if (master && master.dataset.regBound !== '1') {
      master.dataset.regBound = '1';
      master.addEventListener('change', function () {
        rows.forEach(function (row) {
          var cb = row.querySelector('.chk input[type="checkbox"]');
          var id = row.getAttribute('data-reg-id');
          if (!cb || !id) return;
          cb.checked = master.checked;
          if (master.checked) regDataStore.selected.add(id);
          else regDataStore.selected.delete(id);
        });
        updateRegDataSelectedCount(container);
        master.indeterminate = false;
      });
    }
    syncRegDataMasterState(container, master, rows);
  }

  function syncRegDataMasterState(container, master, rows) {
    if (!master) return;
    rows = rows || Array.from(container.querySelectorAll('.reg-list-body .reg-row'));
    var checkedCount = rows.filter(function (row) {
      return row.querySelector('.chk input[type="checkbox"]')?.checked;
    }).length;
    master.checked = rows.length > 0 && checkedCount === rows.length;
    master.indeterminate = checkedCount > 0 && checkedCount < rows.length;
  }

  function renderRegDataList() {
    var container = getRegListContainer();
    if (!container) return;
    var body = container.querySelector('.reg-list-body');
    var footer = container.querySelector('.my-footer');
    if (!body || !footer) return;

    var pageSize = parseInt(footer.getAttribute('data-page-size') || '30', 10);
    var page = parseInt(footer.getAttribute('data-page') || '1', 10);
    var displayTotal = parseInt(footer.getAttribute('data-display-total') || '0', 10);
    var paginationTotal = regDataStore.isFiltered
      ? regDataStore.filtered.length
      : (displayTotal > 0 ? displayTotal : regDataStore.all.length);
    var totalPages = Math.max(1, Math.ceil(paginationTotal / pageSize));
    page = Math.min(Math.max(page, 1), totalPages);
    footer.setAttribute('data-page', String(page));
    footer.dataset.filteredMode = regDataStore.isFiltered ? '1' : '0';

    var start = (page - 1) * pageSize;
    var slice = regDataStore.filtered.slice(start, start + pageSize);
    body.innerHTML = slice.length ? slice.map(renderRegDataRow).join('') : '<div class="empty-state">暂无数据</div>';
    renderPagePaginationBar(footer, paginationTotal, page, pageSize);
    bindRegDataListChecks(container);
    updateRegDataSelectedCount(container);
  }

  function syncRegDataFilters(main) {
    var filters = collectAllFilters(main);
    regDataStore.isFiltered = filters.length > 0;
    regDataStore.filtered = !filters.length
      ? regDataStore.all.slice()
      : regDataStore.all.filter(function (item) {
        var text = regItemSearchText(item);
        return filters.every(function (f) { return text.indexOf(f.value) >= 0; });
      });
    var container = getRegListContainer();
    if (container) {
      var footer = container.querySelector('.my-footer');
      if (footer) footer.setAttribute('data-page', '1');
      renderRegDataList();
    }
  }

  function resetRegDataFilters() {
    regDataStore.filtered = regDataStore.all.slice();
    regDataStore.isFiltered = false;
    regDataStore.selected.clear();
    var container = getRegListContainer();
    if (!container) return;
    var footer = container.querySelector('.my-footer');
    if (footer) {
      footer.setAttribute('data-page', '1');
      footer.dataset.filteredMode = '0';
    }
    renderRegDataList();
  }

  function initRegDataList() {
    if (!isRegDataListMode()) return;
    regDataStore.all = window.REG_SEARCH_DATA.slice();
    regDataStore.filtered = regDataStore.all.slice();
    regDataStore.selected.clear();
    regDataStore.isFiltered = false;
    renderRegDataList();
  }

  var tableDataStore = {};

  function getVirtualTable(table) {
    if (!table || !table.dataset.virtualKey) return null;
    var key = table.dataset.virtualKey;
    if (!window.PAGE_TABLE_DATA || !window.PAGE_TABLE_DATA[key]) return null;
    return { key: key, pack: window.PAGE_TABLE_DATA[key] };
  }

  function initVirtualTables() {
    if (!window.PAGE_TABLE_DATA) return;
    document.querySelectorAll('.data-table[data-virtual-key]').forEach(function (table) {
      var info = getVirtualTable(table);
      if (!info) return;
      var key = info.key;
      var pack = info.pack;
      tableDataStore[key] = {
        all: (pack.rows || []).map(function (r) {
          return {
            cells: r.cells || r,
            searchable: r.searchable || (r.cells || r).join(' '),
          };
        }),
        filtered: [],
        isFiltered: false,
      };
      tableDataStore[key].filtered = tableDataStore[key].all.slice();
      var scope = table.closest('.pro_table');
      var footer = scope && scope.querySelector('.my-footer');
      if (footer) {
        var total = pack.total || tableDataStore[key].all.length;
        footer.setAttribute('data-display-total', String(total));
        footer.setAttribute('data-total', String(total));
        footer.dataset.baseTotal = String(total);
      }
      renderVirtualTable(key, table);
    });
  }

  function renderVirtualTable(key, table) {
    var store = tableDataStore[key];
    if (!store || !table) return;
    var scope = table.closest('.pro_table, main');
    var footer = scope && scope.querySelector('.my-footer');
    if (!footer) return;

    var pageSize = parseInt(footer.getAttribute('data-page-size') || '30', 10);
    var page = parseInt(footer.getAttribute('data-page') || '1', 10);
    var displayTotal = parseInt(footer.getAttribute('data-display-total') || '0', 10);
    var paginationTotal = store.isFiltered
      ? store.filtered.length
      : (displayTotal > 0 ? displayTotal : store.all.length);
    var totalPages = Math.max(1, Math.ceil(paginationTotal / pageSize));
    page = Math.min(Math.max(page, 1), totalPages);
    footer.setAttribute('data-page', String(page));

    var start = (page - 1) * pageSize;
    var slice = store.filtered.slice(start, start + pageSize);
    var tbody = table.querySelector('tbody');
    var colCount = table.querySelectorAll('thead th').length || 1;
    var withCheck = !!table.querySelector('thead .col-check');

    if (!slice.length) {
      tbody.innerHTML = '<tr><td colspan="' + colCount + '"><div class="empty-state">暂无数据</div></td></tr>';
    } else {
      tbody.innerHTML = slice.map(function (row) {
        var cells = row.cells.slice();
        if (key === 'feedback' && cells.length) {
          var actionIndex = cells.length - 1;
          cells[actionIndex] = '<div class="feedback-main-actions">' +
            '<a href="#" class="action-link" data-action="view-feedback">查看评价详情</a>' +
            '<a href="#" class="action-link" data-action="score-feedback">评价评分</a>' +
            '</div>';
        }
        var tds = withCheck
          ? ['<td class="col-check"><input type="checkbox"></td>'].concat(cells.map(function (c) { return '<td>' + c + '</td>'; }))
          : cells.map(function (c) { return '<td>' + c + '</td>'; });
        return '<tr>' + tds.join('') + '</tr>';
      }).join('');
    }

    table.dataset.pageInited = '1';
    renderPagePaginationBar(footer, paginationTotal, page, pageSize);
    initTableCheckAll();
  }

  function syncVirtualTableFilters(main) {
    var table = main && main.querySelector('.data-table[data-virtual-key]');
    if (!table) return false;
    var key = table.dataset.virtualKey;
    var store = tableDataStore[key];
    if (!store) return false;
    var filters = collectAllFilters(main);
    store.isFiltered = filters.length > 0;
    store.filtered = !filters.length
      ? store.all.slice()
      : store.all.filter(function (row) {
        var text = normalizeText(row.searchable || row.cells.join(' '));
        return filters.every(function (f) { return text.indexOf(f.value) >= 0; });
      });
    var footer = main.querySelector('.my-footer');
    if (footer) {
      footer.dataset.filteredMode = store.isFiltered ? '1' : '0';
      footer.setAttribute('data-page', '1');
    }
    renderVirtualTable(key, table);
    return true;
  }

  function resetVirtualTableFilters(main) {
    var table = main && main.querySelector('.data-table[data-virtual-key]');
    if (!table) return false;
    var key = table.dataset.virtualKey;
    var store = tableDataStore[key];
    if (!store) return false;
    store.filtered = store.all.slice();
    store.isFiltered = false;
    var footer = main.querySelector('.my-footer');
    if (footer) {
      footer.dataset.filteredMode = '0';
      footer.setAttribute('data-page', '1');
      var displayTotal = parseInt(footer.getAttribute('data-display-total') || footer.dataset.baseTotal || '0', 10);
      if (displayTotal > 0) footer.setAttribute('data-total', String(displayTotal));
    }
    renderVirtualTable(key, table);
    return true;
  }

  function formatDownloadStamp() {
    var d = new Date();
    return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0')
      + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0');
  }

  function simulateFileDownload(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function applyFooterPagination(footer) {
    if (footer.closest('[data-reg-list]') && isRegDataListMode()) {
      renderRegDataList();
      return;
    }
    var table = footer.closest('.pro_table, main')?.querySelector('.data-table[data-virtual-key]');
    if (table && tableDataStore[table.dataset.virtualKey]) {
      renderVirtualTable(table.dataset.virtualKey, table);
      return;
    }
    applyPaginationState(footer);
  }

  function ensureModal() {
    var modal = document.getElementById('appModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'appModal';
    modal.className = 'app-modal';
    modal.innerHTML = '<div class="app-modal-mask"></div><div class="app-modal-wrap"><div class="app-modal-hd"><span class="app-modal-title"></span><button type="button" class="app-modal-close">×</button></div><div class="app-modal-bd"></div><div class="app-modal-ft"></div></div>';
    document.body.appendChild(modal);
    modal.querySelector('.app-modal-mask').addEventListener('click', closeModal);
    modal.querySelector('.app-modal-close').addEventListener('click', closeModal);
    return modal;
  }

  function openModal(title, bodyHtml, footerHtml, onOk, options) {
    options = options || {};
    var modal = ensureModal();
    var wrap = modal.querySelector('.app-modal-wrap');
    wrap.className = 'app-modal-wrap';
    if (options.size) wrap.classList.add('is-modal-' + options.size);
    if (options.detailLayout) wrap.classList.add('is-modal-detail');
    if (options.confirm) wrap.classList.add('is-modal-confirm');
    modal.classList.toggle('is-fullscreen-modal', options.size === 'fullscreen');
    var hd = modal.querySelector('.app-modal-hd');
    hd.hidden = !!options.confirm;
    modal.querySelector('.app-modal-title').textContent = title;
    modal.querySelector('.app-modal-bd').innerHTML = bodyHtml;
    var ft = modal.querySelector('.app-modal-ft');
    if (options.hideFooter) {
      ft.innerHTML = '';
      ft.style.display = 'none';
    } else {
      ft.style.display = '';
      ft.innerHTML = footerHtml || '<button type="button" class="btn btn-primary app-modal-ok">确定</button>';
    }
    modal._onOk = onOk || null;
    modal._silentOk = !!options.silentOk;
    modal.hidden = false;
    modal.querySelectorAll('.app-modal-ft .btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.classList.contains('app-modal-ok')) {
          if (typeof modal._onOk === 'function') {
            var ok = modal._onOk();
            if (ok === false) return;
          }
          closeModal();
          if (!modal._silentOk) toast('操作成功（演示）');
        } else {
          closeModal();
        }
      });
    });
    if (options.bindForm !== false) {
      if (options.afterOpen) {
        setTimeout(function () {
          bindModalFormControls(modal);
          options.afterOpen(modal);
        }, 0);
      } else {
        setTimeout(function () { bindModalFormControls(modal); }, 0);
      }
    } else if (options.afterOpen) {
      setTimeout(function () { options.afterOpen(modal); }, 0);
    }
  }

  function renderOrgTreeNode(node, depth) {
    depth = depth || 1;
    var hasChildren = !!(node.children && node.children.length);
    var expanded = hasChildren && depth <= 2;
    var indent = (depth - 1) * 24;
    var toggleBtn = hasChildren
      ? '<button type="button" class="org-tree-toggle' + (expanded ? ' open' : '') + '" aria-label="展开"></button>'
      : '<span class="org-tree-toggle-spacer" aria-hidden="true"></span>';
    var selectAllBtn = node.selectAll
      ? '<button type="button" class="org-tree-select-all" data-action="org-select-all">全选</button>'
      : '';
    var labelPart = node.checkbox
      ? '<label class="org-node"><input type="checkbox" value="' + escapeAttr(node.title) + '"><span class="org-node-text">' + node.title + '</span></label>'
      : '<span class="org-tree-node-label">' + node.title + '</span>';
    var childrenHtml = hasChildren
      ? '<div class="org-tree-node-children"' + (expanded ? '' : ' hidden') + '>' +
        node.children.map(function (child) { return renderOrgTreeNode(child, depth + 1); }).join('') +
        '</div>'
      : '';
    return '<div class="org-tree-node" data-depth="' + depth + '">' +
      '<div class="org-tree-node-head" style="padding-left:' + indent + 'px">' +
      toggleBtn + labelPart + selectAllBtn +
      '</div>' + childrenHtml + '</div>';
  }

  function setOrgNodeVisibility(nodeEl, keyword) {
    var head = nodeEl.querySelector(':scope > .org-tree-node-head');
    var childrenEl = nodeEl.querySelector(':scope > .org-tree-node-children');
    var childNodes = childrenEl
      ? Array.from(childrenEl.children).filter(function (c) { return c.classList.contains('org-tree-node'); })
      : [];
    var childAny = false;
    childNodes.forEach(function (c) {
      if (setOrgNodeVisibility(c, keyword)) childAny = true;
    });
    var headText = normalizeText((head?.textContent || '').replace(/全选/g, ''));
    var selfMatch = !keyword || headText.indexOf(keyword) >= 0;
    var show = !keyword || selfMatch || childAny;
    nodeEl.style.display = show ? '' : 'none';
    if (keyword && show && childrenEl) {
      childrenEl.hidden = false;
      var toggle = head?.querySelector('.org-tree-toggle');
      if (toggle) toggle.classList.add('open');
    }
    return show;
  }

  function toggleOrgTreeBranch(modal, toggleEl) {
    if (!modal || !toggleEl || toggleEl.classList.contains('noop')) return;
    if (toggleEl.closest('.org-tree-root-row')) {
      var rootChildren = modal.querySelector('.org-tree-root-children');
      if (!rootChildren) return;
      rootChildren.hidden = !rootChildren.hidden;
      toggleEl.classList.toggle('open', !rootChildren.hidden);
      return;
    }
    var branch = toggleEl.closest('.org-tree-node');
    var body = branch?.querySelector(':scope > .org-tree-node-children');
    if (!body) return;
    body.hidden = !body.hidden;
    toggleEl.classList.toggle('open', !body.hidden);
  }

  function bindOrgPickerModal(modal, options) {
    options = options || {};
    if (!modal) return;

    if (modal._orgPickerClick) {
      modal.removeEventListener('click', modal._orgPickerClick);
    }
    modal._orgPickerClick = function (e) {
      var selectAll = e.target.closest('[data-action="org-select-all"]');
      if (selectAll) {
        e.preventDefault();
        var branch = selectAll.closest('.org-tree-node');
        branch?.querySelectorAll('.org-node input[type="checkbox"]').forEach(function (chk) {
          chk.checked = true;
        });
        return;
      }
      var toggle = e.target.closest('.org-tree-toggle');
      if (toggle) {
        e.preventDefault();
        e.stopPropagation();
        toggleOrgTreeBranch(modal, toggle);
        return;
      }
      var head = e.target.closest('.org-tree-node-head, .org-tree-root-row');
      if (head && !e.target.closest('.org-node input, .org-tree-select-all, .org-tree-toggle, .org-tree-toggle-spacer')) {
        var headToggle = head.querySelector('.org-tree-toggle');
        if (headToggle) {
          e.preventDefault();
          toggleOrgTreeBranch(modal, headToggle);
        }
      }
    };
    modal.addEventListener('click', modal._orgPickerClick);

    modal.querySelectorAll('.org-node input[type="checkbox"]').forEach(function (chk) {
      if (chk.dataset.orgSingleBound === '1') return;
      if (options.single === false) return;
      chk.dataset.orgSingleBound = '1';
      chk.addEventListener('change', function () {
        if (!chk.checked) return;
        modal.querySelectorAll('.org-node input[type="checkbox"]').forEach(function (other) {
          if (other !== chk) other.checked = false;
        });
      });
    });
  }

  function buildOrgPickerTreeHtml(tree) {
    tree = tree || getOrgTree();
    var rootChildren = (tree.children || []).map(function (child) {
      return renderOrgTreeNode(child, 1);
    }).join('');
    return '<div class="org-picker">' +
      '<div class="org-picker-tree org-picker-tree-panel">' +
      '<div class="org-tree-root-row">' +
      '<button type="button" class="org-tree-toggle open" aria-label="展开"></button>' +
      '<span class="org-tree-root-label">' + (tree.root || '西南油气田公司') + '</span></div>' +
      '<div class="org-tree-root-children">' + rootChildren + '</div></div></div>';
  }

  function closeModal() {
    var modal = document.getElementById('appModal');
    if (modal) {
      var bd = modal.querySelector('.app-modal-bd');
      if (bd && bd._orgPickerClick) {
        bd.removeEventListener('click', bd._orgPickerClick);
        bd._orgPickerClick = null;
      }
      if (modal._relationResize) {
        window.removeEventListener('resize', modal._relationResize);
        modal._relationResize = null;
      }
      modal.hidden = true;
      modal._onOk = null;
      var wrap = modal.querySelector('.app-modal-wrap');
      if (wrap) wrap.className = 'app-modal-wrap';
      var ft = modal.querySelector('.app-modal-ft');
      if (ft) ft.style.display = '';
      modal.classList.remove('is-fullscreen-modal');
    }
    closeSubModal();
    closeSubModal2();
  }

  function ensureModalSub2() {
    var modal = document.getElementById('appModalSub2');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'appModalSub2';
    modal.className = 'app-modal app-modal-sub app-modal-sub2';
    modal.hidden = true;
    modal.innerHTML = '<div class="app-modal-mask"></div><div class="app-modal-wrap"><div class="app-modal-hd"><span class="app-modal-title"></span><button type="button" class="app-modal-close">×</button></div><div class="app-modal-bd"></div><div class="app-modal-ft"></div></div>';
    document.body.appendChild(modal);
    modal.querySelector('.app-modal-mask').addEventListener('click', closeSubModal2);
    modal.querySelector('.app-modal-close').addEventListener('click', closeSubModal2);
    return modal;
  }

  function closeSubModal2() {
    var modal = document.getElementById('appModalSub2');
    if (!modal) return;
    var bd = modal.querySelector('.app-modal-bd');
    if (bd && bd._orgPickerClick) {
      bd.removeEventListener('click', bd._orgPickerClick);
      bd._orgPickerClick = null;
    }
    modal.hidden = true;
    modal._onOk = null;
    delete modal.dataset.orgPickerBound;
    var wrap = modal.querySelector('.app-modal-wrap');
    if (wrap) wrap.className = 'app-modal-wrap';
  }

  function openSubModal2(title, bodyHtml, footerHtml, onOk, options) {
    options = options || {};
    var modal = ensureModalSub2();
    var wrap = modal.querySelector('.app-modal-wrap');
    wrap.className = 'app-modal-wrap';
    if (options.size) wrap.classList.add('is-modal-' + options.size);
    modal.querySelector('.app-modal-title').textContent = title;
    modal.querySelector('.app-modal-bd').innerHTML = bodyHtml;
    var ft = modal.querySelector('.app-modal-ft');
    if (options.noFooter) {
      ft.style.display = 'none';
      ft.innerHTML = '';
    } else {
      ft.style.display = '';
      ft.innerHTML = footerHtml || modalFooterCancelOk();
    }
    modal._onOk = onOk || null;
    modal.hidden = false;
    modal.querySelectorAll('.app-modal-ft .btn').forEach(function (btn) {
      btn.onclick = function () {
        if (btn.classList.contains('app-modal-ok')) {
          if (typeof modal._onOk === 'function') {
            var ok = modal._onOk();
            if (ok === false) return;
          }
          closeSubModal2();
        } else {
          closeSubModal2();
        }
      };
    });
    if (options.afterOpen) setTimeout(function () { options.afterOpen(modal); }, 0);
  }

  function refreshNestedPickerParentAfterDeptChange() {
    var parentSub = document.getElementById('appModalSub');
    if (!parentSub) return;
    if (parentSub.querySelector('.person-picker-mode')) {
      parentSub._filteredPersonRows = filterPersonPickerRows(parentSub);
      var personFooter = parentSub.querySelector('.person-picker-footer');
      if (personFooter) personFooter.setAttribute('data-page', '1');
      renderPersonPickerTable(parentSub);
      return;
    }
    var lookupRoot = parentSub.querySelector('.app-modal-bd') || parentSub;
    if (lookupRoot.querySelector('.institution-picker-mode')) {
      lookupRoot._filteredRows = filterLookupTableRows(lookupRoot);
      lookupRoot.querySelector('.lookup-table-footer')?.setAttribute('data-page', '1');
      renderLookupTablePicker(lookupRoot);
    }
  }

  function refreshPersonPickerAfterDeptChange() {
    refreshNestedPickerParentAfterDeptChange();
  }

  function ensureModalSub() {
    var modal = document.getElementById('appModalSub');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'appModalSub';
    modal.className = 'app-modal app-modal-sub';
    modal.hidden = true;
    modal.innerHTML = '<div class="app-modal-mask"></div><div class="app-modal-wrap"><div class="app-modal-hd"><span class="app-modal-title"></span><button type="button" class="app-modal-close">×</button></div><div class="app-modal-bd"></div><div class="app-modal-ft"></div></div>';
    document.body.appendChild(modal);
    modal.querySelector('.app-modal-mask').addEventListener('click', closeSubModal);
    modal.querySelector('.app-modal-close').addEventListener('click', closeSubModal);
    return modal;
  }

  function closeSubModal() {
    closeSubModal2();
    var modal = document.getElementById('appModalSub');
    if (!modal) return;
    if (typeof modal._onDismiss === 'function') {
      modal._onDismiss();
      delete modal._onDismiss;
    }
    var bd = modal.querySelector('.app-modal-bd');
    if (bd && bd._orgPickerClick) {
      bd.removeEventListener('click', bd._orgPickerClick);
      bd._orgPickerClick = null;
    }
    modal.hidden = true;
    modal._onOk = null;
    modal._selectedName = '';
    modal._selectedPerson = null;
    delete modal._flowSubmitReviewMode;
    delete modal._flowAnalysisStaffMode;
    delete modal._selectedPersons;
    modal.classList.remove('is-right-panel');
    modal.classList.remove('is-center-compact');
    delete modal.dataset.lookupPageBound;
    delete modal.dataset.orgPickerBound;
    var wrap = modal.querySelector('.app-modal-wrap');
    if (wrap) wrap.className = 'app-modal-wrap';
  }

  function openSubModal(title, bodyHtml, footerHtml, onOk, options) {
    options = options || {};
    closeSubModal2();
    var modal = ensureModalSub();
    var wrap = modal.querySelector('.app-modal-wrap');
    wrap.className = 'app-modal-wrap';
    if (options.size) wrap.classList.add('is-modal-' + options.size);
    modal.querySelector('.app-modal-title').textContent = title;
    modal.querySelector('.app-modal-bd').innerHTML = bodyHtml;
    var ft = modal.querySelector('.app-modal-ft');
    if (options.noFooter) {
      ft.style.display = 'none';
      ft.innerHTML = '';
    } else {
      ft.style.display = '';
      ft.innerHTML = footerHtml || modalFooterCancelOk();
    }
    modal._onOk = onOk || null;
    modal._onDismiss = options.onDismiss || null;
    modal.hidden = false;
    modal.querySelectorAll('.app-modal-ft .btn').forEach(function (btn) {
      btn.onclick = function () {
        if (btn.classList.contains('app-modal-ok')) {
          if (typeof modal._onOk === 'function') {
            var ok = modal._onOk();
            if (ok === false) return;
          }
          delete modal._onDismiss;
          closeSubModal();
        } else {
          closeSubModal();
        }
      };
    });
    if (options.afterOpen) setTimeout(function () { options.afterOpen(modal); }, 0);
  }

  function getRegTitle(el) {
    var regRow = el.closest('.reg-row');
    if (regRow) return regRow.querySelector('.table-item-title')?.textContent.trim() || '';
    var tr = el.closest('tr');
    if (tr && tr.cells[1]) return tr.cells[1].textContent.trim();
    return rowText(el).split(' | ')[0] || '';
  }

  function escapeAttr(value) {
    return String(value || '').replace(/"/g, '&quot;');
  }

  function detailFilesHtml(labels) {
    labels = labels || ['制度文件', '制度附件', '废止文件'];
    return '<div class="detail-files">' + labels.map(function (label) {
      return '<div class="detail-file-row"><div class="detail-file-label">' + label + '</div><div class="detail-file-empty">暂无文件</div></div>';
    }).join('') + '</div>';
  }

  var ICON_FILE_DOC = '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M854.6 288.6L639.4 73.4c-6-6-14.1-9.4-22.6-9.4H192c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V311.3c0-8.5-3.4-16.7-9.4-22.7zM790.2 326H602V137.8L790.2 326zm1.8 562H232V136h302v216a42 42 0 0042 42h216v494z"></path></svg>';
  var ICON_PREVIEW_DETAIL = '<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M942.2 486.2C847.4 286.5 704.1 186 512 186c-192.2 0-335.4 100.5-430.2 300.3a60.3 60.3 0 000 51.5C176.6 737.5 319.9 838 512 838c192.2 0 335.4-100.5 430.2-300.3 7.7-16.2 7.7-35 0-51.5zM512 766c-161.3 0-279.4-81.8-362.7-254C232.6 339.8 350.7 258 512 258c161.3 0 279.4 81.8 362.7 254C791.5 684.2 673.4 766 512 766zm-4-430c-97.2 0-176 78.8-176 176s78.8 176 176 176 176-78.8 176-176-78.8-176-176-176zm0 288c-61.9 0-112-50.1-112-112s50.1-112 112-112 112 50.1 112 112-50.1 112-112 112z"></path></svg>';

  function detailFileActionBtn(action, label, iconSvg) {
    return '<button type="button" class="detail-file-btn" data-action="' + action + '">' +
      '<span class="detail-file-btn-icon" aria-hidden="true">' + iconSvg + '</span><span>' + label + '</span></button>';
  }

  function detailFileRowHtml(label, fileName) {
    var valueHtml = fileName
      ? '<div class="detail-file-card">' +
        '<span class="detail-file-icon" aria-hidden="true">' + ICON_FILE_DOC + '</span>' +
        '<span class="detail-file-name" title="' + escapeAttr(fileName) + '">' + escapeHtml(fileName) + '</span>' +
        '<div class="detail-file-actions">' +
        detailFileActionBtn('detail-file-preview', '预览', ICON_PREVIEW_DETAIL) +
        detailFileActionBtn('detail-file-download', '下载', ICON_DOWNLOAD) +
        '</div></div>'
      : '<div class="detail-file-empty">暂无文件</div>';
    return '<div class="detail-file-row"><div class="detail-file-label">' + label + '</div><div class="detail-file-value">' + valueHtml + '</div></div>';
  }

  function buildGreaterInstitutionFileName(name) {
    var clean = String(name || '').replace(/^《|》$/g, '').trim();
    if (!clean) return '';
    if (/规章制度管理办法/.test(clean)) {
      return '中国石油天然气集团有限公司关于印发《规章制度管理办法》的通知';
    }
    return '中国石油天然气集团有限公司关于印发《' + clean + '》的通知';
  }

  function greaterDetailFilesHtml(cells) {
    var hasCheck = cells.length >= 5;
    var nameIdx = hasCheck ? 1 : 0;
    var statusIdx = hasCheck ? 3 : 2;
    var instName = cells[nameIdx] || '';
    var isValid = (cells[statusIdx] || '') === '有效';
    var mainFile = isValid ? buildGreaterInstitutionFileName(instName) : '';
    return '<div class="detail-files detail-files-ref">' +
      detailFileRowHtml('上位制度文件', mainFile) +
      detailFileRowHtml('上位制度附件', '') +
      '</div>';
  }

  function greaterDetailModalOptions() {
    return { hideFooter: true, size: 'xlarge', detailLayout: true, silentOk: true };
  }

  var FEEDBACK_DETAIL_TAGS = [
    '制度宣贯不到位', '流程衔接不清晰', '执行细则不完善', '职责分工不明确',
    '配套制度缺失', '审批环节繁琐', '监管措施不足', '培训覆盖不够', '其他建议',
  ];
  var FEEDBACK_TAG_HISTORY = FEEDBACK_DETAIL_TAGS.slice();

  var FEEDBACK_DETAIL_EVALUATIONS = [
    {
      avatar: '张',
      name: '张三',
      dept: '生产运行部',
      time: '2024-01-18 14:32',
      tags: ['流程衔接不清晰', '审批环节繁琐'],
      score: '86',
      text: '制度设计对“先临时后永久”的用地模式要求较明确，但实际地质评价周期和复垦范围确认周期存在差异，基层经常被动延期。存量土地处置流程中小额事项审批链条偏长，低效资产盘活周期过长。',
    },
    {
      avatar: '李',
      name: '李四',
      dept: '企管法规部',
      time: '2024-01-18 15:47',
      tags: ['职责分工不明确', '培训覆盖不够'],
      score: '82',
      text: '分级负责制度权责划分总体清晰，但执行中临时用地协议层层上报，现场协调效率降低。制度要求设置专兼职岗位，但最低配置标准和培训考核机制还可以进一步细化。',
    },
    {
      avatar: '王',
      name: '王五',
      dept: '气田开发管理部',
      time: '2024-01-18 16:21',
      tags: ['执行细则不完善', '其他建议'],
      score: '90',
      text: '制度对土地全生命周期管理覆盖较全面，合法合规性整体较强。建议补充混合用地场景的管理接口，并对偏远地区前期摸底协调机制给出更具操作性的处理口径。',
    },
  ];

  var FEEDBACK_SCORE_DIMENSIONS = [
    { key: 'completeness', label: '系统完备性', color: '#f59e0b' },
    { key: 'compliance', label: '合法合规性', color: '#ef4444' },
    { key: 'applicability', label: '科学适用性', color: '#6f42c1' },
    { key: 'effectiveness', label: '实施有效性', color: '#14b8a6' },
  ];

  var FEEDBACK_SCORE_RESULTS = [
    {
      name: '张三',
      total: 82,
      scores: { completeness: 21, compliance: 20, applicability: 20, effectiveness: 21 },
      notes: [
        '制度覆盖了制度的关键环节，但未提及混合用地等缺失接口。',
        '指出以政府文件地方政策体系下监管不足，整体合法合规性评价较准确。',
        '对临时用地模式与实际地质评价周期不匹配的判断到位。',
        '基于实践经验指出基层被动延期问题，并提出政策收紧的适应性建议。',
      ],
    },
    {
      name: '李四',
      total: 83,
      scores: { completeness: 21, compliance: 21, applicability: 20, effectiveness: 21 },
      notes: [
        '指出专兼职岗位未明确最低配置标准和培训考核机制。',
        '对权责划分清晰但审批环节过多的分析较全面。',
        '对表土剥离验收与施工衔接不畅的判断到位。',
        '提出培训与考核机制缺失问题，但未给出具体改进路径。',
      ],
    },
    {
      name: '王五',
      total: 84,
      scores: { completeness: 22, compliance: 21, applicability: 20, effectiveness: 21 },
      notes: [
        '指出混合用地管理接口缺失，对全生命周期覆盖完整性的判断明确。',
        '指出第二十二条在偏远地区导致项目延误，但未引用具体法规。',
        '对存量土地巡查频率未考虑地形复杂区域的判断到位。',
        '提出可操作性提升建议，但部分措施仍需细化。',
      ],
    },
  ];

  var FEEDBACK_SCORE_SUGGESTIONS = [
    '优化“先临时后永久”用地模式的时限要求',
    '简化存量土地处置审批流程',
    '增加混合用地管理接口',
    '明确专兼职岗位配置标准与培训考核机制',
    '完善表土剥离验收与施工衔接流程',
    '引入新技术手段优化存量土地巡查',
  ];

  function feedbackReportStorageKey(regName) {
    return 'feedback_score_reports_v1_' + encodeURIComponent(regName || 'default');
  }

  function feedbackFormatDateTime(value) {
    var d = value ? new Date(value) : new Date();
    if (Number.isNaN(d.getTime())) d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') +
      ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function feedbackCreateReport(regName) {
    var createdAt = new Date().toISOString();
    return {
      id: 'report-' + Date.now(),
      title: '评分报告_' + feedbackFormatDateTime(createdAt),
      regName: regName || '被评价制度',
      createdAt: createdAt,
      source: 'AI 自动评分',
      overallScore: 83,
      level: '良好',
      dimensions: { completeness: 21.3, compliance: 20.7, applicability: 20.0, effectiveness: 21.0 },
      results: FEEDBACK_SCORE_RESULTS.map(function (item, index) {
        return {
          name: item.name,
          total: item.total,
          scores: item.scores,
          notes: item.notes,
          evaluation: FEEDBACK_DETAIL_EVALUATIONS[index] || {},
        };
      }),
      suggestions: FEEDBACK_SCORE_SUGGESTIONS.slice(),
    };
  }

  function feedbackGetReports(regName) {
    try {
      var raw = localStorage.getItem(feedbackReportStorageKey(regName));
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function feedbackSaveReport(report) {
    var list = feedbackGetReports(report.regName);
    list.unshift(report);
    localStorage.setItem(feedbackReportStorageKey(report.regName), JSON.stringify(list.slice(0, 20)));
  }

  function feedbackReportExportHtml(report) {
    var dimensions = report.dimensions || {};
    var dimRows = FEEDBACK_SCORE_DIMENSIONS.map(function (dim) {
      return '<tr><th>' + dim.label + '</th><td>' + (dimensions[dim.key] || '') + '/25</td></tr>';
    }).join('');
    var resultRows = (report.results || []).map(function (item, index) {
      return '<h3>评价' + (index + 1) + '（' + escapeHtml(item.name) + '） - ' + item.total + '分</h3>' +
        '<ul>' + item.notes.map(function (note, noteIndex) {
          var dim = FEEDBACK_SCORE_DIMENSIONS[noteIndex];
          var value = item.scores[dim.key] || 0;
          return '<li><strong>' + dim.label + '（' + value + '/25）</strong>：' + escapeHtml(note) + '</li>';
        }).join('') + '</ul>';
    }).join('');
    var suggestions = (report.suggestions || []).map(function (text, index) {
      return '<li>' + (index + 1) + '. ' + escapeHtml(text) + '</li>';
    }).join('');
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + escapeHtml(report.title) + '</title>' +
      '<style>body{font-family:Microsoft YaHei,Arial,sans-serif;padding:24px;line-height:1.7;color:#222}h1{font-size:22px}h2{font-size:18px;margin-top:24px}table{border-collapse:collapse;width:100%;margin:12px 0}th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#f5f7fa;width:160px}</style></head><body>' +
      '<h1>' + escapeHtml(report.title) + '</h1><p>制度名称：' + escapeHtml(report.regName) + '</p><p>生成时间：' + feedbackFormatDateTime(report.createdAt) + '</p><p>来源：' + escapeHtml(report.source) + '</p>' +
      '<h2>整体评分</h2><table><tr><th>总分</th><td>' + report.overallScore + '/100</td></tr><tr><th>等级</th><td>' + escapeHtml(report.level) + '</td></tr>' + dimRows + '</table>' +
      '<h2>评价评分明细</h2>' + resultRows + '<h2>综合改进建议</h2><ol>' + suggestions + '</ol></body></html>';
  }

  function feedbackExportReport(report) {
    if (!report) {
      toast('暂无可导出的评分报告');
      return;
    }
    simulateFileDownload(report.title + '.doc', feedbackReportExportHtml(report), 'application/msword');
    toast('DOC报告导出已开始');
  }

  function feedbackEvaluationSummary(item) {
    var tagLead = item.tags && item.tags.length ? item.tags.slice(0, 2).join('、') + '：' : '';
    return tagLead + String(item.text || '').slice(0, 76) + (String(item.text || '').length > 76 ? '...' : '');
  }

  function feedbackEvalTagsHtml(tags, extraClass) {
    return '<div class="feedback-eval-tags' + (extraClass ? ' ' + extraClass : '') + '">' +
      (tags || []).map(function (tag) {
        return '<span class="feedback-eval-tag">' + escapeHtml(tag) + '</span>';
      }).join('') +
      '</div>';
  }

  function feedbackTagEditModalHtml(item) {
    var selectedTags = (item.tags || []).map(function (tag) {
      return '<button type="button" class="feedback-tag-edit-chip is-selected" data-tag="' + escapeAttr(tag) + '">' + escapeHtml(tag) + '<span>×</span></button>';
    }).join('');
    var historyTags = FEEDBACK_TAG_HISTORY.map(function (tag) {
      var selected = (item.tags || []).indexOf(tag) >= 0;
      return '<button type="button" class="feedback-tag-edit-chip' + (selected ? ' is-disabled' : '') + '" data-tag="' + escapeAttr(tag) + '">' + escapeHtml(tag) + '</button>';
    }).join('');
    return '<div class="feedback-tag-editor">' +
      '<input class="form-input feedback-tag-input" data-feedback-tag-input placeholder="请输入标签，按回车创建，单个标签至多10字，至多3个标签">' +
      '<div class="feedback-tag-selected" data-feedback-tag-selected>' + selectedTags + '</div>' +
      '<div class="feedback-tag-history-title">历史使用（保留20个）</div>' +
      '<div class="feedback-tag-history" data-feedback-tag-history>' + historyTags + '</div>' +
      '</div>';
  }

  function feedbackEvaluationSections(item, index) {
    var presets = [
      [
        '制度覆盖临时用地、新增建设用地、存量土地处置等关键业务，但“先临时后永久”的转换条件、复垦范围确认和项目资料交接要求仍需进一步明确。',
        '制度依据总体符合现行管理要求，但部分条款需要结合地方自然资源部门最新监管口径进行动态校核，避免基层执行时出现依据不一致。',
        '临时用地评价周期与实际勘探开发节奏存在差异，三个月评价周期在复杂区块中偏紧，建议按区块条件设置差异化时限。',
        '基层反馈审批链条较长，小额存量土地处置事项流转周期偏长，建议对低风险事项设置授权边界，提升资产盘活效率。',
      ],
      [
        '制度层级和职责框架较清晰，但专兼职岗位配置、培训考核、跨部门协同接口还缺少可直接执行的细化要求。',
        '分级负责原则与现有管理体系基本一致，但临时用地协议层层上报的要求需要进一步明确授权依据和审批责任边界。',
        '岗位职责划分方向合理，但最低配置标准、培训频次和能力评价标准不足，建议补充岗位胜任条件。',
        '现场协调效率受审批层级影响较明显，建议明确常规事项、例外事项和重大事项的分级处理路径。',
      ],
      [
        '制度对土地全生命周期管理覆盖较全面，但混合用地、偏远地区前期摸底、跨专业资料协同等场景还存在接口空白。',
        '合法合规性整体较强，建议持续关注上位制度和地方监管要求变化，建立条款定期复核机制。',
        '制度内容与油气行业业务特点匹配度较高，但偏远地区协调、资料收集和外部手续办理的操作口径仍可进一步细化。',
        '执行效果总体可控，建议增加信息化台账、风险预警和定期复盘机制，提升制度落地的可追踪性。',
      ],
    ];
    var texts = presets[index] || presets[0];
    return FEEDBACK_SCORE_DIMENSIONS.map(function (dim, dimIndex) {
      return {
        label: dim.label,
        text: texts[dimIndex],
      };
    });
  }

  function feedbackEvaluationDetailHtml(item, index) {
    if (!item) return '';
    var sections = feedbackEvaluationSections(item, index).map(function (section) {
      return '<div class="feedback-eval-detail-section">' +
        '<div class="feedback-eval-detail-section-title">' + escapeHtml(section.label) + '</div>' +
        '<div class="feedback-eval-detail-section-text">' + escapeHtml(section.text) + '</div>' +
        '</div>';
    }).join('');
    return '<div class="feedback-eval-detail-meta">' +
      '<span>评价人：' + escapeHtml(item.name) + '</span><span>评价时间：' + escapeHtml(item.time) + '</span><span>所属部门：' + escapeHtml(item.dept) + '</span>' +
      '</div>' +
      '<div class="feedback-eval-detail-tags">' + feedbackEvalTagsHtml(item.tags || '') + '</div>' +
      '<div class="feedback-eval-detail-block"><div class="feedback-eval-detail-block-title">完整评价内容</div><div class="feedback-eval-detail-origin">' + escapeHtml(item.text || '') + '</div></div>' +
      '<div class="feedback-eval-detail-block"><div class="feedback-eval-detail-block-title">分维度内容</div>' + sections + '</div>';
  }

  function feedbackEvaluationRowsHtml() {
    return FEEDBACK_DETAIL_EVALUATIONS.map(function (item, index) {
      return '<tr data-feedback-eval-row="' + index + '">' +
        '<td class="col-index">' + (index + 1) + '</td>' +
        '<td class="col-person"><div class="feedback-eval-person">' + escapeHtml(item.name) + '</div></td>' +
        '<td class="col-time">' + escapeHtml(item.time) + '</td>' +
        '<td class="col-tag-list">' + feedbackEvalTagsHtml(item.tags, 'is-table-tags') + '</td>' +
        '<td class="col-op"><div class="feedback-row-actions"><button type="button" class="btn feedback-eval-view-btn" data-action="view-feedback-eval-detail" data-eval-index="' + index + '">查看评价内容</button><button type="button" class="btn feedback-eval-view-btn" data-action="edit-feedback-tags" data-eval-index="' + index + '">标签编辑</button></div></td>' +
      '</tr>';
    }).join('');
  }

  function feedbackScoreBarsHtml(scores) {
    return FEEDBACK_SCORE_DIMENSIONS.map(function (dim) {
      var value = scores[dim.key] || 0;
      var percent = Math.max(0, Math.min(100, value / 25 * 100));
      return '<div class="feedback-score-dim">' +
        '<div class="feedback-score-dim-label">' + dim.label + '</div>' +
        '<div class="feedback-score-track"><span style="width:' + percent + '%;background:' + dim.color + '"></span></div>' +
        '<div class="feedback-score-dim-value">' + value + '/25</div>' +
        '</div>';
    }).join('');
  }

  function feedbackScoreResultHtml(report) {
    report = report || feedbackCreateReport('被评价制度');
    report.dimensions = report.dimensions || {};
    var resultCards = (report.results || []).map(function (item, index) {
      var notes = item.notes || [];
      var scores = item.scores || {};
      var noteHtml = notes.map(function (note, noteIndex) {
        var dim = FEEDBACK_SCORE_DIMENSIONS[noteIndex];
        var value = scores[dim.key] || 0;
        return '<li><strong>' + dim.label + '（' + value + '/25）</strong>：' + escapeHtml(note) + '</li>';
      }).join('');
      var evaluation = item.evaluation || {};
      var detailTags = (evaluation.tags || []).map(function (tag) {
        return '<span class="feedback-eval-tag">' + escapeHtml(tag) + '</span>';
      }).join('');
      return '<div class="feedback-score-card">' +
        '<div class="feedback-score-card-hd"><div><strong>评价' + (index + 1) + '（' + escapeHtml(item.name) + '）</strong></div><div class="feedback-score-card-actions"><button type="button" class="btn feedback-score-detail-btn" data-action="toggle-score-eval-detail">查看评价详情</button><div class="feedback-score-total">' + item.total + '<span>分</span></div></div></div>' +
        '<div class="feedback-score-eval-detail" hidden><div class="feedback-score-eval-meta"><span>评价时间：' + escapeHtml(evaluation.time || '') + '</span></div><div class="feedback-score-eval-text">' + escapeHtml(evaluation.text || '') + '</div><div class="feedback-eval-tags">' + detailTags + '</div></div>' +
        '<div class="feedback-score-note"><div class="feedback-score-note-title">评分说明</div><ul>' + noteHtml + '</ul></div>' +
        '</div>';
    }).join('');
    var suggestionHtml = (report.suggestions || []).map(function (text, index) {
      return '<div class="feedback-suggestion-item"><span>' + (index + 1) + '</span><div><strong>' + escapeHtml(text) + '</strong><p>结合评价意见补充细化执行口径，并在制度修订时同步完善流程、职责和考核要求。</p></div></div>';
    }).join('');
    return '<div class="feedback-score-result" hidden data-report-id="' + escapeAttr(report.id) + '">' +
      '<div class="feedback-score-list">' +
      '<div class="feedback-overall-card"><div class="feedback-overall-hd"><strong>制度整体评分</strong><span>基于 ' + (report.results || []).length + ' 位评价者综合计算</span></div><div class="feedback-overall-metrics">' +
      '<div class="feedback-overall-metric is-main"><span>总分</span><strong>' + report.overallScore + '</strong><em>满分 100</em></div>' +
      '<div class="feedback-overall-metric"><span>等级</span><strong>' + escapeHtml(report.level) + '</strong></div>' +
      '<div class="feedback-overall-metric"><span>系统完备性</span><strong>' + Number(report.dimensions.completeness || 0).toFixed(1) + '</strong><em>/25</em></div>' +
      '<div class="feedback-overall-metric"><span>合法合规性</span><strong>' + Number(report.dimensions.compliance || 0).toFixed(1) + '</strong><em>/25</em></div>' +
      '<div class="feedback-overall-metric"><span>科学适用性</span><strong>' + Number(report.dimensions.applicability || 0).toFixed(1) + '</strong><em>/25</em></div>' +
      '<div class="feedback-overall-metric"><span>实施有效性</span><strong>' + Number(report.dimensions.effectiveness || 0).toFixed(1) + '</strong><em>/25</em></div>' +
      '</div></div>' +
      '<div class="feedback-suggestion-card"><div class="feedback-score-section-title">综合改进建议</div>' + suggestionHtml + '</div>' +
      '<div class="feedback-score-eval-head"><div class="feedback-score-section-title feedback-score-eval-title">逐条评价评分</div><div class="feedback-score-page-info"></div></div>' +
      '<div class="feedback-score-page-body" data-score-page="1" data-score-page-size="2">' + resultCards + '</div>' +
      '<div class="feedback-score-pagination"></div>' +
      '</div></div>';
  }

  function feedbackHistoryHtml() {
    return '<div class="feedback-history-view" hidden><div class="feedback-history-list"></div></div>';
  }

  function feedbackEvalDetailViewHtml() {
    return '<div class="feedback-eval-detail-view" hidden><div class="feedback-eval-detail-content"></div></div>';
  }

  function feedbackDocumentPreviewHtml(regName) {
    var title = regName || '《XX分公司土地管理实施办法》';
    return '<div class="feedback-doc-panel">' +
      '<div class="feedback-doc-title-row"><div class="feedback-panel-title">被评价制度</div><button type="button" class="feedback-doc-collapse-btn" data-action="toggle-feedback-doc" title="折叠被评价制度">‹</button></div>' +
      '<button type="button" class="feedback-doc-expand-btn" data-action="toggle-feedback-doc" title="展开被评价制度">›</button>' +
      '<div class="feedback-doc-file">' +
      '<span class="feedback-doc-icon">文</span>' +
      '<div class="feedback-doc-meta"><strong>' + escapeHtml(title) + '</strong><span>Word文档 · 123KB · 2025-03-20</span></div>' +
      '</div>' +
      '<div class="feedback-doc-preview">' +
      '<h3>' + escapeHtml(String(title).replace(/[《》]/g, '')) + '</h3>' +
      '<h4>第一章 总则</h4>' +
      '<p>第一条 为加强和规范土地管理，提高土地利用效率，维护企业合法权益，根据国家法律法规以及集团公司有关规定，结合生产经营用地特点，制定本办法。</p>' +
      '<p>第二条 本办法适用于公司机关部门、所属单位以及对外合作项目的土地管理，覆盖规划计划、临时用地、新增建设用地、存量土地、土地复垦和监督评价等活动。</p>' +
      '<h4>第二章 机构与职责</h4>' +
      '<p>归口管理部门负责制度修订、业务流程、运行计划、资料审查和监督考核，相关业务部门按照职责协同提供项目资料、合规意见和现场执行反馈。</p>' +
      '</div>' +
      '</div>';
  }

  function feedbackPageDetailHtml(regName) {
    var tagHtml = FEEDBACK_DETAIL_TAGS.map(function (tag) {
      return '<label class="feedback-multi-option"><input type="checkbox" value="' + escapeAttr(tag) + '"><span>' + escapeHtml(tag) + '</span></label>';
    }).join('');
    return '<div class="feedback-detail-modal" data-reg-name="' + escapeAttr(regName) + '">' +
      '<div class="feedback-detail-layout">' +
      feedbackDocumentPreviewHtml(regName) +
      '<div class="feedback-resize-handle" data-action="resize-feedback-panels" title="拖动调整宽度"></div>' +
      '<div class="feedback-eval-panel">' +
      '<div class="feedback-panel-head"><div class="feedback-panel-title">评价列表（共 ' + FEEDBACK_DETAIL_EVALUATIONS.length + ' 条）</div><div class="feedback-panel-actions">' +
      '<button type="button" class="btn feedback-back-list" hidden>返回评价列表</button>' +
      '<button type="button" class="btn feedback-back-history" hidden>返回历史报告</button>' +
      '<button type="button" class="btn feedback-export-action" hidden>导出报告</button>' +
      '<button type="button" class="btn btn-primary feedback-score-action">开始评分</button>' +
      '</div></div>' +
      '<div class="feedback-list-view">' +
      '<div class="feedback-detail-card feedback-filter-card">' +
      '<div class="feedback-detail-form">' +
      '<div class="feedback-detail-form-top">' +
      '<div class="feedback-detail-fields">' +
      '<div class="feedback-detail-field inline"><label>评价人</label><input class="form-input" data-field="evaluator" placeholder="请输入"></div>' +
      '<div class="feedback-detail-field inline"><label>评价时间</label>' + (window.DateRangePicker ? window.DateRangePicker.html({ width: '226px' }) : '') + '</div>' +
      '<div class="feedback-detail-field inline tags"><label>标签筛选</label>' +
      '<div class="feedback-multi-select" data-feedback-tag-select>' +
      '<button type="button" class="feedback-multi-trigger" data-feedback-tag-trigger><span data-feedback-tag-label>全部标签</span></button>' +
      '<div class="feedback-multi-dropdown" hidden>' + tagHtml + '</div>' +
      '</div></div>' +
      '</div>' +
      '<div class="feedback-detail-form-actions">' +
      '<button type="button" class="btn btn-primary" data-action="fb-detail-search">查询</button>' +
      '<button type="button" class="btn" data-action="fb-detail-reset">重置</button>' +
      '</div></div>' +
      '</div></div>' +
      '<div class="feedback-detail-table-wrap"><table class="data-table feedback-detail-table feedback-eval-table"><thead><tr>' +
      '<th class="col-index">序号</th><th class="col-person">评价人</th>' +
      '<th class="col-time">评价时间</th><th class="col-tag-list">标签分类</th><th class="col-op">操作</th>' +
      '</tr></thead><tbody>' + feedbackEvaluationRowsHtml() + '</tbody></table></div>' +
      '</div>' +
      feedbackEvalDetailViewHtml() +
      '<div class="feedback-score-loading" hidden><div class="feedback-ai-spinner"></div><div class="feedback-ai-loading-text">AI 正在分析评价内容，请稍候...</div></div>' +
      feedbackScoreResultHtml() +
      feedbackHistoryHtml() +
      '</div></div>' +
      '</div></div>';
  }

  function feedbackInlineDetailPageHtml(regName) {
    return '<div class="feedback-inline-page">' +
      feedbackPageDetailHtml(regName) +
      '</div>';
  }

  function setFeedbackBreadcrumb(isScorePage) {
    var breadcrumb = document.querySelector('main > .breadcrumb');
    if (!breadcrumb) return;
    if (isScorePage) {
      breadcrumb.innerHTML = '当前位置：<span>评价反馈</span><span class="sep">&gt;</span><span class="current">评价评分</span>';
    } else {
      breadcrumb.innerHTML = '当前位置：<span class="current">评价反馈</span><span class="sep">&gt;</span>';
    }
  }

  function openFeedbackInlineDetailPage(regName) {
    var pageContent = document.querySelector('main .pageContent');
    if (!pageContent) return false;
    if (!pageContent.dataset.feedbackListHtml) {
      pageContent.dataset.feedbackListHtml = pageContent.innerHTML;
    }
    pageContent.innerHTML = feedbackInlineDetailPageHtml(regName);
    pageContent.classList.add('is-feedback-detail-page');
    bindFeedbackPageDetailModal(pageContent);
    if (window.DateRangePicker) DateRangePicker.init(pageContent);
    return true;
  }

  function openFeedbackInlineScorePage(regName) {
    if (!openFeedbackInlineDetailPage(regName)) return false;
    var pageContent = document.querySelector('main .pageContent');
    pageContent?.classList.add('is-feedback-score-page');
    setFeedbackBreadcrumb(true);
    var scoreBtn = pageContent?.querySelector('.feedback-score-action');
    if (scoreBtn) setTimeout(function () { scoreBtn.click(); }, 0);
    return true;
  }

  function closeFeedbackInlineDetailPage() {
    var pageContent = document.querySelector('main .pageContent');
    if (!pageContent || !pageContent.dataset.feedbackListHtml) return;
    pageContent.innerHTML = pageContent.dataset.feedbackListHtml;
    pageContent.classList.remove('is-feedback-detail-page', 'is-feedback-score-page');
    setFeedbackBreadcrumb(false);
    initVirtualTables();
    if (window.DateRangePicker) DateRangePicker.init(pageContent);
  }

  function cockpitFeedbackDetailHtml(item) {
    var rows = (item.details || []).map(function (d, i) {
      return '<tr data-feedback-row="' + i + '">' +
        '<td class="col-index">' + (i + 1) + '</td>' +
        '<td>' + d.unit + '</td><td>' + d.dept + '</td><td class="col-person">' + d.name + '</td>' +
        '<td><div class="feedback-content-wrap" data-expanded="0">' +
        '<span class="feedback-text clamped">' + d.content + '</span>' +
        '<button type="button" class="dash-link feedback-toggle" data-action="toggle-feedback-text">展开</button>' +
        '</div></td></tr>';
    }).join('');
    if (!rows) {
      rows = '<tr class="feedback-detail-empty-row"><td colspan="5"><div class="empty-state"><div class="empty-icon"></div>暂无数据</div></td></tr>';
    }
    return '<div class="feedback-cockpit-detail" data-reg-name="' + escapeAttr(item.name || '') + '">' +
      '<div class="feedback-detail-table-wrap"><table class="data-table feedback-detail-table">' +
      '<thead><tr><th class="col-index">序号</th><th>归口单位</th><th>归口部门</th><th class="col-person">姓名</th><th>评价内容</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div></div>';
  }

  function cockpitTableModalHtml(title, columns, rows) {
    var head = columns.map(function (col) { return '<th>' + col + '</th>'; }).join('');
    var body = rows.map(function (cells) {
      return '<tr>' + cells.map(function (cell) { return '<td>' + cell + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<div class="cockpit-table-modal"><div class="table-scroll-wrap"><table class="data-table">' +
      '<thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div></div>';
  }

  function getCockpitFeedbackItem(el) {
    var id = el.getAttribute('data-feedback-id');
    if (!id) {
      var row = el.closest('tr[data-feedback-id]');
      id = row?.getAttribute('data-feedback-id');
    }
    var seed = window.COCKPIT_SEED || {};
    return (seed.feedbackPanel || []).find(function (f) { return String(f.id) === String(id); });
  }

  function bindFeedbackPageDetailModal(modal) {
    if (!modal) return;
    var root = modal.querySelector('.feedback-detail-modal');
    if (!root) return;
    var regName = root.getAttribute('data-reg-name') || '被评价制度';
    var currentReport = null;
    function setEvalDetailMode(enabled) {
      root.querySelector('.feedback-detail-layout')?.classList.toggle('is-eval-detail-mode', !!enabled);
    }
    function setDocHiddenMode(enabled) {
      root.querySelector('.feedback-detail-layout')?.classList.toggle('is-doc-hidden-mode', !!enabled);
    }
    function setHeaderState(state, titleText) {
      var title = root.querySelector('.feedback-eval-panel .feedback-panel-title');
      var scoreBtn = root.querySelector('.feedback-score-action');
      var backBtn = root.querySelector('.feedback-back-list');
      var backHistoryBtn = root.querySelector('.feedback-back-history');
      var historyBtn = root.querySelector('.feedback-history-action');
      var exportBtn = root.querySelector('.feedback-export-action');
      if (title) title.textContent = titleText;
      if (backBtn) backBtn.hidden = state === 'list' || state === 'report-from-history';
      if (backHistoryBtn) backHistoryBtn.hidden = state !== 'report-from-history';
      if (historyBtn) historyBtn.hidden = state === 'loading' || state === 'history' || state === 'report-from-history';
      if (exportBtn) exportBtn.hidden = !(state === 'report' || state === 'report-from-history');
      if (scoreBtn) {
        scoreBtn.hidden = state === 'history' || state === 'report-from-history' || state === 'eval-detail';
        scoreBtn.disabled = state === 'loading';
        scoreBtn.textContent = state === 'loading' ? '评分中...' : (state === 'report' ? '重新评分' : '开始评分');
      }
      setEvalDetailMode(state === 'eval-detail');
      setDocHiddenMode(state === 'list' || state === 'history');
    }
    function showOnly(viewClass) {
      ['.feedback-list-view', '.feedback-eval-detail-view', '.feedback-score-loading', '.feedback-score-result', '.feedback-history-view'].forEach(function (selector) {
        var view = root.querySelector(selector);
        if (view) view.hidden = selector !== viewClass;
      });
    }
    function bindScoreCardDetailButtons(scope) {
      (scope || root).querySelectorAll('[data-action="toggle-score-eval-detail"]').forEach(function (btn) {
        if (btn.dataset.bound === '1') return;
        btn.dataset.bound = '1';
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var card = btn.closest('.feedback-score-card');
          var detail = card?.querySelector('.feedback-score-eval-detail');
          if (!detail) return;
          var willOpen = detail.hidden;
          detail.hidden = !willOpen;
          btn.textContent = willOpen ? '收起评价详情' : '查看评价详情';
        });
      });
    }
    function renderScorePagination(scope) {
      var result = scope || root.querySelector('.feedback-score-result');
      if (!result) return;
      var body = result.querySelector('.feedback-score-page-body');
      var pager = result.querySelector('.feedback-score-pagination');
      var info = result.querySelector('.feedback-score-page-info');
      if (!body || !pager) return;
      var cards = Array.from(body.querySelectorAll('.feedback-score-card'));
      var pageSize = parseInt(body.getAttribute('data-score-page-size') || '2', 10);
      var totalPages = Math.max(1, Math.ceil(cards.length / pageSize));
      var page = Math.min(Math.max(parseInt(body.getAttribute('data-score-page') || '1', 10), 1), totalPages);
      body.setAttribute('data-score-page', String(page));
      cards.forEach(function (card, index) {
        card.hidden = index < (page - 1) * pageSize || index >= page * pageSize;
      });
      if (info) info.textContent = '共 ' + cards.length + ' 条，第 ' + page + ' / ' + totalPages + ' 页';
      pager.innerHTML = '<button type="button" class="feedback-score-page-arrow" data-action="score-page-prev"' + (page === 1 ? ' disabled' : '') + '>‹</button>' +
        '<button type="button" class="feedback-score-page-num is-active">' + page + '</button>' +
        '<button type="button" class="feedback-score-page-arrow" data-action="score-page-next"' + (page === totalPages ? ' disabled' : '') + '>›</button>' +
        '<select class="form-select feedback-score-page-size" data-action="score-page-size">' +
        '<option value="2"' + (pageSize === 2 ? ' selected' : '') + '>2 条/页</option>' +
        '<option value="10"' + (pageSize === 10 ? ' selected' : '') + '>10 条/页</option>' +
        '<option value="20"' + (pageSize === 20 ? ' selected' : '') + '>20 条/页</option>' +
        '<option value="30"' + (pageSize === 30 ? ' selected' : '') + '>30 条/页</option>' +
        '</select>' +
        '<span class="feedback-score-jump">跳至</span><input class="form-input feedback-score-page-jump" data-action="score-page-jump" type="number" min="1" max="' + totalPages + '" value="' + page + '"><span class="feedback-score-jump">页</span>';
    }
    function bindScorePagination(scope) {
      var result = scope || root.querySelector('.feedback-score-result');
      if (!result || result.dataset.scorePagerBound === '1') return;
      result.dataset.scorePagerBound = '1';
      result.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-action="score-page-prev"], [data-action="score-page-next"]');
        if (!btn || btn.disabled) return;
        e.preventDefault();
        var body = result.querySelector('.feedback-score-page-body');
        if (!body) return;
        var page = parseInt(body.getAttribute('data-score-page') || '1', 10);
        body.setAttribute('data-score-page', String(page + (btn.getAttribute('data-action') === 'score-page-next' ? 1 : -1)));
        renderScorePagination(result);
        result.querySelector('.feedback-score-eval-head')?.scrollIntoView({ block: 'nearest' });
      });
      result.addEventListener('change', function (e) {
        var sizeEl = e.target.closest('[data-action="score-page-size"]');
        var jumpEl = e.target.closest('[data-action="score-page-jump"]');
        var body = result.querySelector('.feedback-score-page-body');
        if (!body) return;
        if (sizeEl) {
          body.setAttribute('data-score-page-size', sizeEl.value);
          body.setAttribute('data-score-page', '1');
          renderScorePagination(result);
        }
        if (jumpEl) {
          body.setAttribute('data-score-page', jumpEl.value || '1');
          renderScorePagination(result);
        }
      });
    }
    function renderReport(report, fromHistory) {
      currentReport = report;
      var old = root.querySelector('.feedback-score-result');
      if (old) {
        old.outerHTML = feedbackScoreResultHtml(report);
      }
      var scoreResult = root.querySelector('.feedback-score-result');
      bindScoreCardDetailButtons(scoreResult);
      bindScorePagination(scoreResult);
      renderScorePagination(scoreResult);
      showOnly('.feedback-score-result');
      setHeaderState(fromHistory ? 'report-from-history' : 'report', fromHistory ? '历史报告详情' : '评分结果');
    }
    function renderHistoryView() {
      var reports = feedbackGetReports(regName);
      var box = root.querySelector('.feedback-history-list');
      if (!box) return;
      if (!reports.length) {
        box.innerHTML = '<div class="empty-state"><div class="empty-icon"></div>暂无历史评分报告</div>';
      } else {
        box.innerHTML = '<table class="data-table feedback-history-table"><thead><tr><th>报告名称</th><th>生成时间</th><th>来源</th><th>总分</th><th>等级</th><th>操作</th></tr></thead><tbody>' +
          reports.map(function (report) {
            return '<tr data-report-id="' + escapeAttr(report.id) + '"><td>' + escapeHtml(report.title) + '</td><td>' + feedbackFormatDateTime(report.createdAt) + '</td><td>' + escapeHtml(report.source || 'AI 自动评分') + '</td><td>' + report.overallScore + '</td><td>' + escapeHtml(report.level) + '</td><td><a href="#" class="action-link" data-action="view-history-report">查看</a><span class="history-op-sep">|</span><a href="#" class="action-link" data-action="export-history-report">导出</a></td></tr>';
          }).join('') + '</tbody></table>';
      }
      showOnly('.feedback-history-view');
      setHeaderState('history', '历史报告');
    }
    function findHistoryReport(id) {
      return feedbackGetReports(regName).find(function (report) { return String(report.id) === String(id); });
    }
    function normalizeFeedbackTag(value) {
      return String(value || '').trim().slice(0, 10);
    }
    function getVisibleRows() {
      var keyword = (root.querySelector('[data-field="evaluator"]')?.value || '').trim();
      var selectedTags = selectedFeedbackTags();
      return FEEDBACK_DETAIL_EVALUATIONS.filter(function (item) {
        var matchName = !keyword || item.name.indexOf(keyword) >= 0 || item.dept.indexOf(keyword) >= 0;
        var matchTag = !selectedTags.length || selectedTags.every(function (tag) { return item.tags.indexOf(tag) >= 0; });
        return matchName && matchTag;
      });
    }
    function renderEvaluationDetail(index) {
      var item = FEEDBACK_DETAIL_EVALUATIONS[index];
      var box = root.querySelector('.feedback-eval-detail-content');
      if (!item || !box) return;
      box.innerHTML = feedbackEvaluationDetailHtml(item, index);
      showOnly('.feedback-eval-detail-view');
      setHeaderState('eval-detail', '评价详情（' + item.name + '）');
    }
    function renderFeedbackTagEditor(modal, tags) {
      var selectedBox = modal.querySelector('[data-feedback-tag-selected]');
      var historyBox = modal.querySelector('[data-feedback-tag-history]');
      if (selectedBox) {
        selectedBox.innerHTML = tags.map(function (tag) {
          return '<button type="button" class="feedback-tag-edit-chip is-selected" data-tag="' + escapeAttr(tag) + '">' + escapeHtml(tag) + '<span>×</span></button>';
        }).join('');
      }
      if (historyBox) {
        historyBox.querySelectorAll('.feedback-tag-edit-chip').forEach(function (chip) {
          chip.classList.toggle('is-disabled', tags.indexOf(chip.getAttribute('data-tag') || '') >= 0);
        });
      }
    }
    function addFeedbackEditTag(modal, tags, value) {
      var tag = normalizeFeedbackTag(value);
      if (!tag || tags.indexOf(tag) >= 0) return;
      if (tags.length >= 3) {
        toast('最多选择3个标签');
        return;
      }
      tags.push(tag);
      renderFeedbackTagEditor(modal, tags);
    }
    function openFeedbackTagEditor(index) {
      var item = FEEDBACK_DETAIL_EVALUATIONS[index];
      if (!item) return;
      var editTags = (item.tags || []).slice();
      openSubModal2('编辑标签', feedbackTagEditModalHtml(item), modalFooterCancelOk(), function () {
        item.tags = editTags.slice();
        editTags.slice().reverse().forEach(function (tag) {
          FEEDBACK_TAG_HISTORY = [tag].concat(FEEDBACK_TAG_HISTORY.filter(function (historyTag) { return historyTag !== tag; })).slice(0, 20);
        });
        renderRows(getVisibleRows());
        updateTagTriggerLabel();
        return true;
      }, {
        size: 'tag-editor',
        afterOpen: function (tagModal) {
          var input = tagModal.querySelector('[data-feedback-tag-input]');
          input?.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            addFeedbackEditTag(tagModal, editTags, input.value);
            input.value = '';
          });
          tagModal.querySelector('[data-feedback-tag-selected]')?.addEventListener('click', function (e) {
            var chip = e.target.closest('.feedback-tag-edit-chip');
            if (!chip) return;
            var tag = chip.getAttribute('data-tag') || '';
            editTags = editTags.filter(function (itemTag) { return itemTag !== tag; });
            renderFeedbackTagEditor(tagModal, editTags);
          });
          tagModal.querySelector('[data-feedback-tag-history]')?.addEventListener('click', function (e) {
            var chip = e.target.closest('.feedback-tag-edit-chip');
            if (!chip || chip.classList.contains('is-disabled')) return;
            addFeedbackEditTag(tagModal, editTags, chip.getAttribute('data-tag'));
          });
          input?.focus();
        },
      });
    }
    function selectedFeedbackTags() {
      return Array.from(root.querySelectorAll('[data-feedback-tag-select] input[type="checkbox"]:checked')).map(function (chk) {
        return chk.value;
      });
    }
    function updateTagTriggerLabel() {
      var label = root.querySelector('[data-feedback-tag-label]');
      if (!label) return;
      var selected = selectedFeedbackTags();
      if (!selected.length) {
        label.textContent = '全部标签';
      } else if (selected.length === 1) {
        label.textContent = selected[0];
      } else {
        label.textContent = '已选 ' + selected.length + ' 项';
      }
    }
    function closeTagDropdown() {
      var dropdown = root.querySelector('.feedback-multi-dropdown');
      var wrap = root.querySelector('[data-feedback-tag-select]');
      if (dropdown) dropdown.hidden = true;
      if (wrap) wrap.classList.remove('open');
    }
    function renderRows(rows) {
      var tbody = root.querySelector('.feedback-detail-table tbody');
      if (!tbody) return;
      if (!rows.length) {
        tbody.innerHTML = '<tr class="feedback-detail-empty-row"><td colspan="5"><div class="empty-state"><div class="empty-icon"></div>暂无数据</div></td></tr>';
      } else {
        tbody.innerHTML = rows.map(function (item, index) {
          var sourceIndex = FEEDBACK_DETAIL_EVALUATIONS.indexOf(item);
          return '<tr data-feedback-eval-row="' + index + '">' +
            '<td class="col-index">' + (index + 1) + '</td>' +
            '<td class="col-person"><div class="feedback-eval-person">' + escapeHtml(item.name) + '</div></td>' +
            '<td class="col-time">' + escapeHtml(item.time) + '</td>' +
            '<td class="col-tag-list">' + feedbackEvalTagsHtml(item.tags, 'is-table-tags') + '</td>' +
            '<td class="col-op"><div class="feedback-row-actions"><button type="button" class="btn feedback-eval-view-btn" data-action="view-feedback-eval-detail" data-eval-index="' + sourceIndex + '">查看评价内容</button><button type="button" class="btn feedback-eval-view-btn" data-action="edit-feedback-tags" data-eval-index="' + sourceIndex + '">标签编辑</button></div></td>' +
          '</tr>';
        }).join('');
      }
      var title = root.querySelector('.feedback-eval-panel .feedback-panel-title');
      if (title) title.textContent = '评价列表（共 ' + rows.length + ' 条）';
    }
    function toggleFeedbackEvaluationContent(btn, index) {
      var item = FEEDBACK_DETAIL_EVALUATIONS[index];
      var row = btn.closest('tr');
      if (!item || !row) return;
      var next = row.nextElementSibling;
      if (next && next.classList.contains('feedback-eval-content-row')) {
        next.remove();
        btn.textContent = '查看评价内容';
        return;
      }
      root.querySelectorAll('.feedback-eval-content-row').forEach(function (openRow) { openRow.remove(); });
      root.querySelectorAll('[data-action="view-feedback-eval-detail"]').forEach(function (openBtn) { openBtn.textContent = '查看评价内容'; });
      var detailRow = document.createElement('tr');
      detailRow.className = 'feedback-eval-content-row';
      detailRow.innerHTML = '<td colspan="5"><div class="feedback-eval-inline-content">' + escapeHtml(item.text || '') + '</div></td>';
      row.insertAdjacentElement('afterend', detailRow);
      btn.textContent = '收起评价内容';
    }
    function filterRows() {
      renderRows(getVisibleRows());
    }
    function resetForm() {
      root.querySelector('[data-field="evaluator"]').value = '';
      root.querySelectorAll('[data-feedback-tag-select] input[type="checkbox"]').forEach(function (chk) { chk.checked = false; });
      updateTagTriggerLabel();
      closeTagDropdown();
      var drp = root.querySelector('.date-range-picker');
      if (drp && window.DateRangePicker) DateRangePicker.clear(drp);
      renderRows(FEEDBACK_DETAIL_EVALUATIONS);
    }
    function showScoreResult() {
      var listView = root.querySelector('.feedback-list-view');
      var loadingView = root.querySelector('.feedback-score-loading');
      if (listView) listView.hidden = true;
      if (loadingView) loadingView.hidden = false;
      showOnly('.feedback-score-loading');
      setHeaderState('loading', 'AI 评分中');
      closeTagDropdown();
      clearTimeout(root._scoreTimer);
      root._scoreTimer = setTimeout(function () {
        var report = feedbackCreateReport(regName);
        feedbackSaveReport(report);
        renderReport(report, false);
      }, 1200);
    }
    function showListView() {
      if (root.closest('.pageContent.is-feedback-score-page')) {
        closeFeedbackInlineDetailPage();
        return;
      }
      clearTimeout(root._scoreTimer);
      showOnly('.feedback-list-view');
      setHeaderState('list', '评价列表（共 ' + root.querySelectorAll('.feedback-eval-table tbody tr:not(.feedback-detail-empty-row)').length + ' 条）');
    }
    function bindFeedbackPanelResize() {
      var handle = root.querySelector('.feedback-resize-handle');
      var layout = root.querySelector('.feedback-detail-layout');
      if (!handle || !layout || handle.dataset.bound === '1') return;
      handle.dataset.bound = '1';
      handle.addEventListener('mousedown', function (e) {
        if (!root.closest('.pageContent.is-feedback-score-page')) return;
        e.preventDefault();
        var rect = layout.getBoundingClientRect();
        layout.classList.add('is-resizing');
        document.body.classList.add('is-feedback-resizing');
        function onMove(moveEvent) {
          var width = moveEvent.clientX - rect.left;
          var maxWidth = Math.max(360, rect.width - 520);
          width = Math.min(Math.max(width, 260), maxWidth);
          layout.style.setProperty('--feedback-doc-width', width + 'px');
        }
        function onUp() {
          layout.classList.remove('is-resizing');
          document.body.classList.remove('is-feedback-resizing');
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
        }
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });
    }
    if (window.DateRangePicker) DateRangePicker.init(modal);
    root.querySelector('[data-feedback-tag-trigger]')?.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var wrap = root.querySelector('[data-feedback-tag-select]');
      var dropdown = root.querySelector('.feedback-multi-dropdown');
      if (!wrap || !dropdown) return;
      var willOpen = dropdown.hidden;
      dropdown.hidden = !willOpen;
      wrap.classList.toggle('open', willOpen);
    });
    root.querySelector('.feedback-multi-dropdown')?.addEventListener('click', function (e) {
      e.stopPropagation();
    });
    root.querySelectorAll('[data-feedback-tag-select] input[type="checkbox"]').forEach(function (chk) {
      chk.addEventListener('change', updateTagTriggerLabel);
    });
    document.addEventListener('click', closeTagDropdown);
    root.querySelector('[data-action="fb-detail-search"]')?.addEventListener('click', filterRows);
    root.querySelector('[data-action="fb-detail-reset"]')?.addEventListener('click', resetForm);
    root.querySelector('.feedback-list-view')?.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action="view-feedback-eval-detail"], [data-action="edit-feedback-tags"]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      var index = parseInt(btn.getAttribute('data-eval-index') || '-1', 10);
      if (btn.getAttribute('data-action') === 'edit-feedback-tags') openFeedbackTagEditor(index);
      else toggleFeedbackEvaluationContent(btn, index);
    });
    root.querySelector('.feedback-score-action')?.addEventListener('click', showScoreResult);
    root.querySelector('.feedback-back-list')?.addEventListener('click', showListView);
    root.querySelector('.feedback-history-action')?.addEventListener('click', renderHistoryView);
    root.querySelector('.feedback-back-history')?.addEventListener('click', renderHistoryView);
    root.querySelector('.feedback-export-action')?.addEventListener('click', function () { feedbackExportReport(currentReport); });
    bindFeedbackPanelResize();
    root.querySelector('.feedback-history-view')?.addEventListener('click', function (e) {
      var actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      e.preventDefault();
      var reportId = actionEl.closest('tr')?.getAttribute('data-report-id');
      var report = findHistoryReport(reportId);
      if (!report) return;
      if (actionEl.getAttribute('data-action') === 'view-history-report') renderReport(report, true);
      if (actionEl.getAttribute('data-action') === 'export-history-report') feedbackExportReport(report);
    });
    bindScoreCardDetailButtons(root);
    bindScorePagination(root.querySelector('.feedback-score-result'));
    renderScorePagination(root.querySelector('.feedback-score-result'));
    root.querySelectorAll('[data-action="toggle-feedback-doc"]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        root.querySelector('.feedback-detail-layout')?.classList.toggle('is-doc-collapsed');
      });
    });
    setHeaderState('list', '评价列表（共 ' + root.querySelectorAll('.feedback-eval-table tbody tr:not(.feedback-detail-empty-row)').length + ' 条）');
  }

  function relationGraphHtml() {
    return '<div class="relation-canvas-wrap" id="relationCanvasWrap"><canvas class="relation-canvas" width="1200" height="700"></canvas></div>';
  }

  function drawRelationPlaceholder(canvas) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    var nodes = [
      { x: w * 0.5, y: h * 0.22, text: '上位制度' },
      { x: w * 0.28, y: h * 0.55, text: '关联流程' },
      { x: w * 0.72, y: h * 0.55, text: '关联细则' },
      { x: w * 0.5, y: h * 0.82, text: '当前制度' },
    ];
    ctx.strokeStyle = '#91caff';
    ctx.lineWidth = 2;
    [[0, 3], [1, 3], [2, 3], [0, 1], [0, 2]].forEach(function (pair) {
      ctx.beginPath();
      ctx.moveTo(nodes[pair[0]].x, nodes[pair[0]].y + 18);
      ctx.lineTo(nodes[pair[1]].x, nodes[pair[1]].y - 18);
      ctx.stroke();
    });
    nodes.forEach(function (node) {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#00489d';
      ctx.lineWidth = 1.5;
      var tw = ctx.measureText(node.text).width + 28;
      var th = 36;
      ctx.fillRect(node.x - tw / 2, node.y - th / 2, tw, th);
      ctx.strokeRect(node.x - tw / 2 + 0.5, node.y - th / 2 + 0.5, tw - 1, th - 1);
      ctx.fillStyle = '#00489d';
      ctx.font = '14px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.text, node.x, node.y);
    });
  }

  function bindFeedbackModal(modal) {
    if (!modal) return;
    var ta = modal.querySelector('.feedback-textarea');
    var count = modal.querySelector('.feedback-char-count');
    if (!ta || !count) return;
    function updateCount() {
      count.textContent = String(ta.value.length) + ' / 1000';
    }
    ta.addEventListener('input', updateCount);
    updateCount();
  }

  function bindRelationModal(modal) {
    if (!modal) return;
    var wrap = modal.querySelector('#relationCanvasWrap');
    var canvas = modal.querySelector('.relation-canvas');
    if (!wrap || !canvas) return;
    function resize() {
      var rect = wrap.getBoundingClientRect();
      var w = Math.max(320, Math.floor(rect.width));
      var h = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        drawRelationPlaceholder(canvas);
      }
    }
    resize();
    window.addEventListener('resize', resize);
    modal._relationResize = resize;
  }

  function formFields(fields) {
    return fields.map(function (f) {
      var nameAttr = f.name ? ' data-field="' + f.name + '"' : '';
      var options = resolveFieldOptions(f);
      if (f.type === 'textarea') {
        return '<div class="modal-field"><label>' + f.label + '</label><textarea class="form-input" rows="4" placeholder="' + (f.placeholder || '') + '"' + nameAttr + '>' + (f.value || '') + '</textarea></div>';
      }
      if (f.type === 'select') {
        var opts = options.map(function (o, i) {
          var selected = f.value ? (o === f.value) : (i === 0);
          return '<option' + (selected ? ' selected' : '') + '>' + o + '</option>';
        }).join('');
        return '<div class="modal-field"><label>' + f.label + '</label><select class="form-select"' + nameAttr + '>' + opts + '</select></div>';
      }
      if (f.type === 'picker') {
        return '<div class="modal-field"><label>' + f.label + '</label>' + pickerFieldControl(f) + '</div>';
      }
      if (f.type === 'date') {
        var dateCtrl = window.DateRangePicker
          ? DateRangePicker.singleHtml({ field: f.name, value: f.value || '', placeholder: f.placeholder || '请选择日期', width: '100%' })
          : '<input class="form-input" type="date" data-field="' + f.name + '" value="' + (f.value || '') + '">';
        return '<div class="modal-field"><label>' + f.label + '</label>' + dateCtrl + '</div>';
      }
      if (f.type === 'date-range') {
        var rangeCtrl = window.DateRangePicker
          ? DateRangePicker.html({
            width: '100%',
            startField: f.startField || 'startDate',
            endField: f.endField || 'endDate',
          })
          : '';
        return '<div class="modal-field"><label>' + f.label + '</label>' + rangeCtrl + '</div>';
      }
      return '<div class="modal-field"><label>' + f.label + '</label><input class="form-input" type="' + (f.type || 'text') + '" placeholder="' + (f.placeholder || '') + '" value="' + (f.value || '') + '"' + nameAttr + '></div>';
    }).join('');
  }

  function getModalValues(root) {
    var modal = root || document.getElementById('appModal');
    var values = {};
    if (!modal) return values;
    modal.querySelectorAll('[data-field]').forEach(function (el) {
      if (el.type === 'radio' && !el.checked) return;
      if (el.type === 'checkbox') return;
      values[el.getAttribute('data-field')] = (el.value || '').trim();
    });
    var checkboxFields = {};
    modal.querySelectorAll('input[type="checkbox"][data-field]').forEach(function (el) {
      var f = el.getAttribute('data-field');
      if (!checkboxFields[f]) checkboxFields[f] = [];
      if (el.checked) checkboxFields[f].push((el.value && el.value !== 'on') ? el.value : '是');
    });
    Object.keys(checkboxFields).forEach(function (f) {
      if (checkboxFields[f].length) values[f] = checkboxFields[f].join('、');
    });
    modal.querySelectorAll('[data-static-field]').forEach(function (el) {
      values[el.getAttribute('data-static-field')] = (el.textContent || '').trim();
    });
    if (window.DateRangePicker) {
      modal.querySelectorAll('.date-range-picker').forEach(function (el) {
        var startField = el.getAttribute('data-field-start');
        var endField = el.getAttribute('data-field-end');
        if (!startField) return;
        var rangeVal = DateRangePicker.getValue(el);
        values[startField] = rangeVal.start || '';
        if (endField) values[endField] = rangeVal.end || '';
      });
      modal.querySelectorAll('.date-picker').forEach(function (el) {
        var input = el.querySelector('[data-field]');
        if (!input) return;
        var field = input.getAttribute('data-field');
        if (!field) return;
        values[field] = DateRangePicker.getValue(el).value || '';
      });
    }
    return values;
  }

  function formatOpinionDate(value) {
    if (!value) return '';
    if (value.indexOf('年') >= 0) return value;
    var matched = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return matched ? matched[1] + '年' + matched[2] + '月' + matched[3] + '日' : value;
  }

  function getOpinionRowData(el) {
    var tr = el.closest('tr');
    if (!tr) return {};
    var cells = Array.from(tr.cells).map(function (cell) { return cell.textContent.trim(); });
    var offset = tr.querySelector('.col-check') ? 1 : 0;
    var timeRange = cells[offset + 4] || '';
    var parts = timeRange.split('至');
    return {
      title: cells[offset + 1] || '',
      dept: cells[offset + 2] || '',
      creator: cells[offset + 3] || '',
      startTime: (parts[0] || '').trim(),
      endTime: (parts[1] || '').trim(),
      scope: (typeof window !== 'undefined' && window.OPINION_REF_SCOPE) || '公司机关、所属单位、控参股企业、物资采购管理部、生产运行部、质量安全环保部、企管法规部及相关业务部门',
      deptUnit: cells[offset + 2] || '四川川港燃气有限责任公司',
      reporter: buildDefaultReporter({
        creator: cells[offset + 3] || '唐燕',
        dept: cells[offset + 2] || '',
      }),
    };
  }

  function buildDefaultReporter(data) {
    var name = data.creator || '唐燕';
    var dept = data.dept || '';
    if (dept.indexOf('四川川港燃气有限责任公司') >= 0) {
      return name + '-四川川港燃气有限责任公司/四川川港燃气有限责任公司';
    }
    return name + '-西南油气田公司/公司机关/企管法规部';
  }

  function parseReporterPersonValue(value) {
    var m = String(value || '').trim().match(/^([^-]+)-(.+)$/);
    if (!m) return { name: '', org: '' };
    return { name: m[1].trim(), org: m[2].trim() };
  }

  function opinionDescriptionsHtml(data) {
    function fullRow(label, value) {
      return '<tr class="full-row"><th>' + label + '</th><td colspan="3">' + (value || '') + '</td></tr>';
    }
    function pairRow(label, value, label2, value2) {
      return '<tr><th>' + label + '</th><td>' + (value || '') + '</td><th>' + label2 + '</th><td>' + (value2 || '') + '</td></tr>';
    }
    var draftDate = formatOpinionDate(data.startTime) || '2026年06月05日';
    return '<table class="opinion-desc-table"><tbody>' +
      fullRow('征求意见标题', data.title) +
      pairRow('草案发起部门', data.dept, '草案发起日期', draftDate) +
      pairRow('草案发起人', data.creator, '发起人电话', '18908013681') +
      pairRow('联系人', data.creator, '联系人电话', '') +
      fullRow('征求范围', data.scope) +
      pairRow('开始时间', formatOpinionDate(data.startTime), '结束时间', formatOpinionDate(data.endTime)) +
      fullRow('制度草案正文', '') +
      fullRow('相关附件', '') +
      '</tbody></table>';
  }

  function buildOrgPathByTitle(title) {
    if (!title) return '';
    var tree = getOrgTree();
    function walk(nodes, trail) {
      for (var i = 0; i < (nodes || []).length; i++) {
        var n = nodes[i];
        var next = trail.concat(n.title);
        if (n.title === title) return next;
        var found = walk(n.children, next);
        if (found) return found;
      }
      return null;
    }
    var path = walk(tree.children, [tree.root || '西南油气田公司']);
    return path ? path.join('/') : title;
  }

  function findAllOrgPathsForTitle(title, tree) {
    var results = [];
    if (!title) return results;
    tree = tree || getOrgTree();
    function walk(nodes, trail) {
      (nodes || []).forEach(function (n) {
        var next = trail.concat(n.title);
        if (n.title === title) results.push(next);
        walk(n.children, next);
      });
    }
    walk(tree.children, [tree.root || '西南油气田公司']);
    return results;
  }

  function resolveChargeUnitFromOrgPath(path) {
    path = path || [];
    var titles = path[0] === '西南油气田公司' ? path.slice(1) : path.slice();
    if (!titles.length) return '';
    if (titles[0] === '公司机关') return '公司机关';
    if (titles[0] === '所属单位' && titles[1]) return titles[1];
    if (titles[0] !== '所属单位') return titles[0];
    return '';
  }

  function resolveChargeUnitFromDeptTitle(title, hintUnit) {
    if (!title) return hintUnit || '公司机关';
    var paths = findAllOrgPathsForTitle(title, getOrgTree());
    if (!paths.length) return hintUnit || '公司机关';
    if (paths.length === 1) return resolveChargeUnitFromOrgPath(paths[0]) || hintUnit || '公司机关';
    if (hintUnit) {
      for (var i = 0; i < paths.length; i++) {
        if (resolveChargeUnitFromOrgPath(paths[i]) === hintUnit) return hintUnit;
      }
    }
    var companyOffice = paths.find(function (p) { return p.indexOf('公司机关') >= 0; });
    if (companyOffice) return '公司机关';
    return resolveChargeUnitFromOrgPath(paths[0]) || hintUnit || '公司机关';
  }

  function getOrgPathFromPickerCheckbox(checkbox, pickerSub) {
    if (!checkbox) return [];
    var segments = [];
    var node = checkbox.closest('.org-tree-node');
    while (node) {
      var head = node.querySelector(':scope > .org-tree-node-head');
      var textEl = head?.querySelector('.org-node-text, .org-tree-node-label');
      if (textEl) segments.unshift(textEl.textContent.trim());
      node = node.parentElement?.closest('.org-tree-node');
    }
    var rootLabel = pickerSub?.querySelector('.org-tree-root-label')?.textContent?.trim();
    if (rootLabel && segments[0] !== rootLabel) return [rootLabel].concat(segments);
    return segments;
  }

  function syncFlowUnitField(modal, unit) {
    if (!modal) return;
    var unitEl = modal.querySelector('[data-field="unit"]');
    if (!unitEl) return;
    unitEl.value = unit || '';
    unitEl.classList.toggle('has-value', !!unit);
  }

  function syncMaintainUnitByDeptPicker(deptInput, checkedCheckbox, pickerSub) {
    if (!deptInput || deptInput.getAttribute('data-field') !== 'dept') return;
    var maintainModal = deptInput.closest('.maintain-modal-flow');
    if (!maintainModal) return;
    var dept = (deptInput.value || '').trim();
    if (!dept) {
      syncFlowUnitField(maintainModal, '公司机关');
      return;
    }
    var path = getOrgPathFromPickerCheckbox(checkedCheckbox, pickerSub);
    var unit = resolveChargeUnitFromOrgPath(path);
    if (!unit) {
      var unitEl = maintainModal.querySelector('[data-field="unit"]');
      unit = resolveChargeUnitFromDeptTitle(dept, unitEl?.value?.trim() || '');
    }
    syncFlowUnitField(maintainModal, unit || '公司机关');
  }

  function hydrateFlowMaintainForm(modal) {
    if (!modal) return;
    var deptInput = modal.querySelector('[data-field="dept"]');
    var unitInput = modal.querySelector('[data-field="unit"]');
    if (!deptInput || !unitInput) return;
    var dept = (deptInput.value || '').trim();
    if (!dept) {
      syncFlowUnitField(modal, unitInput.value.trim() || '公司机关');
      return;
    }
    var unit = resolveChargeUnitFromDeptTitle(dept, unitInput.value.trim() || '公司机关');
    syncFlowUnitField(modal, unit);
  }

  function parseReporterDeptForPicker(value) {
    if (!value) return '';
    var v = value.trim();
    var m = v.match(/^[^-]+-(.+)$/);
    if (m) {
      var parts = m[1].split('/');
      return parts[parts.length - 1].trim();
    }
    return v;
  }

  function expandOrgPickerAncestors(sub, checkboxEl) {
    var node = checkboxEl.closest('.org-tree-node');
    while (node) {
      var children = node.querySelector(':scope > .org-tree-node-children');
      if (children) {
        children.hidden = false;
        var toggle = node.querySelector(':scope > .org-tree-node-head .org-tree-toggle');
        if (toggle) toggle.classList.add('open');
      }
      var parentWrap = node.parentElement;
      node = parentWrap ? parentWrap.closest('.org-tree-node') : null;
    }
    var rootChildren = sub.querySelector('.org-tree-root-children');
    if (rootChildren) {
      rootChildren.hidden = false;
      var rootToggle = sub.querySelector('.org-tree-root-row .org-tree-toggle');
      if (rootToggle) rootToggle.classList.add('open');
    }
  }

  function scrollOrgPickerToSelection(sub) {
    var panel = sub.querySelector('.org-picker-tree-panel');
    if (!panel) return;
    var checked = sub.querySelector('.org-node input:checked');
    if (!checked) return;
    expandOrgPickerAncestors(sub, checked);
    var head = checked.closest('.org-tree-node-head') || checked.closest('.org-node');
    if (!head) return;
    requestAnimationFrame(function () {
      panel.scrollTop = Math.max(0, head.offsetTop + head.offsetHeight - panel.clientHeight);
    });
  }

  function opinionHorizField(label, controlHtml, required) {
    var req = required !== false ? '<span class="req">*</span>' : '';
    return '<div class="opinion-ant-col-7"><div class="opinion-ant-form-item">' +
      '<div class="opinion-ant-form-item-row">' +
      '<div class="opinion-ant-form-item-label"><label>' + req + label + '</label></div>' +
      '<div class="opinion-ant-form-item-control">' + controlHtml + '</div>' +
      '</div></div></div>';
  }

  function opinionDeptPickerControl(value) {
    var val = (value || '').trim();
    var hasVal = val && !/^请选择|^选择/.test(val);
    return '<div class="opinion-select-wrap">' +
      '<input type="text" class="form-input opinion-select-input picker-input' + (hasVal ? ' has-value' : '') + '"' +
      ' data-field="deptId" data-picker-field="opinionDept" data-picker-kind="org-tree"' +
      ' placeholder="请选择" readonly' + (hasVal ? ' value="' + escapeAttr(val) + '"' : '') + '>' +
      '<span class="opinion-select-suffix">' +
      (hasVal ? '<button type="button" class="opinion-affix-clear" data-action="opinion-clear-dept" aria-label="清除">×</button>' : '') +
      '<span class="opinion-select-arrow" aria-hidden="true"></span></span></div>';
  }

  function opinionDeptSelectHtml(selected) {
    return opinionDeptPickerControl(selected);
  }

  function opinionReporterAffixControl(value) {
    var val = (value || '').trim();
    var hasVal = val && !/^请选择|^选择/.test(val);
    return '<span class="opinion-affix-wrap">' +
      '<input class="form-input picker-input opinion-affix-input' + (hasVal ? ' has-value' : '') + '"' +
      ' data-field="reporter" data-picker-field="reporter" data-picker-kind="opinion-reporter"' +
      ' placeholder="请选择" readonly' + (hasVal ? ' value="' + escapeAttr(val) + '"' : '') + '>' +
      '<span class="opinion-affix-suffix">' +
      (hasVal ? '<button type="button" class="opinion-affix-clear" data-action="opinion-clear-reporter" aria-label="清除">×</button>' : '') +
      '<span class="opinion-affix-arrow" aria-hidden="true"></span></span></span>';
  }

  function opinionTextAffixControl(field, value, placeholder, maxlength) {
    var val = value || '';
    var hasVal = !!val;
    return '<span class="opinion-affix-wrap">' +
      '<input class="form-input opinion-affix-input" data-field="' + field + '"' +
      ' placeholder="' + escapeAttr(placeholder || '') + '" maxlength="' + (maxlength || 20) + '"' +
      ' value="' + escapeAttr(val) + '">' +
      '<span class="opinion-affix-suffix">' +
      (hasVal ? '<button type="button" class="opinion-affix-clear" data-action="opinion-clear-field" data-clear-field="' + field + '" aria-label="清除">×</button>' : '') +
      '</span></span>';
  }

  function opinionAdviceRowHtml(index, showRemove) {
    return '<div class="opinion-advice-row opinion-ant-row" data-index="' + index + '">' +
      opinionHorizField('制度对应条款', opinionTextAffixControl('zdItem', '', '请填写', 50)) +
      opinionHorizField('修订意见和建议', opinionTextAffixControl('updAdvice', '', '请填写', 50)) +
      opinionHorizField('修订原因', opinionTextAffixControl('updReason', '', '请填写', 50)) +
      '<div class="opinion-advice-actions">' +
      '<button type="button" class="opinion-icon-btn opinion-advice-add" title="新增" aria-label="新增"><span class="opinion-icon-plus" aria-hidden="true"></span></button>' +
      '<button type="button" class="opinion-icon-btn opinion-advice-remove" title="删除" aria-label="删除"' + (showRemove ? '' : ' hidden') + '><span class="opinion-icon-minus" aria-hidden="true"></span></button>' +
      '</div></div>';
  }

  function opinionFillFormHtml(data) {
    var dept = data.deptUnit || data.dept || '四川川港燃气有限责任公司';
    var reporter = data.reporter || buildDefaultReporter(data);
    return '<div class="opinion-fill-form opinion-ant-form">' +
      '<div class="opinion-ant-row">' +
      opinionHorizField('填报单位（部门）', opinionDeptSelectHtml(dept)) +
      opinionHorizField('填报人', opinionReporterAffixControl(reporter)) +
      opinionHorizField('联系电话', opinionTextAffixControl('contactPhone', '18908013681', '请填写', 20)) +
      '</div>' +
      '<div class="opinion-advice-list">' + opinionAdviceRowHtml(0, false) + '</div>' +
      '</div>';
  }

  function opinionFillModalHtml(el) {
    return '<div class="opinion-fill-modal">' +
      opinionDescriptionsHtml(getOpinionRowData(el)) +
      '<div class="opinion-fill-divider"></div>' +
      opinionFillFormHtml(getOpinionRowData(el)) +
      '</div>';
  }

  function syncOpinionAffixClear(input) {
    if (!input) return;
    var wrap = input.closest('.opinion-affix-wrap');
    if (!wrap) return;
    var suffix = wrap.querySelector('.opinion-affix-suffix');
    if (!suffix) return;
    var hasVal = !!(input.value || '').trim();
    var clearBtn = suffix.querySelector('.opinion-affix-clear');
    if (hasVal && !clearBtn) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opinion-affix-clear';
      btn.setAttribute('aria-label', '清除');
      if (input.getAttribute('data-field') === 'reporter') {
        btn.setAttribute('data-action', 'opinion-clear-reporter');
      } else {
        btn.setAttribute('data-action', 'opinion-clear-field');
        btn.setAttribute('data-clear-field', input.getAttribute('data-field') || '');
      }
      btn.textContent = '×';
      suffix.insertBefore(btn, suffix.firstChild);
    } else if (!hasVal && clearBtn) {
      clearBtn.remove();
    }
    if (input.classList) input.classList.toggle('has-value', hasVal);
  }

  function syncOpinionDeptClear(input) {
    if (!input) return;
    var wrap = input.closest('.opinion-select-wrap');
    if (!wrap) return;
    var suffix = wrap.querySelector('.opinion-select-suffix');
    if (!suffix) return;
    var val = (input.value || '').trim();
    var hasVal = !!val && !/^请选择|^选择/.test(val);
    var clearBtn = suffix.querySelector('[data-action="opinion-clear-dept"]');
    var arrow = suffix.querySelector('.opinion-select-arrow');
    if (hasVal && !clearBtn) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opinion-affix-clear';
      btn.setAttribute('data-action', 'opinion-clear-dept');
      btn.setAttribute('aria-label', '清除');
      btn.textContent = '×';
      if (arrow) suffix.insertBefore(btn, arrow);
      else suffix.appendChild(btn);
    } else if (!hasVal && clearBtn) {
      clearBtn.remove();
    }
    input.classList.toggle('has-value', hasVal);
  }

  function refreshOpinionAdviceActions(list) {
    if (!list) return;
    var rows = list.querySelectorAll('.opinion-advice-row');
    rows.forEach(function (row, index) {
      var removeBtn = row.querySelector('.opinion-advice-remove');
      if (removeBtn) removeBtn.hidden = rows.length <= 1;
      row.setAttribute('data-index', String(index));
    });
  }

  function bindOpinionFillModal(modal) {
    if (!modal) return;
    modal.querySelectorAll('[data-field="contactPhone"], [data-field="reporter"], [data-field="zdItem"], [data-field="updAdvice"], [data-field="updReason"]').forEach(function (input) {
      input.addEventListener('input', function () { syncOpinionAffixClear(input); });
    });
    modal.addEventListener('click', function (e) {
      var clearDept = e.target.closest('[data-action="opinion-clear-dept"]');
      if (clearDept) {
        e.preventDefault();
        var deptInput = modal.querySelector('[data-field="deptId"]');
        if (deptInput) {
          deptInput.value = '';
          syncOpinionDeptClear(deptInput);
        }
        return;
      }
      var clearReporter = e.target.closest('[data-action="opinion-clear-reporter"]');
      if (clearReporter) {
        e.preventDefault();
        var input = modal.querySelector('[data-field="reporter"]');
        if (input) {
          input.value = '';
          input.classList.remove('has-value');
          syncOpinionAffixClear(input);
        }
        return;
      }
      var clearField = e.target.closest('[data-action="opinion-clear-field"]');
      if (clearField) {
        e.preventDefault();
        var field = clearField.getAttribute('data-clear-field');
        var fieldInput = modal.querySelector('[data-field="' + field + '"]');
        if (fieldInput) {
          fieldInput.value = '';
          syncOpinionAffixClear(fieldInput);
        }
      }
    });
    var list = modal.querySelector('.opinion-advice-list');
    if (!list) return;
    list.addEventListener('click', function (e) {
      var addBtn = e.target.closest('.opinion-advice-add');
      var removeBtn = e.target.closest('.opinion-advice-remove');
      if (addBtn) {
        var nextIndex = list.querySelectorAll('.opinion-advice-row').length;
        list.insertAdjacentHTML('beforeend', opinionAdviceRowHtml(nextIndex, true));
        refreshOpinionAdviceActions(list);
        list.querySelectorAll('.opinion-advice-row:last-child [data-field="zdItem"], .opinion-advice-row:last-child [data-field="updAdvice"], .opinion-advice-row:last-child [data-field="updReason"]').forEach(function (input) {
          input.addEventListener('input', function () { syncOpinionAffixClear(input); });
        });
        return;
      }
      if (removeBtn) {
        var row = removeBtn.closest('.opinion-advice-row');
        if (row && list.querySelectorAll('.opinion-advice-row').length > 1) {
          row.remove();
          refreshOpinionAdviceActions(list);
        }
      }
    });
  }

  function validateOpinionFillModal(modal) {
    if (!modal) return false;
    var dept = modal.querySelector('[data-field="deptId"]')?.value?.trim();
    var reporter = modal.querySelector('[data-field="reporter"]')?.value?.trim();
    if (!dept || /^请选择|^选择/.test(dept)) {
      toast('请选择填报单位（部门）');
      return false;
    }
    if (!reporter || /^请选择|^选择/.test(reporter)) {
      toast('请选择填报人');
      return false;
    }
    var phone = modal.querySelector('[data-field="contactPhone"]')?.value?.trim();
    if (!phone) {
      toast('请填写联系电话');
      return false;
    }
    var rows = modal.querySelectorAll('.opinion-advice-row');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var zdItem = row.querySelector('[data-field="zdItem"]')?.value?.trim();
      var updAdvice = row.querySelector('[data-field="updAdvice"]')?.value?.trim();
      var updReason = row.querySelector('[data-field="updReason"]')?.value?.trim();
      if (!zdItem || !updAdvice || !updReason) {
        toast('请填写制度对应条款、修订意见和建议、修订原因');
        return false;
      }
    }
    return true;
  }

  function incrementOpinionCount(el) {
    var tr = el.closest('tr');
    if (!tr) return;
    var offset = tr.querySelector('.col-check') ? 1 : 0;
    var opinionCell = tr.cells[offset + 6];
    if (!opinionCell) return;
    var count = parseInt((opinionCell.textContent || '0').trim(), 10);
    opinionCell.textContent = String((isNaN(count) ? 0 : count) + 1);
    persistPageState();
  }

  function opinionFeedbackSectionHtml() {
    return '<div class="opinion-fill-divider"></div>' +
      '<div class="opinion-summary-head"><b class="opinion-summary-title">意见反馈</b>' +
      '<a href="#" class="action-link" data-action="download-inner">下载意见汇总表</a></div>' +
      '<div class="opinion-feedback-table-wrap">' +
      '<table class="data-table opinion-feedback-table"><thead><tr>' +
      '<th class="col-index">序号</th><th>制度对应条款</th><th>修订意见和建议</th><th>修订原因</th>' +
      '<th class="col-dept">填报单位（部门）</th><th class="col-person">填报人</th><th class="col-phone">联系电话</th>' +
      '</tr></thead><tbody><tr class="feedback-detail-empty-row"><td colspan="7">' +
      '<div class="empty-state"><div class="empty-icon"></div>暂无数据</div></td></tr></tbody></table></div>';
  }

  function opinionFullDetailHtml(el) {
    return '<div class="opinion-fill-modal opinion-detail-view">' +
      opinionDescriptionsHtml(getOpinionRowData(el)) +
      opinionFeedbackSectionHtml() +
      '</div>';
  }

  function fileDetailModalOptions() {
    return { hideFooter: true, size: 'wide', detailLayout: true, silentOk: true };
  }

  function borderedDetailHtml(rows) {
    return '<table class="notice-detail-table notice-detail-wide"><tbody>' + rows.map(function (row) {
      if (row.length === 4) {
        return '<tr><th>' + row[0] + '</th><td>' + (row[1] || '-') + '</td><th>' + row[2] + '</th><td>' + (row[3] || '-') + '</td></tr>';
      }
      return '<tr><th>' + row[0] + '</th><td colspan="3">' + (row[1] || '-') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }

  var FLOW_ANALYSIS_HISTORY_DETAIL_ROWS = {
    '2026': [
      { reporter: '唐燕', unit: '西南油气田公司/公司机关/企管法规部', startTime: '2026-04-23', firstFillTime: '-', returns: '0', edits: '0', status: '待填报' },
    ],
    '2025': [
      { reporter: '唐燕', unit: '西南油气田公司/公司机关/企管法规部', startTime: '2026-04-03', firstFillTime: '2026-04-10', returns: '0', edits: '1', status: '已完成' },
      { reporter: '毛云峰', unit: '西南油气田公司/公司机关/办公室', startTime: '2026-04-03', firstFillTime: '-', returns: '1', edits: '0', status: '待填报' },
      { reporter: '刘晓蛟', unit: '西南油气田公司/公司机关/人力资源部（党委组织部）', startTime: '2026-04-03', firstFillTime: '2026-04-15', returns: '0', edits: '0', status: '审查中' },
    ],
  };

  function flowAnalysisHistoryDetailRowHtml(row, index) {
    var actions = '<a href="#" class="action-link" data-action="review-detail">查看审查详情</a> <a href="#" class="action-link" data-action="download">下载文件</a>';
    return '<tr><td class="col-check"><input type="checkbox"></td><td class="col-index">' + index + '</td><td>' + escapeHtml(row.reporter) + '</td><td>' + escapeHtml(row.unit) + '</td>' +
      '<td class="col-time">' + escapeHtml(row.startTime) + '</td><td class="col-time">' + escapeHtml(row.firstFillTime) + '</td>' +
      '<td>' + escapeHtml(row.returns) + '</td><td>' + escapeHtml(row.edits) + '</td><td>' + escapeHtml(row.status) + '</td>' +
      '<td class="col-op">' + actions + '</td></tr>';
  }

  function bindDetailTableCheck(modal) {
    var table = modal && modal.querySelector('.feedback-detail-table');
    if (!table) return;
    var master = table.querySelector('thead .col-check input[type="checkbox"]');
    function sync() {
      if (!master) return;
      var rows = table.querySelectorAll('tbody .col-check input[type="checkbox"]');
      var checked = Array.prototype.filter.call(rows, function (cb) { return cb.checked; }).length;
      master.checked = rows.length > 0 && checked === rows.length;
      master.indeterminate = checked > 0 && checked < rows.length;
    }
    if (master) {
      master.addEventListener('change', function () {
        table.querySelectorAll('tbody .col-check input[type="checkbox"]').forEach(function (cb) {
          cb.checked = master.checked;
        });
        master.indeterminate = false;
      });
    }
    table.addEventListener('change', function (e) {
      if (e.target.matches('tbody .col-check input[type="checkbox"]')) sync();
    });
  }

  function flowAnalysisHistoryDetailHtml(year) {
    function selectHtml(key, selected) {
      return getOpts(key).map(function (o) {
        return '<option' + (o === selected ? ' selected' : '') + '>' + o + '</option>';
      }).join('');
    }
    var yearKey = String(year || '2026').replace(/（.*）/, '').trim();
    var rows = FLOW_ANALYSIS_HISTORY_DETAIL_ROWS[yearKey] || FLOW_ANALYSIS_HISTORY_DETAIL_ROWS['2026'] || [];
    var rowsHtml = rows.length
      ? rows.map(function (row, idx) { return flowAnalysisHistoryDetailRowHtml(row, idx + 1); }).join('')
      : '<tr><td colspan="10"><div class="empty-state">暂无数据</div></td></tr>';
    var paginationHtml = rows.length
      ? '<div class="my-footer ant-table-pagination feedback-detail-pagination" data-total="' + rows.length + '" data-page="1" data-page-size="30">' +
        lookupTablePaginationHtml(rows.length, 1, 30) + '</div>'
      : '';
    return '<div class="feedback-detail-modal" data-year="' + escapeAttr(yearKey) + '">' +
      '<div class="feedback-detail-card"><div class="feedback-detail-form"><div class="feedback-detail-form-top">' +
      '<div class="feedback-detail-fields">' +
      '<div class="feedback-detail-field inline"><label>单位名称</label><select class="form-select">' + selectHtml('flowAnalysisUnit') + '</select></div>' +
      '<div class="feedback-detail-field inline"><label>状态</label><select class="form-select">' + selectHtml('reviewStatus') + '</select></div>' +
      '</div><div class="feedback-detail-form-actions">' +
      '<button type="button" class="btn btn-primary">查询</button><button type="button" class="btn">重置</button>' +
      '<button type="button" class="btn" data-action="batch-download">批量下载</button>' +
      '</div></div></div>' +
      '<div class="feedback-detail-card table-card"><div class="feedback-detail-table-wrap">' +
      '<table class="data-table feedback-detail-table"><thead><tr>' +
      '<th class="col-check"><input type="checkbox" aria-label="全选本页"></th>' +
      '<th class="col-index">序号</th><th>填报人</th><th>单位名称</th><th class="col-time">发起时间</th>' +
      '<th class="col-time">初次填报时间</th><th>退回次数</th><th>修改次数</th><th>状态</th><th class="col-op">操作</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' + paginationHtml + '</div></div>';
  }

  function flowSubmissionFillHtml(el, opts) {
    opts = opts || {};
    var isEdit = !!opts.isEdit;
    var tr = el.closest('tr');
    var year = (tr?.cells?.[1]?.textContent || '2026').replace(/（.*）/, '').trim();
    var reviewPicker = pickerFieldControl({
      name: 'submitReview',
      placeholder: '请选择',
      pickerKind: 'flow-submit-review',
    });
    var uploadedBlock = '';
    if (isEdit) {
      uploadedBlock = '<div class="flow-submission-uploaded" data-upload-list="bussFlowFile">' +
        '<div class="flow-review-file-status">' +
        '<span class="flow-review-upload-tag">上传成功</span>' +
        '<a href="#" class="action-link" data-action="remove-flow-submission-file" data-upload-field="bussFlowFile">删除</a>' +
        '</div></div>' +
        '<input type="hidden" data-field="bussFlowFile" value="公司业务流程适用情况表.xlsx">';
    } else {
      uploadedBlock = '<div class="flow-publish-file-list" data-upload-list="bussFlowFile"></div>' +
        '<input type="hidden" data-field="bussFlowFile" value="">';
    }
    return '<form class="plan-form flow-submission-fill-form is-vertical" data-flow-submission-form="1">' +
      '<div class="plan-form-item">' +
      '<label class="plan-form-label"><span class="req">*</span>年度</label>' +
      '<div class="plan-form-control"><input class="form-input is-readonly-field flow-submission-year" data-field="curYear" readonly disabled value="' + escapeAttr(year) + '"></div>' +
      '</div>' +
      '<div class="plan-form-item align-top">' +
      '<label class="plan-form-label">填报文件</label>' +
      '<div class="plan-form-control">' +
      '<p class="flow-submission-file-title"><span class="req">*</span>1、公司业务流程适用情况表</p>' +
      '<div class="flow-submission-upload">' +
      '<button type="button" class="btn flow-submission-template-btn" data-action="import-template">下载模版</button>' +
      '<button type="button" class="btn" data-action="upload" data-upload-field="bussFlowFile">上传</button>' +
      '<span class="flow-submission-upload-tip">支持xls、xlsx文件，单个文件不得大于10M；文件名称中必须包含单位名称。</span>' +
      uploadedBlock +
      '</div></div></div>' +
      '<div class="plan-form-item">' +
      '<label class="plan-form-label"><span class="req">*</span>报送审查</label>' +
      '<div class="plan-form-control">' + reviewPicker + '</div>' +
      '</div></form>';
  }

  function bindFlowSubmissionFillForm(modal, isEdit) {
    if (!modal) return;
    var form = modal.querySelector('[data-flow-submission-form]');
    if (!form || form.dataset.bound === '1') return;
    form.dataset.bound = '1';
    if (isEdit) {
      var hidden = form.querySelector('[data-field="bussFlowFile"]');
      if (hidden && hidden.value) renderFlowPublishFileList('bussFlowFile', hidden.value);
    }
    form.addEventListener('click', function (e) {
      var removeBtn = e.target.closest('[data-action="remove-flow-submission-file"]');
      if (removeBtn) {
        e.preventDefault();
        renderFlowPublishFileList(removeBtn.getAttribute('data-upload-field'), '');
      }
    });
  }

  function submitFlowSubmissionFill(triggerEl) {
    var modal = document.getElementById('appModal');
    var vals = getModalValues(modal);
    if (!vals.bussFlowFile) {
      toast('请上传文件');
      return false;
    }
    if (!vals.submitReview || vals.submitReview === '请选择') {
      toast('请选择');
      return false;
    }
    var tr = triggerEl.closest('tr');
    if (tr) {
      Array.from(tr.cells).forEach(function (td) {
        if (/待填报|退回/.test(td.textContent)) td.textContent = '已完成';
      });
      var opCell = tr.cells[tr.cells.length - 1];
      if (opCell) {
        opCell.innerHTML = '<a href="#" class="action-link" data-action="review-detail">查看审查详情</a> <a href="#" class="action-link" data-action="download">下载文件</a>';
      }
      persistPageState();
    }
    toast('提交成功');
    return true;
  }

  function openFlowSubmissionFillModal(el, isEdit) {
    openModal(
      isEdit ? '修改' : '填报',
      flowSubmissionFillHtml(el, { isEdit: isEdit }),
      '<button type="button" class="btn btn-primary app-modal-ok">提 交</button><button type="button" class="btn app-modal-cancel">取 消</button>',
      function () { return submitFlowSubmissionFill(el); },
      { size: 'flow-analysis', bindForm: true, afterOpen: function (m) { bindFlowSubmissionFillForm(m, isEdit); } }
    );
  }

  function flowSubmissionEditHtml(el) {
    return flowSubmissionFillHtml(el, { isEdit: true });
  }

  function resolveFlowReviewDetailYear(el) {
    var historyModal = el.closest('.feedback-detail-modal[data-year]');
    if (historyModal) return historyModal.getAttribute('data-year') || '2026';
    var tr = el.closest('tr');
    if (!tr || !tr.cells || !tr.cells[1]) return '2026';
    if (el.closest('.feedback-detail-table')) {
      var outer = document.querySelector('.feedback-detail-modal[data-year]');
      if (outer) return outer.getAttribute('data-year') || '2026';
      return '2026';
    }
    var yearOffset = tr.querySelector('.col-check') ? 1 : 0;
    var yearCell = tr.cells[yearOffset + 1] || tr.cells[1];
    return (yearCell.textContent || '2026').replace(/（.*）/, '').trim() || '2026';
  }

  function flowSubmissionReviewDetailHtml(el) {
    var year = resolveFlowReviewDetailYear(el);
    return '<div class="flow-review-detail-modal">' +
      '<div class="flow-review-detail-preview" aria-hidden="true">' +
      '<div class="flow-review-detail-preview-empty"><div class="flow-review-detail-preview-icon"></div></div>' +
      '</div>' +
      '<div class="flow-review-detail-body">' +
      '<form class="plan-form flow-review-detail-form is-vertical">' +
      '<div class="plan-form-item">' +
      '<label class="plan-form-label"><span class="req">*</span>年度</label>' +
      '<div class="plan-form-control"><input class="form-input is-readonly-field" value="' + escapeAttr(year) + '" readonly disabled></div>' +
      '</div>' +
      '<div class="plan-form-item align-top">' +
      '<label class="plan-form-label">填报文件</label>' +
      '<div class="plan-form-control">' +
      '<div class="flow-review-file-item">' +
      '<p class="flow-review-file-name"><span class="req">*</span>1、公司业务流程适用情况表</p>' +
      '<div class="flow-review-file-status">' +
      '<span class="flow-review-upload-tag">上传成功</span>' +
      '</div>' +
      '</div></div></div>' +
      '</form></div></div>';
  }

  function flowReviewDetailModalOptions() {
    return { hideFooter: true, size: 'flow-review-detail', silentOk: true };
  }

  var FLOW_PUBLISH_EXISTING_YEARS = [2026];

  function flowPublishYearHasRecord(year) {
    return FLOW_PUBLISH_EXISTING_YEARS.indexOf(Number(year)) >= 0;
  }

  function renderFlowPublishFileList(field, fileName) {
    var list = document.querySelector('[data-upload-list="' + field + '"]');
    var hidden = document.querySelector('[data-field="' + field + '"]');
    if (hidden) hidden.value = fileName || '';
    if (!list) return;
    if (!fileName) {
      list.innerHTML = '';
      return;
    }
    list.innerHTML = '<div class="flow-publish-file-item"><span class="flow-publish-file-name">' + escapeHtml(fileName) + '</span>' +
      '<button type="button" class="flow-publish-file-remove" data-action="remove-flow-publish-file" data-upload-field="' + escapeAttr(field) + '" aria-label="删除">×</button></div>';
  }

  function handleFlowPublishUpload(field) {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    input.onchange = function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ext !== 'xls' && ext !== 'xlsx') {
        toast('请上传xls或xlsx文件');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast('单个文件不得大于10M');
        return;
      }
      renderFlowPublishFileList(field, file.name);
    };
    input.click();
  }

  function submitFlowAnalysisPublish() {
    var form = document.querySelector('[data-flow-publish-form]');
    if (!form) return false;
    var vals = getModalValues(form);
    var year = vals.curYear || String(new Date().getFullYear());
    if (flowPublishYearHasRecord(year)) {
      toast('该年度已有填报记录');
      return false;
    }
    if (!vals.deadlineTime) {
      toast('请选择填报截止时间');
      return false;
    }
    if (!vals.bussFlowFile) {
      toast('请上传文件');
      return false;
    }
    if (!vals.userIds) {
      toast('请选择');
      return false;
    }
    toast('提交成功');
    setTimeout(function () {
      window.location.href = PAGE_ROUTES.flowAnalysisHistory || 'flowAnalysisHistory.html';
    }, 500);
    return false;
  }

  function initFlowAnalysisPublish() {
    if (currentPage() !== 'flowAnalysisPublish') return;
    var form = document.querySelector('[data-flow-publish-form]');
    if (!form || form.dataset.bound === '1') return;
    form.dataset.bound = '1';
    bindPickerTagsFields(form);
    var year = form.querySelector('[data-field="curYear"]')?.value || String(new Date().getFullYear());
    var warnEl = document.getElementById('flowPublishWarn');
    if (warnEl && flowPublishYearHasRecord(year)) {
      warnEl.hidden = false;
      toast('该年度已有填报记录');
    }
    form.addEventListener('click', function (e) {
      var uploadBtn = e.target.closest('[data-action="upload"][data-upload-field]');
      if (uploadBtn) {
        e.preventDefault();
        handleFlowPublishUpload(uploadBtn.getAttribute('data-upload-field'));
        return;
      }
      var removeBtn = e.target.closest('[data-action="remove-flow-publish-file"]');
      if (removeBtn) {
        e.preventDefault();
        renderFlowPublishFileList(removeBtn.getAttribute('data-upload-field'), '');
      }
    });
  }

  function syncMyNoticeReadAllButton(scope) {
    if (currentPage() !== 'myNotice') return;
    scope = scope || document;
    var btn = scope.querySelector('[data-action="read-all"]');
    var table = getTable(btn) || scope.querySelector('.data-table');
    if (!btn || !table) return;
    var headers = Array.from(table.querySelectorAll('thead th')).map(function (th) { return th.textContent.trim(); });
    var statusIdx = headers.indexOf('阅读状态');
    if (statusIdx < 0) return;
    var rows = getBodyRows(table);
    var allRead = rows.length > 0 && rows.every(function (tr) {
      return (tr.children[statusIdx]?.textContent || '').trim() === '已读';
    });
    btn.disabled = allRead;
  }

  function initMyNoticePage() {
    if (currentPage() !== 'myNotice') return;
    syncMyNoticeReadAllButton(document);
  }

  function pickerFieldControl(opts) {
    var ph = opts.placeholder || '请选择';
    var val = opts.value || '';
    var kind = opts.pickerKind || 'org-tree';
    var hasVal = val && !/^请选择|^选择/.test(val);
    var suffixIcon = opts.suffixIcon === true;
    return '<div class="picker-field is-field-picker' + (suffixIcon ? ' is-suffix-icon' : ' is-plan-dept') + '">' +
      '<input class="form-input picker-input' + (hasVal ? ' has-value' : '') + '" data-field="' + opts.name + '" data-picker-field="' + opts.name + '"' +
      ' data-picker-kind="' + kind + '"' + (opts.optionKey ? ' data-picker-options="' + opts.optionKey + '"' : '') +
      ' placeholder="' + ph + '" readonly value="' + escapeAttr(hasVal ? val : '') + '"></div>';
  }

  function instMaintainField(opts) {
    opts = Object.assign({}, opts);
    if (opts.type === 'picker' || opts.pickerKind) opts.suffixIcon = true;
    return horizontalFormField(opts);
  }

  function parseTagsValue(val) {
    if (!val) return [];
    var text = String(val).trim();
    if (!text || text === '无' || text === '-') return [];
    if (text.indexOf('\n') >= 0) {
      return text.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    }
    var bookMatches = text.match(/《[^》]+》[^《]*/g);
    if (bookMatches && bookMatches.length > 1) {
      return bookMatches.map(function (s) { return s.trim(); }).filter(Boolean);
    }
    if (text.indexOf('、') >= 0) {
      return text.split('、').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    return [text];
  }

  function pickerTagsFieldHtml(opts) {
    var tags = parseTagsValue(opts.value);
    var tagsHtml = tags.map(function (tag) {
      return '<span class="picker-tag" data-tag="' + escapeAttr(tag) + '"><span class="picker-tag-text">' + tag + '</span>' +
        '<button type="button" class="picker-tag-remove" data-action="remove-picker-tag" aria-label="删除">×</button></span>';
    }).join('');
    return '<div class="picker-tags-field" data-picker-kind="' + escapeAttr(opts.pickerKind || '') + '">' +
      '<div class="picker-tags-control" data-action="open-picker-tags" tabindex="0" role="button">' +
      '<div class="picker-tags-list">' + tagsHtml + '</div>' +
      '<span class="picker-tags-placeholder' + (tags.length ? ' is-hidden' : '') + '">' + (opts.placeholder || '请选择') + '</span>' +
      '<input type="hidden" class="picker-tags-value" data-field="' + opts.name + '" value="' + escapeAttr(tags.join('、')) + '">' +
      '</div></div>';
  }

  function getPickerTags(wrap) {
    if (!wrap) return [];
    return Array.from(wrap.querySelectorAll('.picker-tag')).map(function (tag) {
      return tag.getAttribute('data-tag') || tag.querySelector('.picker-tag-text')?.textContent?.trim() || '';
    }).filter(Boolean);
  }

  function setPickerTags(wrap, tags) {
    if (!wrap) return;
    tags = tags || [];
    var list = wrap.querySelector('.picker-tags-list');
    var hidden = wrap.querySelector('.picker-tags-value');
    var placeholder = wrap.querySelector('.picker-tags-placeholder');
    if (list) {
      list.innerHTML = tags.map(function (tag) {
        return '<span class="picker-tag" data-tag="' + escapeAttr(tag) + '"><span class="picker-tag-text">' + tag + '</span>' +
          '<button type="button" class="picker-tag-remove" data-action="remove-picker-tag" aria-label="删除">×</button></span>';
      }).join('');
    }
    if (hidden) hidden.value = tags.join('、');
    if (placeholder) placeholder.classList.toggle('is-hidden', tags.length > 0);
    wrap.classList.toggle('has-value', tags.length > 0);
    if (wrap.closest('.merge-org-form') && wrap.getAttribute('data-picker-kind') === 'merge-org-source') {
      syncMergeOrgDerivedFields(wrap.closest('#appModal') || wrap.closest('.merge-org-form'));
    }
  }

  function appendPickerTag(wrap, tag) {
    if (!wrap || !tag) return;
    var tags = getPickerTags(wrap);
    if (tags.indexOf(tag) >= 0) return;
    tags.push(tag);
    setPickerTags(wrap, tags);
  }

  var INST_NAME_BRACKETS = '《》';
  var INST_DOCNO_BRACKETS = '〔〕';

  function defaultInstitutionName(val) {
    return institutionalListValue(val) || INST_NAME_BRACKETS;
  }

  function defaultInstitutionDocNo(val) {
    return institutionalListValue(val) || INST_DOCNO_BRACKETS;
  }

  function formatInstitutionParentRuleDisplay(row) {
    if (!row) return '';
    return (row.name || '') + (row.docNo || '');
  }

  function findInstitutionPickerRow(matchText) {
    var text = (matchText || '').trim();
    if (!text || text === '其它') return null;
    var rows = getPickerRows('institutionPickerRows') || [];
    return rows.find(function (row) {
      var display = formatInstitutionParentRuleDisplay(row);
      return text === row.name || text === display || text.indexOf(row.name) === 0 || display.indexOf(text) === 0;
    }) || null;
  }

  function resolveRuleParentRuleDisplay(cellValue) {
    var name = institutionalListValue(cellValue);
    if (!name || name === '其它') return name;
    var row = findInstitutionPickerRow(name);
    return row ? formatInstitutionParentRuleDisplay(row) : name;
  }

  function inferRuleBizPlateFromInstRow(row) {
    if (!row) return '';
    var map = { '集团公司': '战略管理', '分公司': '管理支持', '所属单位': '核心业务' };
    return map[row.level] || '管理支持';
  }

  function inferRuleCategoryFromInstRow(row) {
    if (!row) return '';
    var map = { '一般': '行政制度', '重要': '行政制度', '重大': '党建制度' };
    return map[row.nature] || '行政制度';
  }

  function syncRuleFieldsFromInstitution(modal, instRow) {
    var form = modal?.querySelector('.maintain-form-rule');
    if (!form || !instRow) return;
    setMaintainFormFieldValue(form, 'parentRule', formatInstitutionParentRuleDisplay(instRow));
    setMaintainFormFieldValue(form, 'bizPlate', inferRuleBizPlateFromInstRow(instRow));
    setMaintainFormFieldValue(form, 'category', inferRuleCategoryFromInstRow(instRow));
  }

  function applyRuleParentInstitutionPick(parentModal, selectedName) {
    var row = findInstitutionPickerRow(selectedName);
    if (!row || !parentModal) return selectedName;
    syncRuleFieldsFromInstitution(parentModal, row);
    return formatInstitutionParentRuleDisplay(row);
  }

  function formatRuleOtherParentDisplay(vals) {
    if (!vals) return '';
    var name = (vals.name || '').trim();
    var docNo = (vals.docNo || '').trim();
    if (!name || name === INST_NAME_BRACKETS) return '';
    if (!docNo || docNo === INST_DOCNO_BRACKETS) return name;
    return name + docNo;
  }

  function setMaintainFormFieldValue(form, field, value) {
    if (!form) return;
    var el = form.querySelector('[data-field="' + field + '"]');
    if (!el) return;
    var text = value || '';
    el.value = text;
    el.classList.toggle('has-value', !!text.trim());
    if (el.tagName === 'SELECT') {
      refreshCustomSelectUI(el);
      return;
    }
    var counter = form.querySelector('.input-char-count[data-for="' + field + '"]');
    if (counter && el.maxLength > 0) counter.textContent = String(text.length) + ' / ' + el.maxLength;
    var clearBtn = el.closest('.input-with-count')?.querySelector('[data-action="clear-input-field"]');
    if (clearBtn) clearBtn.hidden = !text.trim();
  }

  function getInstitutionalRowMeta(tr) {
    if (!tr) return {};
    var raw = tr.getAttribute('data-inst-meta');
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch (_) {
      return {};
    }
  }

  function institutionalListValue(val) {
    var s = plainCell(val);
    if (!s || s === '无' || s === '-' || s === '/') return '';
    return s;
  }

  function inferInstitutionalBizResource(cells) {
    var plate = institutionalListValue(cells[5]);
    var map = {
      '管理支持': '8.造价管理',
      '核心业务': '4.1.1矿权管理',
      '战略管理': '1.1.1公司章程',
      '党建业务': '2.1战略及政策研究',
    };
    return map[plate] || '8.造价管理';
  }

  function buildInstitutionalPrefill(cells, tr, options) {
    cells = cells || [];
    options = options || {};
    var meta = getInstitutionalRowMeta(tr);
    var isRevise = !!options.revise;
    var isNew = !!options.isNew;
    var bizPlate = institutionalListValue(cells[5]);
    var bizResource = meta.bizResource || inferInstitutionalBizResource(cells);
    if (!bizPlate && bizResource && typeof getBizResourcePlateByTitle === 'function') {
      bizPlate = getBizResourcePlateByTitle(bizResource) || '';
    }
    return {
      oldName: institutionalListValue(cells[0]),
      oldDocNo: institutionalListValue(cells[1]),
      name: isRevise ? '' : institutionalListValue(cells[0]),
      docNo: isRevise ? '' : institutionalListValue(cells[1]),
      publishTime: institutionalListValue(cells[10]),
      category: institutionalListValue(cells[2]) || (isNew ? '行政制度' : ''),
      nature: institutionalListValue(cells[6]) || (isNew ? '一般' : ''),
      relatedPlan: meta.relatedPlan || '',
      flow: institutionalListValue(cells[4]),
      dept: institutionalListValue(cells[8]),
      greater: institutionalListValue(cells[3]),
      bizResource: bizResource,
      bizPlate: bizPlate,
      ruleUnit: meta.ruleUnit || institutionalListValue(cells[7]),
      publicType: institutionalListValue(cells[9]) || (isNew ? '公开' : ''),
    };
  }

  function hydrateInstitutionalMaintainForm(modal, prefill) {
    if (!modal || !prefill) return;
    if (prefill.publishTime) {
      var dateField = modal.querySelector('[data-field="publishTime"]');
      var datePicker = dateField?.closest('.date-range-picker');
      if (datePicker && window.DateRangePicker) {
        DateRangePicker.setValue(datePicker, prefill.publishTime, '');
      } else if (dateField) {
        dateField.value = prefill.publishTime;
      }
    }
    if (prefill.bizResource) {
      var bizWrap = modal.querySelector('.biz-tree-select');
      var bizInput = bizWrap?.querySelector('.biz-tree-select-input');
      if (bizInput) bizInput.value = prefill.bizResource;
      syncBizResourceTreeSelectUi(bizWrap);
      syncBizPlateField(modal, prefill.bizPlate || '');
    } else if (prefill.bizPlate) {
      syncBizPlateField(modal, prefill.bizPlate);
    }
    modal.querySelectorAll('.picker-tags-field').forEach(function (wrap) {
      var hidden = wrap.querySelector('.picker-tags-value');
      if (!hidden) return;
      var field = hidden.getAttribute('data-field');
      var val = prefill[field];
      if (val) setPickerTags(wrap, parseTagsValue(val));
    });
    modal.querySelectorAll('.picker-input[data-field]').forEach(function (input) {
      var field = input.getAttribute('data-field');
      var val = prefill[field];
      if (!val) return;
      input.value = val;
      input.classList.add('has-value');
    });
    modal.querySelectorAll('.plan-form .form-select').forEach(function (sel) {
      syncSelectValueClass(sel);
    });
  }

  function institutionalReviseFormHtml(prefill) {
    prefill = prefill || {};
    var opt = { required: false };
    return '<form class="plan-form maintain-form maintain-form-inst maintain-form-revise">' +
      instMaintainField({ name: 'oldName', label: '修订前制度名称', type: 'textarea-readonly', value: prefill.oldName, span: 2 }) +
      instMaintainField({ name: 'name', label: '制度名称', value: INST_NAME_BRACKETS, maxlength: 50, span: 2, placeholder: '请输入' }) +
      instMaintainField({ name: 'oldDocNo', label: '修订前制度文号', type: 'textarea-readonly', value: prefill.oldDocNo, span: 2 }) +
      instMaintainField({ name: 'docNo', label: '制度文号', value: INST_DOCNO_BRACKETS, maxlength: 30, span: 2, placeholder: '请输入' }) +
      instMaintainField(Object.assign({ name: 'publishTime', label: '发布时间', type: 'date', value: prefill.publishTime || '', placeholder: '请选择日期' }, opt)) +
      instMaintainField({ name: 'category', label: '制度分类', type: 'select', optionKey: 'ruleCategory', value: prefill.category || '' }) +
      instMaintainField({ name: 'nature', label: '制度性质', type: 'select', optionKey: 'institutionalNature', value: prefill.nature || '' }) +
      instMaintainField({ name: 'relatedPlan', label: '对应计划', type: 'picker', pickerKind: 'related-plan', value: prefill.relatedPlan || '', placeholder: '请选择' }) +
      instMaintainField(Object.assign({ name: 'flow', label: '业务流程', type: 'tags', pickerKind: 'flow', value: prefill.flow || '', placeholder: '请选择' }, opt)) +
      instMaintainField({ name: 'dept', label: '归口部门', type: 'picker', pickerKind: 'org-tree', value: prefill.dept || '', placeholder: '请选择' }) +
      instMaintainField(Object.assign({ name: 'greater', label: '上位制度', type: 'tags', pickerKind: 'greater-institution', value: prefill.greater || '', placeholder: '请选择', span: 2 }, opt)) +
      instMaintainField({ name: 'bizResource', label: '业务能力类别', type: 'tree-select', treeSelectKind: 'biz-resource', value: prefill.bizResource || '', placeholder: '请选择业务能力类别' }) +
      instMaintainField(Object.assign({ name: 'bizPlate', label: '业务板块', type: 'readonly', value: prefill.bizPlate || '', placeholder: '请选择' }, opt)) +
      instMaintainField(Object.assign({ name: 'ruleUnit', label: '创建细则单位', type: 'tags', pickerKind: 'rule-unit', value: prefill.ruleUnit || '', placeholder: '请选择细则单位' }, opt)) +
      instMaintainField({ name: 'publicType', label: '公开类型', type: 'select', optionKey: 'institutionalPublic', value: prefill.publicType || '' }) +
      '</form>';
  }

  function institutionalMaintainFormHtml(prefill, options) {
    prefill = prefill || {};
    options = options || {};
    var isNew = !!options.isNew;
    var opt = { required: false };
    return '<form class="plan-form maintain-form maintain-form-inst">' +
      instMaintainField({ name: 'name', label: '制度名称', value: defaultInstitutionName(isNew ? '' : prefill.name), maxlength: 50, span: 2, placeholder: '请输入制度名称' }) +
      instMaintainField({ name: 'docNo', label: '制度文号', value: defaultInstitutionDocNo(isNew ? '' : prefill.docNo), maxlength: 50, span: 2, placeholder: '请输入制度文号' }) +
      instMaintainField(Object.assign({ name: 'publishTime', label: '发布时间', type: 'date', value: prefill.publishTime || '', placeholder: '请选择日期' }, opt)) +
      instMaintainField({ name: 'category', label: '制度分类', type: 'select', optionKey: 'ruleCategory', value: prefill.category || (isNew ? '行政制度' : '') }) +
      instMaintainField({ name: 'nature', label: '制度性质', type: 'select', optionKey: 'institutionalNature', value: prefill.nature || (isNew ? '一般' : '') }) +
      instMaintainField({ name: 'relatedPlan', label: '对应计划', type: 'picker', pickerKind: 'related-plan', value: prefill.relatedPlan || '', placeholder: '请选择' }) +
      instMaintainField(Object.assign({ name: 'flow', label: '业务流程', type: 'picker', pickerKind: 'flow', value: prefill.flow || '', placeholder: '请选择' }, opt)) +
      instMaintainField({ name: 'dept', label: '归口部门', type: 'picker', pickerKind: 'org-tree', value: prefill.dept || '', placeholder: '请选择' }) +
      instMaintainField(Object.assign({ name: 'greater', label: '上位制度', type: 'picker', pickerKind: 'greater-institution', value: prefill.greater || '', placeholder: '请选择', span: 2 }, opt)) +
      instMaintainField({ name: 'bizResource', label: '业务能力类别', type: 'tree-select', treeSelectKind: 'biz-resource', value: prefill.bizResource || '', placeholder: '请选择业务能力类别' }) +
      instMaintainField(Object.assign({ name: 'bizPlate', label: '业务板块', type: 'readonly', value: prefill.bizPlate || '', placeholder: '请选择' }, opt)) +
      instMaintainField(Object.assign({ name: 'ruleUnit', label: '创建细则单位', type: 'picker', pickerKind: 'rule-unit', value: prefill.ruleUnit || '', placeholder: '请选择细则单位' }, opt)) +
      instMaintainField({ name: 'publicType', label: '公开类型', type: 'select', optionKey: 'institutionalPublic', value: prefill.publicType || (isNew ? '公开' : '') }) +
      '</form>';
  }

  function validateInstitutionalMaintain(vals) {
    if (!vals.name) { toast('请填写制度名称'); return false; }
    if (!vals.docNo) { toast('请填写制度文号'); return false; }
    if (!vals.category) { toast('请选择制度分类'); return false; }
    if (!vals.nature) { toast('请选择制度性质'); return false; }
    if (!vals.relatedPlan || /^请选择/.test(vals.relatedPlan)) { toast('请选择对应计划'); return false; }
    if (!vals.dept || /^请选择/.test(vals.dept)) { toast('请选择归口部门'); return false; }
    if (!vals.bizResource || /^请选择/.test(vals.bizResource)) { toast('请选择业务能力类别'); return false; }
    if (!vals.bizPlate) { toast('请选择业务能力类别'); return false; }
    if (!vals.publicType || /^请选择/.test(vals.publicType)) { toast('请选择公开类型'); return false; }
    return true;
  }

  function horizontalFormField(opts) {
    var req = opts.required !== false ? '<span class="req">*</span>' : '';
    var control = '';
    var val = opts.value || '';
    var selectOptions = resolveFieldOptions(opts);
    if (opts.type === 'static') {
      control = '<span class="plan-static-value" data-static-field="' + (opts.name || 'planType') + '">' + (opts.value || '') + '</span>';
    } else if (opts.type === 'textarea-readonly') {
      control = '<textarea class="form-input is-readonly-field" data-field="' + opts.name + '" readonly disabled rows="2">' + escapeAttr(val) + '</textarea>';
    } else if (opts.type === 'tags') {
      control = pickerTagsFieldHtml(opts);
    } else if (opts.type === 'readonly') {
      var derivedCls = opts.derivedFrom ? ' is-derived-field' : '';
      var derivedAttr = opts.derivedFrom ? ' data-derived-from="' + opts.derivedFrom + '"' : '';
      control = '<input class="form-input is-readonly-field' + derivedCls + '" data-field="' + opts.name + '" readonly disabled placeholder="' + (opts.placeholder || '') + '" value="' + escapeAttr(val) + '"' + derivedAttr + '>';
    } else if (opts.type === 'tree-select') {
      control = bizResourceTreeSelectHtml(opts);
    } else if (opts.type === 'select') {
      control = '<select class="form-select" data-field="' + opts.name + '">' +
        selectOptions.map(function (o) {
          var isPlaceholder = /^请选择|^选择/.test(o);
          var selected = val ? (o === val) : isPlaceholder;
          return '<option' + (selected ? ' selected' : '') + (isPlaceholder && !val ? ' disabled' : '') + '>' + o + '</option>';
        }).join('') + '</select>';
    } else if (opts.type === 'picker' || opts.type === 'dept-picker') {
      control = pickerFieldControl({
        name: opts.name,
        placeholder: opts.placeholder || (opts.pickerKind === 'institution' ? '选择制度' : opts.pickerKind === 'flow' ? '选择流程' : '请选择'),
        pickerKind: opts.pickerKind || ((opts.type === 'dept-picker' || /部门|归口/.test(opts.label || '')) ? 'org-tree' : undefined),
        optionKey: opts.optionKey,
        value: val,
        suffixIcon: opts.suffixIcon,
      });
    } else if (opts.type === 'date') {
      control = window.DateRangePicker
        ? DateRangePicker.singleHtml({ field: opts.name, value: val, placeholder: opts.placeholder || '请选择日期', width: '100%' })
        : '<input class="form-input" type="date" data-field="' + opts.name + '" value="' + escapeAttr(opts.value || '') + '">';
    } else if (opts.type === 'textarea') {
      control = '<textarea class="form-input" rows="4" data-field="' + opts.name + '" placeholder="' + (opts.placeholder || '') + '">' + escapeAttr(val) + '</textarea>';
    } else {
      var maxAttr = opts.maxlength ? ' maxlength="' + opts.maxlength + '"' : '';
      var counter = opts.maxlength
        ? '<span class="input-char-count" data-for="' + opts.name + '">' + String(val.length) + ' / ' + opts.maxlength + '</span>'
        : '';
      var clearBtn = opts.allowClear
        ? '<button type="button" class="input-field-clear" data-action="clear-input-field" data-clear-field="' + opts.name + '" aria-label="清除">×</button>'
        : '';
      control = '<div class="input-with-count' + (opts.allowClear ? ' has-clear' : '') + '"><input class="form-input" type="text" data-field="' + opts.name + '" placeholder="' + (opts.placeholder || '') + '" value="' + escapeAttr(val) + '"' + maxAttr + '>' + clearBtn + counter + '</div>';
    }
    return '<div class="plan-form-item' + (opts.span === 2 ? ' is-span-full' : '') + (opts.type === 'textarea-readonly' ? ' align-top' : '') + '"><label class="plan-form-label">' + req + opts.label + '</label><div class="plan-form-control">' + control + '</div></div>';
  }

  function modalFooterCancelOk(okText) {
    return '<button type="button" class="btn app-modal-cancel">取 消</button><button type="button" class="btn btn-primary app-modal-ok">' + (okText || '确 定') + '</button>';
  }

  function mergeOrgFormHtml() {
    return '<form class="plan-form merge-org-form">' +
      horizontalFormField({ name: 'sources', label: '选择合并机构', type: 'tags', pickerKind: 'merge-org-source', placeholder: '请选择' }) +
      horizontalFormField({ name: 'mergedName', label: '目标机构名称', placeholder: '请输入目标机构名称', maxlength: 30 }) +
      horizontalFormField({ name: 'orgId', label: '组织机构ID', placeholder: '请输入组织机构ID', required: false }) +
      horizontalFormField({ name: 'parentOrg', label: '上级机构', placeholder: '', required: false }) +
      horizontalFormField({ name: 'sort', label: '排序', placeholder: '请输入数字', required: false }) +
      '</form>';
  }

  function syncMergeOrgDerivedFields(modal) {
    var form = modal?.querySelector?.('.merge-org-form') || modal;
    if (!form || !form.classList.contains('merge-org-form')) return;
    var sources = parseTagsValue(form.querySelector('[data-field="sources"]')?.value || '');
    var parentInput = form.querySelector('[data-field="parentOrg"]');
    if (!parentInput) return;
    if (!sources.length) {
      parentInput.value = '';
      return;
    }
    var tree = getDeptTreeState();
    var matches = findOrgNodesByTitles(tree, sources);
    if (!matches.length) {
      parentInput.value = '';
      return;
    }
    var parentTitles = matches.map(function (m) {
      var parts = m.pathParts || [];
      return parts.length >= 2 ? parts[parts.length - 2] : '';
    }).filter(Boolean);
    var uniqueParents = parentTitles.filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    parentInput.value = uniqueParents.length === 1
      ? uniqueParents[0]
      : (matches[0].pathParts.slice(0, -1).pop() || '');
  }

  function bindMergeOrgForm(modal) {
    if (!modal) return;
    bindPlanFormModal(modal);
    bindPickerTagsFields(modal);
    syncMergeOrgDerivedFields(modal);
    modal.querySelector('.merge-org-form')?.addEventListener('click', function (e) {
      if (e.target.closest('[data-action="remove-picker-tag"]')) {
        setTimeout(function () { syncMergeOrgDerivedFields(modal); }, 0);
      }
    });
  }

  function deptChangeFormHtml(meta) {
    meta = meta || {};
    return '<form class="plan-form dept-change-form">' +
      horizontalFormField({ name: 'currentDept', label: '当前机构', type: 'readonly', value: meta.title || '', required: false }) +
      horizontalFormField({ name: 'currentParent', label: '所属父级机构', type: 'readonly', value: meta.parent || '', required: false }) +
      horizontalFormField({ name: 'changeTo', label: '变更至', type: 'picker', pickerKind: 'org-tree', placeholder: '请选择' }) +
      '</form>';
  }

  function modalFooterConfirmDanger() {
    return '<button type="button" class="btn app-modal-cancel">取 消</button><button type="button" class="btn btn-danger app-modal-ok">确 定</button>';
  }

  function systemConfirmBodyHtml(content) {
    return '<div class="app-modal-confirm"><div class="app-modal-confirm-body">' +
      '<span class="app-modal-confirm-icon" aria-hidden="true">!</span>' +
      '<div class="app-modal-confirm-text">' +
      '<div class="app-modal-confirm-title">系统提示</div>' +
      '<div class="app-modal-confirm-content">' + content + '</div>' +
      '</div></div></div>';
  }

  function openSystemConfirmModal(content, onOk, options) {
    options = options || {};
    openModal('', systemConfirmBodyHtml(content), options.footerHtml || modalFooterConfirmDanger(), onOk, {
      size: 'confirm',
      confirm: true,
      bindForm: false,
    });
  }

  function ensureActionPopconfirm() {
    var pop = document.getElementById('actionPopconfirm');
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'actionPopconfirm';
    pop.className = 'action-popconfirm';
    pop.hidden = true;
    pop.innerHTML = '<div class="action-popconfirm-inner">' +
      '<div class="action-popconfirm-body">' +
      '<span class="action-popconfirm-icon" aria-hidden="true">!</span>' +
      '<span class="action-popconfirm-title"></span></div>' +
      '<div class="action-popconfirm-btns">' +
      '<button type="button" class="btn" data-popconfirm-action="cancel">取消</button>' +
      '<button type="button" class="btn btn-primary" data-popconfirm-action="ok">确定</button>' +
      '</div></div><span class="action-popconfirm-arrow" aria-hidden="true"></span>';
    document.body.appendChild(pop);
    pop.querySelector('[data-popconfirm-action="cancel"]').addEventListener('click', function (e) {
      e.preventDefault();
      closeActionPopconfirm();
    });
    pop.querySelector('[data-popconfirm-action="ok"]').addEventListener('click', function (e) {
      e.preventDefault();
      var ok = pop._onOk;
      closeActionPopconfirm();
      if (typeof ok === 'function') ok();
    });
    return pop;
  }

  function closeActionPopconfirm() {
    var pop = document.getElementById('actionPopconfirm');
    if (!pop) return;
    pop.hidden = true;
    pop._anchor = null;
    pop._onOk = null;
    if (pop._reposition) {
      window.removeEventListener('resize', pop._reposition);
      window.removeEventListener('scroll', pop._reposition, true);
      pop._reposition = null;
    }
    if (document._popconfirmOutsideClick) {
      document.removeEventListener('mousedown', document._popconfirmOutsideClick);
      document._popconfirmOutsideClick = null;
    }
  }

  function positionActionPopconfirm(pop, anchorEl) {
    if (!pop || !anchorEl) return;
    pop.hidden = false;
    pop.style.visibility = 'hidden';
    pop.style.left = '0';
    pop.style.top = '0';
    var rect = anchorEl.getBoundingClientRect();
    var width = pop.offsetWidth;
    var height = pop.offsetHeight;
    var left = rect.left + rect.width / 2 - width / 2;
    var top = rect.top - height - 10;
    if (top < 8) top = rect.bottom + 10;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    top = Math.max(8, Math.min(top, window.innerHeight - height - 8));
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    pop.style.visibility = '';
  }

  function openActionPopconfirm(anchorEl, message, onOk) {
    if (!anchorEl) return;
    closeActionPopconfirm();
    var pop = ensureActionPopconfirm();
    pop.querySelector('.action-popconfirm-title').textContent = message || '确认删除该通知?';
    pop._anchor = anchorEl;
    pop._onOk = onOk || null;
    positionActionPopconfirm(pop, anchorEl);
    pop._reposition = function () {
      if (pop._anchor) positionActionPopconfirm(pop, pop._anchor);
    };
    window.addEventListener('resize', pop._reposition);
    window.addEventListener('scroll', pop._reposition, true);
    document._popconfirmOutsideClick = function (e) {
      if (pop.contains(e.target) || anchorEl.contains(e.target)) return;
      closeActionPopconfirm();
    };
    setTimeout(function () {
      document.addEventListener('mousedown', document._popconfirmOutsideClick);
    }, 0);
  }

  function deptDeleteConfirmText(meta) {
    var name = (meta && meta.title) ? meta.title : '';
    return '是否确认删除机构——' + name;
  }

  function greaterAbolishConfirmText(cells) {
    var name = plainCell(cells[0]) || '';
    var docNo = plainCell(cells[1]) || '';
    return '是否确认作废上位制度名称为:' + name + '、上位制度文号为:' + docNo + '的数据项？';
  }

  function ruleDeleteConfirmText(cells) {
    var name = institutionalListValue(cells[0]) || plainCell(cells[0]) || '';
    var docNo = institutionalListValue(cells[1]) || plainCell(cells[1]) || '';
    return '是否确认删除细则名称为:' + name + ', 细则文号为:' + docNo + '的数据项?';
  }

  function planRadioGroupHtml(name, label, options, defaultVal, required) {
    var req = required !== false ? '<span class="req">*</span>' : '';
    var radios = options.map(function (o) {
      return '<label class="notice-radio"><input type="radio" name="modal_' + name + '" data-field="' + name + '" value="' + o + '"' + (o === defaultVal ? ' checked' : '') + '><span class="notice-radio-mark"></span><span class="notice-radio-text">' + o + '</span></label>';
    }).join('');
    return '<div class="plan-form-item"><label class="plan-form-label">' + req + label + '</label><div class="plan-form-control"><div class="notice-radio-group">' + radios + '</div></div></div>';
  }

  function noticeRecipientPickerItem(label, fieldOpts, hint) {
    var picker = pickerFieldControl({
      name: fieldOpts.name,
      placeholder: fieldOpts.placeholder || '请选择',
      pickerKind: fieldOpts.pickerKind,
      optionKey: fieldOpts.optionKey,
    });
    var hintHtml = hint ? '<p class="notice-field-hint">' + hint + '</p>' : '';
    return '<div class="plan-form-item notice-recipient-field">' +
      '<label class="plan-form-label"><span class="req">*</span>' + label + '</label>' +
      '<div class="plan-form-control">' + picker + hintHtml + '</div></div>';
  }

  function noticePublishModalHtml() {
    return '<form class="plan-form notice-publish-form">' +
      planRadioGroupHtml('noticeLevel', '通知层级', ['集团公司', '分公司'], '分公司') +
      horizontalFormField({ name: 'type', label: '类型', type: 'select', optionKey: 'noticeType' }) +
      planRadioGroupHtml('recipientScope', '收件人', ['所有人', '按部门', '指定用户'], '所有人') +
      '<div class="notice-recipient-extra is-hidden" data-recipient-mode="dept">' +
      noticeRecipientPickerItem('选择部门', { name: 'dept', pickerKind: 'notice-dept', placeholder: '请选择部门' }, '含所选部门的所有子部门') +
      '</div>' +
      '<div class="notice-recipient-extra is-hidden" data-recipient-mode="user">' +
      noticeRecipientPickerItem('选择用户', { name: 'users', pickerKind: 'notice-user', optionKey: 'noticeUsers', placeholder: '请选择用户' }) +
      '</div>' +
      horizontalFormField({ name: 'title', label: '通知标题', placeholder: '请输入通知标题', maxlength: 100 }) +
      '<div class="plan-form-item align-top"><label class="plan-form-label"><span class="req">*</span>通知内容</label><div class="plan-form-control"><textarea class="form-input" rows="4" data-field="content" placeholder="请输入通知内容"></textarea></div></div>' +
      '<div class="plan-form-item"><label class="plan-form-label">截止时间</label><div class="plan-form-control">' +
      (window.DateRangePicker
        ? DateRangePicker.singleHtml({ field: 'deadline', placeholder: '请选择日期', width: '100%' })
        : '<input class="form-input" type="date" data-field="deadline">') +
      '<p class="notice-field-hint">非必填，留空表示永不过期</p></div></div>' +
      '</form>';
  }

  function bindNoticePublishForm(modal) {
    if (!modal) return;
    function updateRecipient() {
      var val = modal.querySelector('input[data-field="recipientScope"]:checked')?.value || '所有人';
      var map = { '所有人': 'all', '按部门': 'dept', '指定用户': 'user' };
      var mode = map[val] || 'all';
      modal.querySelectorAll('.notice-recipient-extra').forEach(function (block) {
        block.classList.toggle('is-hidden', block.getAttribute('data-recipient-mode') !== mode);
      });
    }
    modal.querySelectorAll('input[data-field="recipientScope"]').forEach(function (r) {
      r.addEventListener('change', updateRecipient);
    });
    updateRecipient();
    var titleInput = modal.querySelector('[data-field="title"]');
    var counter = modal.querySelector('.input-char-count[data-for="title"]');
    if (titleInput && counter) {
      function upd() { counter.textContent = titleInput.value.length + ' / ' + (titleInput.maxLength || 100); }
      titleInput.addEventListener('input', upd);
      upd();
    }
  }

  function getNoticeRowData(el) {
    var tr = el.closest('tr');
    if (!tr) return null;
    var cells = Array.from(tr.cells).map(function (c) { return c.textContent.trim(); });
    return {
      type: cells[1] || '',
      publisher: cells[2] || '',
      title: cells[3] || '',
      content: cells[4] || '',
      publishTime: cells[5] || '',
      deadline: cells[6] || '-',
      recipients: tr.getAttribute('data-recipients') || 'system、唐燕',
      status: tr.getAttribute('data-status') || '有效',
      readCount: tr.getAttribute('data-read-count') || '0',
      noticeLevel: tr.getAttribute('data-notice-level') || '',
    };
  }

  function formatNoticeTableCells(seq, type, publisher, title, content, publishTime, deadline) {
    title = String(title || '').trim();
    content = String(content || '').trim();
    return [
      String(seq),
      type,
      publisher,
      '<span class="cell-ellipsis-text" title="' + escapeAttr(title) + '">' + escapeHtml(title) + '</span>',
      '<span class="cell-ellipsis-text" title="' + escapeAttr(content) + '">' + escapeHtml(content) + '</span>',
      publishTime,
      deadline || '-',
      '<a href="#" class="action-link" data-action="detail">详情</a> <a href="#" class="action-link action-link-danger" data-action="delete">删除</a>',
    ];
  }

  function getMyNoticeRowData(el) {
    var tr = el.closest('tr');
    if (!tr) return null;
    var cells = Array.from(tr.cells).map(function (c) { return c.textContent.trim(); });
    return {
      noticeLevel: tr.getAttribute('data-notice-level') || '分公司',
      type: cells[1] || '',
      title: cells[2] || '',
      content: cells[3] || '',
      publisher: cells[4] || '',
      publishTime: cells[5] || '',
      deadline: cells[6] || '-',
      readStatus: cells[7] || '',
      status: tr.getAttribute('data-status') || (cells[7] === '已读' ? '有效' : '有效'),
    };
  }

  var ICON_DOWNLOAD = '<svg class="import-plan-svg" viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M505.7 661a8 8 0 0012.6 0l112-141.7c4.1-5.2.4-12.9-6.3-12.9h-74.1V168c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v338.3H400c-6.7 0-10.4 7.7-6.3 12.9l112 141.8zM878 626h-60c-4.4 0-8 3.6-8 8v154H214V634c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v198c0 17.7 14.3 32 32 32h684c17.7 0 32-14.3 32-32V634c0-4.4-3.6-8-8-8z"></path></svg>';
  var ICON_EXCEL = '<svg class="import-plan-svg" viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M854.6 288.6L639.4 73.4c-6-6-14.1-9.4-22.6-9.4H192c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V311.3c0-8.5-3.4-16.7-9.4-22.7zM790.2 326H602V137.8L790.2 326zm1.8 562H232V136h302v216a42 42 0 0042 42h216v494zM514.1 580.1l-61.8-102.4c-2.2-3.6-6.1-5.8-10.3-5.8h-38.4c-2.3 0-4.5.6-6.4 1.9-5.6 3.5-7.3 10.9-3.7 16.6l82.3 130.4-83.4 132.8a12.04 12.04 0 0010.2 18.4h34.5c4.2 0 8-2.2 10.2-5.7L510 664.8l62.3 101.4c2.2 3.6 6.1 5.7 10.2 5.7H620c2.3 0 4.5-.7 6.5-1.9 5.6-3.6 7.2-11 3.6-16.6l-84-130.4 85.3-132.5a12.04 12.04 0 00-10.1-18.5h-35.7c-4.2 0-8.1 2.2-10.3 5.8l-61.2 102.3z"></path></svg>';

  function importPlanModalHtml(planKind) {
    var isFlow = planKind === 'unitDeclaration';
    var planName = isFlow ? '流程计划' : '制度计划';
    return '<div class="import-plan-modal">' +
      '<div class="import-plan-tip">请先点击模板下载按钮，根据模板文件埴入对应数据,请上传大小不超过<strong>80MB</strong>的文件,目前仅支持<strong>xlsx格式文件</strong>。</div>' +
      '<div class="import-plan-row"><span class="import-plan-label">' + planName + '</span>' +
      '<button type="button" class="btn btn-primary import-plan-btn" data-action="import-template-download">' + ICON_DOWNLOAD + '<span>模板下载</span></button></div>' +
      '<div class="import-plan-row"><span class="import-plan-label">' + planName + '导入</span>' +
      '<button type="button" class="btn btn-primary import-plan-btn" data-action="import-pick-file">' + ICON_EXCEL + '<span>选择文件</span></button>' +
      '<input type="file" class="import-file-input" accept=".xlsx,.xls" hidden></div></div>';
  }

  function maintainImportTemplateModalHtml() {
    return '<div class="import-plan-modal">' +
      '<div class="import-plan-tip">请先点击模板下载按钮，根据模板文件植入对应数据，请上传大小不超过<strong>80MB</strong>的文件，目前仅支持<strong>xlsx格式文件</strong>。</div>' +
      '<div class="import-plan-row"><span class="import-plan-label">模板下载</span>' +
      '<button type="button" class="btn btn-primary import-plan-btn" data-action="import-template-download">' + ICON_DOWNLOAD + '<span>模板下载</span></button></div>' +
      '<div class="import-plan-row"><span class="import-plan-label">模板导入</span>' +
      '<button type="button" class="btn btn-primary import-plan-btn" data-action="import-pick-file">' + ICON_EXCEL + '<span>选择文件</span></button>' +
      '<input type="file" class="import-file-input" accept=".xlsx,.xls" hidden></div></div>';
  }

  function maintainImportFileModalHtml(page) {
    var tips = {
      greater: [
        { type: 'box', text: '只能上传1个文件，请上传大小不超过 500MB 的文件,目前仅支持zip格式文件。' },
      ],
      institutional: [
        { type: 'box', text: '只支持多个制度文件打成压缩包上传，压缩包中文件夹名称以制度名称+制度文号命名，文件夹中包含制度正文、通知、附件等，请上传大小不超过 500MB，格式为zip的文件。' },
      ],
      flow: [
        { type: 'box', text: '上传流程文件时，如果一个流程对应多个文件，请打成压缩包，单个文件名称必须保持和流程名称一致!支持同时修订多个流程对应的文件。' },
        { type: 'note', text: '只能上传1个文件，请上传大小不超过 500MB 的文件,目前仅支持zip格式文件。' },
      ],
      rule: [
        { type: 'box', text: '只支持多个制度文件打成压缩包上传，压缩包中文件夹名称以制度名称+制度文号命名，文件夹中包含制度正文、通知、附件等，请上传大小不超过 500MB，格式为zip的文件。' },
      ],
    };
    var accepts = { greater: '.zip,.rar', flow: '.zip', institutional: '.zip', rule: '.zip' };
    var items = tips[page] || tips.institutional;
    var accept = accepts[page] || '.zip';
    return '<div class="import-file-modal">' + items.map(function (item) {
      return item.type === 'note'
        ? '<div class="import-file-tip-note">' + item.text + '</div>'
        : '<div class="import-file-tip">' + item.text + '</div>';
    }).join('') +
      '<div class="import-file-row"><span class="import-file-label">导入文件</span>' +
      '<button type="button" class="btn btn-primary import-plan-btn" data-action="import-pick-file">' + ICON_EXCEL + '<span>选择文件</span></button>' +
      '<input type="file" class="import-file-input" accept="' + accept + '" hidden></div></div>';
  }

  var MAINTAIN_IMPORT_FILE_TITLES = {
    greater: '上位制度导入文件',
    institutional: '导入文件',
    flow: '导入文件',
    rule: '导入文件',
  };

  var MAINTAIN_IMPORT_TEMPLATE_TITLES = {
    greater: '上位制度导入模板',
    institutional: '导入模板',
    flow: '导入模板',
    rule: '导入模板',
  };

  function openImportModal(title, bodyHtml, size) {
    openModal(title, bodyHtml, '', null, {
      size: size || 'import',
      hideFooter: true,
      bindForm: false,
      silentOk: true,
    });
  }

  function isToolbarAction(el) {
    return !el.closest('tr') && !el.closest('.reg-row');
  }

  function getTableRowCells(el) {
    var tr = el && el.tagName === 'TR' ? el : el.closest('tr');
    return tr ? Array.from(tr.cells).map(function (c) { return c.textContent.trim(); }) : [];
  }

  function getMaintainTableRowCells(el) {
    var cells = getTableRowCells(el);
    var tr = el && el.tagName === 'TR' ? el : el.closest('tr');
    if (tr && tr.querySelector('.col-check')) return cells.slice(1);
    return cells;
  }

  function getToolbarSelectedRows(el) {
    return getSelectedTableRows(el);
  }

  function updateMaintainToolbarState(scope) {
    var page = document.body.dataset.page || '';
    if (['institutional', 'rule', 'flow'].indexOf(page) < 0) return;
    scope = scope?.closest('.pro_table, .content-view, main') || scope || document;
    var bar = scope.querySelector('.bar-main');
    if (!bar) return;
    var count = getSelectedTableRows(scope).length;
    var reviseBtn = bar.querySelector('[data-action="revise"]');
    var abolishBtn = bar.querySelector('[data-action="abolish"]');
    var enabled = count > 0;
    if (reviseBtn) reviseBtn.disabled = !enabled;
    if (abolishBtn) abolishBtn.disabled = !enabled;
  }

  function markMaintainRowsAbolished(rows, scope) {
    rows.forEach(function (tr) {
      var statusCell = Array.from(tr.children).find(function (td) { return /有效|进行中|待审查|待填报/.test(td.textContent); });
      if (statusCell) statusCell.innerHTML = '<span style="color:#999">作废</span>';
      var cb = tr.querySelector('.col-check input[type="checkbox"]');
      if (cb) cb.checked = false;
    });
    updateMaintainToolbarState(scope || rows[0]);
    persistPageState();
  }

  function maintainAbolishModalHtml() {
    return '<form class="plan-form abolish-form">' +
      '<div class="plan-form-item align-top"><label class="plan-form-label"><span class="req">*</span>作废依据</label><div class="plan-form-control">' +
      '<input type="file" class="abolish-file-input" data-field="abolishFile" accept=".doc,.docx,.pdf,.xlsx,.xls,.zip,.rar" hidden>' +
      '<div class="abolish-upload-row"><button type="button" class="btn btn-primary" data-action="pick-abolish-file">选择文件</button></div>' +
      '<p class="maintain-upload-tip abolish-upload-tip">请上传废止依据文件，请上传大小不超过<strong>80MB</strong> 的文件 目前仅支持<strong>doc/docx/xlsx/pdf/zip/rar</strong>格式文件。</p>' +
      '<div class="abolish-file-name" data-abolish-file-name hidden></div>' +
      '</div></div>' +
      '</form>';
  }

  function bindAbolishModal(modal) {
    if (!modal) return;
    var btn = modal.querySelector('[data-action="pick-abolish-file"]');
    var input = modal.querySelector('.abolish-file-input');
    var nameEl = modal.querySelector('[data-abolish-file-name]');
    if (!btn || !input || btn.dataset.bound === '1') return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', function () {
      input.click();
    });
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      if (nameEl) {
        nameEl.textContent = file.name;
        nameEl.hidden = false;
      }
      btn.textContent = '重新选择';
    });
  }

  function validateMaintainAbolish(modal) {
    var input = modal?.querySelector('.abolish-file-input');
    if (!input?.files?.length) {
      toast('请上传作废依据');
      return false;
    }
    return true;
  }

  function openMaintainAbolishModal(onOk) {
    openModal('作废', maintainAbolishModalHtml(), modalFooterCancelOk(), function () {
      var modal = document.getElementById('appModal');
      if (!validateMaintainAbolish(modal)) return false;
      return onOk ? onOk() : true;
    }, {
      size: 'maintain-wide',
      bindForm: true,
      afterOpen: function (modal) { bindAbolishModal(modal); },
    });
  }

  function bindPlanFormModal(modal) {
    if (!modal) return;
    modal.querySelectorAll('.input-char-count[data-for]').forEach(function (counter) {
      var field = counter.getAttribute('data-for');
      var input = modal.querySelector('[data-field="' + field + '"]');
      if (!input) return;
      function updateCount() {
        var max = input.maxLength > 0 ? input.maxLength : 50;
        counter.textContent = String(input.value.length) + ' / ' + max;
      }
      input.addEventListener('input', updateCount);
      updateCount();
    });
    modal.querySelectorAll('.plan-form .form-select').forEach(function (sel) {
      enhanceCustomSelect(sel, 'is-plan');
    });
  }

  function bindInputClearFields(modal) {
    if (!modal) return;
    modal.querySelectorAll('[data-action="clear-input-field"]').forEach(function (btn) {
      if (btn.dataset.bound === '1') return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var field = btn.getAttribute('data-clear-field');
        var input = modal.querySelector('[data-field="' + field + '"]');
        if (!input) return;
        input.value = '';
        input.classList.remove('has-value');
        var counter = modal.querySelector('.input-char-count[data-for="' + field + '"]');
        if (counter && input.maxLength > 0) counter.textContent = '0 / ' + input.maxLength;
        btn.hidden = true;
      });
    });
    modal.querySelectorAll('.input-with-count.has-clear .form-input').forEach(function (input) {
      if (input.dataset.clearBound === '1') return;
      input.dataset.clearBound = '1';
      var wrap = input.closest('.input-with-count');
      var btn = wrap?.querySelector('[data-action="clear-input-field"]');
      var counter = wrap?.querySelector('.input-char-count[data-for="' + (input.getAttribute('data-field') || '') + '"]');
      function syncClear() {
        var hasVal = !!(input.value || '').trim();
        if (btn) btn.hidden = !hasVal;
        input.classList.toggle('has-value', hasVal);
        if (counter && input.maxLength > 0) counter.textContent = String(input.value.length) + ' / ' + input.maxLength;
      }
      input.addEventListener('input', syncClear);
      syncClear();
    });
  }

  function hydrateRuleOtherForm(modal, prefill) {
    if (!modal) return;
    prefill = prefill || {};
    var scope = resolveBizPlateScope(modal) || modal;
    var bizWrap = scope.querySelector('.biz-tree-select');
    if (prefill.bizResource || bizWrap) {
      var bizInput = bizWrap?.querySelector('.biz-tree-select-input');
      if (bizInput && prefill.bizResource) bizInput.value = prefill.bizResource;
      syncBizResourceTreeSelectUi(bizWrap);
      var title = (bizInput?.value || prefill.bizResource || '').trim();
      syncBizPlateField(scope, prefill.bizPlate || resolveBizPlateName(title, ''));
    }
    scope.querySelectorAll('.rule-other-form .form-select').forEach(function (sel) {
      syncSelectValueClass(sel);
      enhanceCustomSelect(sel, 'is-plan');
    });
    bindInputClearFields(scope);
  }

  function bindModalFormControls(modal) {
    if (!modal) return;
    bindPlanFormModal(modal);
    bindCapabilityModal(modal);
    bindRuleMaintainForm(modal);
    if (window.DateRangePicker) DateRangePicker.init(modal);
    bindBizResourceTreeSelects(modal);
    bindPickerTagsFields(modal);
    bindInputClearFields(modal);
    modal.querySelectorAll('.modal-field .form-select, .opinion-form-col .form-select, .feedback-detail-field .form-select').forEach(function (sel) {
      enhanceCustomSelect(sel, 'is-modal');
    });
  }

  function resolveBizPlateScope(el) {
    if (!el) return null;
    return el.closest('.rule-other-form') ||
      el.closest('.maintain-form-inst') ||
      el.closest('.maintain-form') ||
      el.closest('.app-modal') ||
      el.closest('.app-modal-bd') ||
      el;
  }

  function resolveBizPlateName(title, fallbackPlate) {
    var plate = fallbackPlate || '';
    if (!plate && title && typeof getBizResourcePlateByTitle === 'function') {
      plate = getBizResourcePlateByTitle(title) || '';
    }
    return plate;
  }

  function syncBizPlateFromBizResource(scopeEl) {
    var scope = resolveBizPlateScope(scopeEl);
    if (!scope) return;
    var input = scope.querySelector('[data-field="bizResource"]');
    var title = (input?.value || '').trim();
    syncBizPlateField(scope, resolveBizPlateName(title, ''));
  }

  function syncBizPlateField(modal, plateName) {
    var scope = resolveBizPlateScope(modal) || modal;
    if (!scope) return;
    var plateEl = scope.querySelector('[data-field="bizPlate"]');
    if (!plateEl) return;
    plateEl.value = plateName || '';
    plateEl.classList.toggle('has-value', !!plateName);
    plateEl.setAttribute('aria-readonly', 'true');
  }

  function renderBizResourceTreeNode(node, depth, plateName) {
    depth = depth || 1;
    var hasChildren = !!(node.children && node.children.length);
    var expanded = false;
    var indent = (depth - 1) * 24;
    var toggle = hasChildren
      ? '<button type="button" class="biz-tree-toggle' + (expanded ? ' open' : '') + '" aria-label="展开"></button>'
      : '<span class="biz-tree-toggle-spacer" aria-hidden="true"></span>';
    var childrenHtml = hasChildren
      ? '<div class="biz-tree-children"' + (expanded ? '' : ' hidden') + '>' +
        node.children.map(function (child) { return renderBizResourceTreeNode(child, depth + 1, plateName); }).join('') +
        '</div>'
      : '';
    return '<div class="biz-tree-node" data-title="' + escapeAttr(node.title) + '" data-plate="' + escapeAttr(plateName || '') + '">' +
      '<div class="biz-tree-node-head" style="padding-left:' + indent + 'px">' +
      toggle + '<button type="button" class="biz-tree-node-label" data-action="pick-biz-resource" data-title="' + escapeAttr(node.title) + '" data-plate="' + escapeAttr(plateName || '') + '">' + node.title + '</button>' +
      '</div>' + childrenHtml + '</div>';
  }

  function bizResourceTreeSelectHtml(opts) {
    var val = opts.value || '';
    var ph = opts.placeholder != null ? opts.placeholder : '请选择';
    return '<div class="biz-tree-select" data-tree-select="' + (opts.treeSelectKind || 'biz-resource') + '">' +
      '<div class="biz-tree-select-control">' +
      '<input class="form-input biz-tree-select-input" data-field="' + opts.name + '" placeholder="' + ph + '" readonly value="' + escapeAttr(val) + '">' +
      '<button type="button" class="biz-tree-select-clear" data-action="clear-biz-resource" aria-label="清除" hidden>×</button>' +
      '<span class="biz-tree-select-arrow" aria-hidden="true"></span></div>' +
      '<div class="biz-tree-select-dropdown" hidden>' +
      '<div class="biz-tree-select-tree"></div></div></div>';
  }

  function syncBizResourceTreeSelectUi(wrap) {
    if (!wrap) return;
    var input = wrap.querySelector('.biz-tree-select-input');
    var hasVal = !!(input?.value || '').trim();
    wrap.classList.toggle('has-value', hasVal);
    var clearBtn = wrap.querySelector('.biz-tree-select-clear');
    if (clearBtn) clearBtn.hidden = !hasVal;
    if (input) input.classList.toggle('has-value', hasVal);
  }

  function sortBizResourceNodes(nodes) {
    return (nodes || []).slice().sort(function (a, b) {
      var na = parseInt(String(a.title || '').match(/^(\d+)/)?.[1] || '999', 10);
      var nb = parseInt(String(b.title || '').match(/^(\d+)/)?.[1] || '999', 10);
      if (na !== nb) return na - nb;
      return String(a.title || '').localeCompare(String(b.title || ''), 'zh-CN');
    });
  }

  function renderBizResourceTreePanel(wrap) {
    if (!wrap) return;
    var treeEl = wrap.querySelector('.biz-tree-select-tree');
    if (!treeEl) return;
    var roots = [];
    var allRoots = (typeof getAllBizResourceRoots === 'function' ? getAllBizResourceRoots() : []);
    if (allRoots.length) {
      sortBizResourceNodes(allRoots).forEach(function (node) {
        roots.push({
          node: node,
          plate: (typeof getBizResourcePlateByTitle === 'function' ? getBizResourcePlateByTitle(node.title) : ''),
        });
      });
    } else {
      var plates = (typeof BIZ_RESOURCE_PLATES !== 'undefined' ? BIZ_RESOURCE_PLATES : []);
      plates.forEach(function (plateName) {
        var plateRoots = (typeof getBizResourceTree === 'function' ? getBizResourceTree(plateName) : []) || [];
        sortBizResourceNodes(plateRoots).forEach(function (node) {
          roots.push({ node: node, plate: plateName });
        });
      });
    }
    if (!roots.length) {
      treeEl.innerHTML = '<div class="biz-tree-empty">暂无业务能力类别</div>';
      return;
    }
    treeEl.innerHTML = roots.map(function (item) {
      return renderBizResourceTreeNode(item.node, 1, item.plate);
    }).join('');
  }

  function hideBizTreeDropdown(dropdown, wrap) {
    if (wrap) wrap.classList.remove('open');
    if (!dropdown) return;
    dropdown.hidden = true;
    dropdown.classList.add('is-closed');
    dropdown.style.display = 'none';
  }

  function showBizTreeDropdown(dropdown, wrap) {
    if (!dropdown) return;
    dropdown.hidden = false;
    dropdown.classList.remove('is-closed');
    dropdown.style.display = '';
    if (wrap) wrap.classList.add('open');
  }

  function closeBizResourceTreeDropdowns(exceptWrap) {
    document.querySelectorAll('.biz-tree-select').forEach(function (el) {
      if (exceptWrap && el === exceptWrap) return;
      hideBizTreeDropdown(el._bizTreeDropdown || el.querySelector('.biz-tree-select-dropdown'), el);
    });
    updateDropdownScrollLock();
  }

  function bindBizResourceTreeSelects(modal) {
    if (!modal) return;
    if (!window._bizTreeSelectDocBound) {
      window._bizTreeSelectDocBound = true;
      document.addEventListener('click', function (e) {
        if (e.target.closest('.biz-tree-select-dropdown') || e.target.closest('.biz-tree-select-control')) return;
        closeBizResourceTreeDropdowns();
      });
    }
    modal.querySelectorAll('.biz-tree-select').forEach(function (wrap) {
      if (wrap.dataset.bound === '1') return;
      wrap.dataset.bound = '1';
      var input = wrap.querySelector('.biz-tree-select-input');
      var dropdown = wrap.querySelector('.biz-tree-select-dropdown');
      wrap._bizTreeDropdown = dropdown;
      var control = wrap.querySelector('.biz-tree-select-control');
      syncBizResourceTreeSelectUi(wrap);
      bindPortalDropdownReposition();

      function refreshTree() {
        renderBizResourceTreePanel(wrap);
      }

      function openDropdown() {
        closeBizResourceTreeDropdowns(wrap);
        refreshTree();
        if (dropdown && control && shouldPortalDropdown(wrap)) {
          portalDropdownPanel(dropdown, control, wrap, { maxHeight: 320, zIndex: 3200 });
        }
        showBizTreeDropdown(dropdown, wrap);
        updateDropdownScrollLock();
      }

      function closeDropdown() {
        hideBizTreeDropdown(dropdown, wrap);
        updateDropdownScrollLock();
      }

      control?.addEventListener('click', function (e) {
        if (e.target.closest('[data-action="clear-biz-resource"]')) return;
        e.stopPropagation();
        if (wrap.classList.contains('open')) closeDropdown();
        else openDropdown();
      });

      wrap.querySelector('[data-action="clear-biz-resource"]')?.addEventListener('click', function (e) {
        e.stopPropagation();
        if (input) input.value = '';
        syncBizResourceTreeSelectUi(wrap);
        syncBizPlateField(wrap, '');
      });

      dropdown?.addEventListener('click', function (e) {
        var toggle = e.target.closest('.biz-tree-toggle');
        if (toggle) {
          e.stopPropagation();
          toggle.classList.toggle('open');
          var children = toggle.closest('.biz-tree-node')?.querySelector(':scope > .biz-tree-children');
          if (children) children.hidden = !toggle.classList.contains('open');
          return;
        }
        var pickBtn = e.target.closest('[data-action="pick-biz-resource"]');
        if (!pickBtn) return;
        e.preventDefault();
        e.stopPropagation();
        var title = pickBtn.getAttribute('data-title') || pickBtn.textContent.trim();
        var node = pickBtn.closest('.biz-tree-node');
        var plate = pickBtn.getAttribute('data-plate') ||
          (node ? node.getAttribute('data-plate') : '') ||
          resolveBizPlateName(title, '');
        if (input) input.value = title;
        syncBizResourceTreeSelectUi(wrap);
        syncBizPlateField(wrap, plate);
        closeDropdown();
      });
    });
  }

  function bindPickerTagsFields(modal) {
    if (!modal) return;
    modal.querySelectorAll('.picker-tags-field').forEach(function (wrap) {
      if (wrap.dataset.bound === '1') return;
      wrap.dataset.bound = '1';
      var control = wrap.querySelector('.picker-tags-control');
      control?.addEventListener('click', function (e) {
        if (e.target.closest('[data-action="remove-picker-tag"]')) {
          e.stopPropagation();
          var tagEl = e.target.closest('.picker-tag');
          var tag = tagEl?.getAttribute('data-tag') || '';
          var tags = getPickerTags(wrap).filter(function (t) { return t !== tag; });
          setPickerTags(wrap, tags);
          return;
        }
        e.stopPropagation();
        var hidden = wrap.querySelector('.picker-tags-value');
        if (!hidden) return;
        var kind = wrap.getAttribute('data-picker-kind') || '';
        hidden.setAttribute('data-picker-kind', kind);
        hidden.setAttribute('data-picker-field', hidden.getAttribute('data-field') || '');
        if (isOrgTreeDeptPickerKind(kind)) {
          openDeptOrgTreePicker(hidden);
        } else {
          openPickerByKind(hidden);
        }
      });
    });
  }

  function lookupListPickerBodyHtml(optionKey) {
    var items = (getOpts(optionKey) || []).filter(function (d) {
      return d && !/^请选择|^选择要/.test(d);
    });
    var nodes = items.map(function (d) {
      return '<label class="org-node lookup-picker-node"><input type="checkbox" value="' + escapeAttr(d) + '"><span class="org-node-text">' + d + '</span></label>';
    }).join('');
    return '<div class="org-picker lookup-picker-modal">' +
      '<div class="org-picker-tree plan-dept-flat-list">' + nodes + '</div></div>';
  }

  function orgTreePickerSubBodyHtml(tree) {
    return buildOrgPickerTreeHtml(tree);
  }

  function bindLookupListPickerModal(modal, singleSelect) {
    if (!modal) return;
    if (!singleSelect) return;
    modal.querySelectorAll('.lookup-picker-node input[type="checkbox"]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        if (!chk.checked) return;
        modal.querySelectorAll('.lookup-picker-node input[type="checkbox"]').forEach(function (other) {
          if (other !== chk) other.checked = false;
        });
      });
    });
  }

  var lookupPickerTarget = null;

  function openLookupListPicker(inputEl, config) {
    config = config || {};
    lookupPickerTarget = inputEl;
    var optionKey = inputEl.getAttribute('data-picker-options') || config.optionKey || 'planDeptPicker';
    var current = (inputEl?.value || '').trim();
    var title = config.title || '请选择';
    var emptyMsg = config.emptyMsg || '请选择';
    openSubModal(
      title,
      lookupListPickerBodyHtml(optionKey),
      modalFooterCancelOk(),
      function () {
        var sub = document.getElementById('appModalSub');
        var checked = sub?.querySelectorAll('.lookup-picker-node input:checked');
        if (!checked || !checked.length) { toast(emptyMsg); return false; }
        if (lookupPickerTarget) {
          lookupPickerTarget.value = Array.from(checked).map(function (c) { return c.value; }).join('、');
          lookupPickerTarget.classList.add('has-value');
        }
        return true;
      },
      { size: 'sub-picker' }
    );
    setTimeout(function () {
      var sub = document.getElementById('appModalSub');
      if (!sub) return;
      bindLookupListPickerModal(sub, config.single !== false);
      if (current && !/^请选择|^选择/.test(current)) {
        var vals = current.split('、').map(function (v) { return v.trim(); }).filter(Boolean);
        sub.querySelectorAll('.lookup-picker-node input').forEach(function (chk) {
          chk.checked = vals.indexOf(chk.value) >= 0;
        });
      }
    }, 0);
  }

  var ORG_TREE_DEPT_PICKER_KINDS = ['plan-dept', 'org-dept', 'org-tree', 'opinion-dept', 'notice-dept', 'person-picker-dept', 'inst-picker-dept', 'rule-unit', 'merge-org-source'];

  function isOrgTreeDeptPickerKind(kind) {
    return ORG_TREE_DEPT_PICKER_KINDS.indexOf(kind) >= 0;
  }

  function shouldUseNestedOrgPicker(inputEl) {
    if (!inputEl?.closest('#appModalSub')) return false;
    return !!inputEl.closest('.lookup-table-picker, .person-picker-mode');
  }

  function resolveDeptOrgTreePickerConfig(inputEl, overrides) {
    overrides = overrides || {};
    var kind = inputEl?.getAttribute('data-picker-kind') || '';
    var nested = overrides.nested !== undefined ? overrides.nested : shouldUseNestedOrgPicker(inputEl);
    var single = overrides.single;
    var title = overrides.title || inputEl?.getAttribute('data-picker-title') || '请选择';
    if (kind === 'rule-unit') title = '请选择细则单位';
    var emptyMsg = overrides.emptyMsg;
    if (!emptyMsg) {
      if (kind === 'notice-dept') emptyMsg = '请选择部门';
      else if (kind === 'plan-dept') emptyMsg = '请选择申报部门';
      else if (kind === 'org-dept') emptyMsg = '请选择归口部门';
      else if (kind === 'opinion-dept') emptyMsg = '请选择填报单位（部门）';
      else if (kind === 'person-picker-dept' || kind === 'inst-picker-dept') emptyMsg = '请选择部门';
      else if (kind === 'rule-unit') emptyMsg = '请选择细则单位';
      else if (kind === 'merge-org-source') emptyMsg = '请选择合并机构';
      else emptyMsg = '请至少选择一个部门/单位';
    }
    if (single === undefined) {
      if (kind === 'notice-dept' || kind === 'merge-org-source') single = false;
      else single = kind !== 'rule-unit';
    }
    var tree = overrides.tree;
    if (!tree && kind === 'rule-unit') tree = getRuleUnitOrgTree();
    return { title: title, emptyMsg: emptyMsg, single: single, nested: nested, tree: tree };
  }

  function openDeptOrgTreePicker(inputEl, overrides) {
    if (!inputEl) return;
    openOrgTreePickerSub(inputEl, resolveDeptOrgTreePickerConfig(inputEl, overrides));
  }

  function openPickerByKind(inputEl) {
    if (!inputEl) return false;
    var kind = inputEl.getAttribute('data-picker-kind') || '';
    if (isOrgTreeDeptPickerKind(kind)) {
      openDeptOrgTreePicker(inputEl);
      return true;
    }
    if (kind === 'opinion-reporter') {
      openPersonPicker(inputEl);
      return true;
    }
    if (kind === 'flow-submit-review') {
      openFlowSubmitReviewPicker(inputEl);
      return true;
    }
    if (kind === 'flow-analysis-staff') {
      openFlowAnalysisStaffPicker(inputEl);
      return true;
    }
    if (kind === 'institution') {
      openInstitutionPicker(inputEl);
      return true;
    }
    if (kind === 'greater-institution') {
      openGreaterInstitutionPicker(inputEl);
      return true;
    }
    if (kind === 'flow') {
      openFlowPicker(inputEl);
      return true;
    }
    if (kind === 'related-plan') {
      openPlanPicker(inputEl);
      return true;
    }
    if (kind === 'abolish-plan') {
      openAbolishPlanPicker(inputEl);
      return true;
    }
    if (kind === 'notice-user') {
      openLookupListPicker(inputEl, { optionKey: 'noticeUsers', title: '请选择', single: false, emptyMsg: '请选择用户' });
      return true;
    }
    return false;
  }

  function resolvePickerInputFromTrigger(el) {
    if (!el) return null;
    if (el.classList.contains('picker-input') && el.getAttribute('data-picker-field')) return el;
    var field = el.getAttribute('data-target-field') || el.getAttribute('data-picker-field') || '';
    if (field) {
      var byField = document.querySelector('.picker-input[data-picker-field="' + field + '"]');
      if (byField) return byField;
    }
    return el.closest('.picker-field')?.querySelector('.picker-input[data-picker-field]') || null;
  }

  function openOrgTreePickerSub(inputEl, config) {
    config = config || {};
    lookupPickerTarget = inputEl;
    var nested = !!config.nested;
    var modalId = nested ? 'appModalSub2' : 'appModalSub';
    var openModalFn = nested ? openSubModal2 : openSubModal;
    var current = (inputEl?.value || '').trim();
    var pickVal = current;
    if (typeof config.resolvePickValue === 'function') {
      pickVal = config.resolvePickValue(current) || '';
    } else if (config.single !== false && current.indexOf('、') < 0) {
      pickVal = current;
    } else if (current) {
      pickVal = current.split('、').map(function (v) { return v.trim(); }).filter(Boolean)[0] || '';
    }
    openModalFn(
      config.title || '请选择',
      orgTreePickerSubBodyHtml(config.tree),
      modalFooterCancelOk(),
      function () {
        var sub = document.getElementById(modalId);
        var checkedInputs = Array.from(sub?.querySelectorAll('.org-node input:checked') || []);
        var checked = checkedInputs.map(function (i) { return i.value; });
        if (!checked.length) { toast(config.emptyMsg || '请至少选择一个部门/单位'); return false; }
        if (lookupPickerTarget) {
          var tagsWrap = lookupPickerTarget.closest('.picker-tags-field');
          if (tagsWrap) {
            checked.forEach(function (val) { appendPickerTag(tagsWrap, val); });
          } else {
            var display = typeof config.formatValue === 'function'
              ? config.formatValue(checked)
              : (config.single === false ? checked.join('、') : checked[0]);
            lookupPickerTarget.value = display;
            lookupPickerTarget.classList.toggle('has-value', !!display);
          }
          if (lookupPickerTarget.getAttribute('data-field') === 'deptId') {
            syncOpinionDeptClear(lookupPickerTarget);
          }
          syncMaintainUnitByDeptPicker(lookupPickerTarget, checkedInputs[0], sub);
        }
        if (nested) refreshNestedPickerParentAfterDeptChange();
        return true;
      },
      { size: 'sub-picker' }
    );
    setTimeout(function () {
      var sub = document.getElementById(modalId);
      if (!sub) return;
      var bd = sub.querySelector('.app-modal-bd') || sub;
      bindOrgPickerModal(bd, { single: config.single !== false });
      if (pickVal) {
        if (config.single === false) {
          var vals = current.split('、').map(function (v) { return v.trim(); }).filter(Boolean);
          sub.querySelectorAll('.org-node input[type="checkbox"]').forEach(function (chk) {
            chk.checked = vals.indexOf(chk.value) >= 0;
          });
        } else {
          sub.querySelectorAll('.org-node input[type="checkbox"]').forEach(function (chk) {
            chk.checked = chk.value === pickVal;
          });
        }
        scrollOrgPickerToSelection(sub);
      }
    }, 0);
  }

  function openPlanDeptPicker(inputEl) {
    openDeptOrgTreePicker(inputEl, { title: '请选择', emptyMsg: '请选择申报部门', single: true });
  }

  function buildAntPaginationHtml(total, page, pageSize, actionPrefix, totalSuffix) {
    actionPrefix = actionPrefix || 'page-';
    totalSuffix = totalSuffix || '条';
    var totalPages = Math.max(1, Math.ceil(total / pageSize));
    var showPages = Math.min(5, totalPages);
    var nums = '';
    for (var i = 1; i <= showPages; i++) {
      nums += '<li class="ant-pagination-item' + (i === page ? ' is-active' : '') + '"><button type="button" class="page-num" data-page="' + i + '">' + i + '</button></li>';
    }
    var ellipsis = '';
    if (totalPages > 5) {
      ellipsis = '<li class="ant-pagination-jump-ellipsis"><span class="page-ellipsis">•••</span></li>' +
        '<li class="ant-pagination-item' + (page === totalPages ? ' is-active' : '') + '"><button type="button" class="page-num" data-page="' + totalPages + '">' + totalPages + '</button></li>';
    }
    var prevDisabled = page <= 1 ? ' is-disabled' : '';
    var nextDisabled = page >= totalPages ? ' is-disabled' : '';
    var prevIcon = '<svg viewBox="64 64 896 896" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M724 218.3V141c0-6.7-7.7-10.4-12.9-6.3L260.3 486.8a31.86 31.86 0 000 50.3l450.8 352.1c5.3 4.1 12.9.4 12.9-6.3v-77.3c0-4.9-2.3-9.6-6.1-12.6l-360-281 360-281.1c3.8-3 6.1-7.7 6.1-12.6z"></path></svg>';
    var nextIcon = '<svg viewBox="64 64 896 896" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M765.7 486.8L314.9 134.7A7.97 7.97 0 00302 141v77.3c0 4.9 2.3 9.6 6.1 12.6l360 281.1-360 281.1c-3.9 3-6.1 7.7-6.1 12.6V883c0 6.7 7.7 10.4 12.9 6.3l450.8-352.1a31.96 31.96 0 000-50.3z"></path></svg>';
    var sizes = [10, 20, 30, 50].map(function (s) {
      return '<option value="' + s + '"' + (s === pageSize ? ' selected' : '') + '>' + s + ' 条/页</option>';
    }).join('');
    return '<ul class="lookup-pagination ant-pagination-mini">' +
      '<li class="ant-pagination-total-text">共 ' + total + ' ' + totalSuffix + '</li>' +
      '<li class="ant-pagination-prev' + prevDisabled + '"><button type="button" data-action="' + actionPrefix + 'prev" aria-label="上一页"' + (page <= 1 ? ' disabled' : '') + '>' + prevIcon + '</button></li>' +
      nums + ellipsis +
      '<li class="ant-pagination-next' + nextDisabled + '"><button type="button" data-action="' + actionPrefix + 'next" aria-label="下一页"' + (page >= totalPages ? ' disabled' : '') + '>' + nextIcon + '</button></li>' +
      '<li class="ant-pagination-options"><select class="form-select page-size">' + sizes + '</select></li>' +
      '<li class="ant-pagination-options"><span class="page-jump-wrap">跳至<input class="form-input page-jump" type="number" min="1" max="' + totalPages + '" value="' + page + '">页</span></li>' +
      '</ul>';
  }

  function lookupTablePaginationHtml(total, page, pageSize) {
    return buildAntPaginationHtml(total, page, pageSize, 'lookup-page-');
  }

  function lookupTablePickerShellHtml(config) {
    config = config || {};
    var defaultPageSize = config.defaultPageSize || 30;
    var levelOpts = getOpts(config.levelKey || 'institutionPickerLevels').map(function (o, i) {
      return '<option' + (i === 0 ? ' selected' : '') + '>' + o + '</option>';
    }).join('');
    var levelField = config.showLevel === false ? '' :
      '<div class="lookup-filter-item"><label>' + (config.levelLabel || '层级') + '</label><select class="form-select" data-field="pickLevel">' + levelOpts + '</select></div>';
    var colCount = (config.hideCheckColumn ? 0 : 1) + (config.columns || []).length;
    var colgroup = '';
    if (config.colWidths && config.colWidths.length) {
      colgroup = '<colgroup>' + config.colWidths.map(function (w) {
        return '<col' + (w ? ' style="width:' + w + 'px"' : '') + '>';
      }).join('') + '</colgroup>';
    }
    var displayTotalAttr = config.displayTotal ? ' data-display-total="' + config.displayTotal + '"' : '';
    var selectedBar = '';
    if (!config.hideSelectedBar) {
      if (config.selectedBarMode === 'inst-multi') {
        selectedBar =
          '<div class="lookup-table-actions">' +
          '<span class="lookup-selected-badge">已选：<strong class="lookup-selected-count">0</strong></span>' +
          '<button type="button" class="btn lookup-select-all" data-action="lookup-select-all">全选</button></div>';
      } else {
        selectedBar =
          '<div class="lookup-table-selected">已选：<strong class="lookup-selected-count">0</strong>' +
          (config.selectedBarWithClear ? '<button type="button" class="btn btn-link btn-sm lookup-clear-select" data-action="lookup-clear-select">清空</button>' : '') +
          '<button type="button" class="btn btn-primary btn-sm lookup-confirm-select" data-action="lookup-confirm-select" disabled>选择</button></div>';
      }
    }
    return '<div class="lookup-table-picker"' + displayTotalAttr + ' data-picker-rows-key="' + (config.rowsKey || '') + '" data-col-count="' + colCount + '">' +
      '<div class="lookup-search-card">' +
      '<form class="lookup-search-form" onsubmit="return false">' +
      '<div class="lookup-search-row">' +
      '<div class="lookup-table-filters">' +
      (config.filtersHtml || (
        '<div class="lookup-filter-item"><label>' + (config.nameLabel || '制度名称') + '</label><input class="form-input" data-field="pickName" placeholder="请输入"></div>' +
        levelField +
        '<button type="button" class="btn btn-primary" data-action="lookup-table-search">查询</button>' +
        '<button type="button" class="btn" data-action="lookup-table-reset">重置</button>'
      )) +
      '</div>' +
      selectedBar +
      '</div></form></div>' +
      '<div class="lookup-table-scroll"><table class="data-table lookup-data-table">' + colgroup +
      '<thead><tr>' +
      (config.hideCheckColumn ? '' : '<th class="col-check">' +
      (config.headerCheckAll ? '<label class="lookup-check lookup-check-all"><input type="checkbox" data-action="lookup-check-page-all" aria-label="全选本页"><span class="lookup-check-inner"></span></label>' : '') +
      '</th>') + (config.columns || []).map(function (c) { return '<th>' + c + '</th>'; }).join('') +
      '</tr></thead><tbody class="lookup-table-body"></tbody></table></div>' +
      '<div class="lookup-table-footer" data-page="1" data-page-size="' + defaultPageSize + '" data-total="0"></div></div>';
  }

  function instPickerRowKey(row) {
    return (row.docNo || '') + '\x01' + (row.name || '');
  }

  function parseInstitutionNamesFromValue(value) {
    if (!value || /^请选择|^选择/.test(value)) return [];
    var matches = String(value).match(/《[^》]+》/g);
    if (matches && matches.length) return matches;
    return [value];
  }

  function isInstitutionLookupPicker(modal) {
    return modal?.querySelector('.lookup-table-picker')?.getAttribute('data-picker-rows-key') === 'institutionPickerRows';
  }

  function isInstitutionSinglePicker(modal) {
    var root = modal?.querySelector('.lookup-table-picker');
    return !!(root && root.classList.contains('institution-single-picker-mode'));
  }

  function isFlowLookupPicker(modal) {
    return modal?.querySelector('.lookup-table-picker')?.getAttribute('data-picker-rows-key') === 'flowPickerRows';
  }

  function isPlanLookupPicker(modal) {
    return modal?.querySelector('.lookup-table-picker')?.getAttribute('data-picker-rows-key') === 'planPickerRows';
  }

  function isGreaterLookupPicker(modal) {
    return modal?.querySelector('.lookup-table-picker')?.getAttribute('data-picker-rows-key') === 'greaterPickerRows';
  }

  function isMultiLookupPicker(modal) {
    if (isInstitutionSinglePicker(modal)) return false;
    return isFlowLookupPicker(modal) || isGreaterLookupPicker(modal);
  }

  function getLookupPickerRowKey(row, rowsKey) {
    if (rowsKey === 'institutionPickerRows') return instPickerRowKey(row);
    if (rowsKey === 'greaterPickerRows') return (row.docNo || '') + '\x01' + (row.name || '');
    if (rowsKey === 'planPickerRows') return row.name || '';
    return row.name || '';
  }

  function getLookupSelectedKeys(modal) {
    if (!modal._selectedKeys) modal._selectedKeys = new Set();
    return modal._selectedKeys;
  }

  function getInstitutionSelectedKeys(modal) {
    return getLookupSelectedKeys(modal);
  }

  function institutionPickerModalHtml() {
    var displayTotal = (window.PICKER_DATA && window.PICKER_DATA.displayTotals)
      ? window.PICKER_DATA.displayTotals.institution : 469;
    var filtersHtml =
      '<div class="lookup-filter-item"><label>制度名称</label><input class="form-input" data-field="pickName" placeholder="请输入"></div>' +
      '<div class="lookup-filter-item"><label>制度文号</label><input class="form-input" data-field="pickNo" placeholder="请输入"></div>' +
      '<div class="lookup-filter-item"><label>归口部门/单位</label>' +
      '<div class="picker-field is-field-picker is-lookup-filter-picker">' +
      '<input class="form-input picker-input" data-field="pickDeptUnit" data-picker-field="pickDeptUnit" data-picker-kind="org-tree" placeholder="请选择" readonly></div></div>' +
      '<button type="button" class="btn btn-primary" data-action="lookup-table-search">查询</button>' +
      '<button type="button" class="btn" data-action="lookup-table-reset">重置</button>';
    return lookupTablePickerShellHtml({
      rowsKey: 'institutionPickerRows',
      hideSelectedBar: true,
      hideCheckColumn: true,
      showLevel: false,
      filtersHtml: filtersHtml,
      colWidths: [60, 200, 130, 170, 90, 80, 72],
      columns: ['序号', '制度名称', '制度文号', '归口部门/单位', '制度分级', '制度性质', '操作'],
      defaultPageSize: 30,
      displayTotal: displayTotal,
    }).replace('lookup-table-picker"', 'lookup-table-picker institution-picker-mode institution-single-picker-mode"');
  }

  function greaterInstitutionPickerModalHtml() {
    var displayTotal = (window.PICKER_DATA && window.PICKER_DATA.displayTotals)
      ? window.PICKER_DATA.displayTotals.greater : 398;
    var filtersHtml =
      '<div class="lookup-filter-item"><label>上位制度名称</label><input class="form-input lookup-filter-wide" data-field="pickName" placeholder="请输入上位制度名称"></div>' +
      '<div class="lookup-filter-item"><label>上位制度文号</label><input class="form-input lookup-filter-wide" data-field="pickNo" placeholder="请输入上位制度文号"></div>' +
      '<button type="button" class="btn btn-primary lookup-search-btn" data-action="lookup-table-search"><span class="lookup-btn-icon" aria-hidden="true">⌕</span>查询</button>' +
      '<button type="button" class="btn lookup-reset-btn" data-action="lookup-table-reset"><span class="lookup-btn-icon" aria-hidden="true">↺</span>重置</button>';
    return lookupTablePickerShellHtml({
      rowsKey: 'greaterPickerRows',
      showLevel: false,
      filtersHtml: filtersHtml,
      colWidths: [48, 0, 220, 100],
      columns: ['上位制度名称', '上位制度文号', '状态'],
      defaultPageSize: 30,
      displayTotal: displayTotal,
      headerCheckAll: true,
    }).replace('lookup-table-picker"', 'lookup-table-picker greater-inst-picker-mode"');
  }

  function flowPickerModalHtml() {
    var displayTotal = (window.PICKER_DATA && window.PICKER_DATA.displayTotals)
      ? window.PICKER_DATA.displayTotals.flow : 3304;
    return lookupTablePickerShellHtml({
      rowsKey: 'flowPickerRows',
      nameLabel: '流程名称',
      levelKey: 'flowPickerLevels',
      levelLabel: '层级',
      colWidths: [48, 60, 360, 252, 80, 100, 252],
      columns: ['序号', '流程名称', '业务能力类别', '性质', '层级', '状态'],
      defaultPageSize: 30,
      displayTotal: displayTotal,
      headerCheckAll: true,
    }).replace('lookup-table-picker"', 'lookup-table-picker flow-picker-mode"');
  }

  function planDeclarationPickerModalHtml() {
    var displayTotal = (window.PICKER_DATA && window.PICKER_DATA.planPickerRows)
      ? window.PICKER_DATA.planPickerRows.length : 6;
    var filtersHtml =
      '<div class="lookup-filter-item"><label>制度和文号：</label><input class="form-input" data-field="pickName" placeholder="请输入制度和文号"></div>' +
      '<button type="button" class="btn btn-primary lookup-search-btn" data-action="lookup-table-search"><span class="lookup-btn-icon" aria-hidden="true">⌕</span>查询</button>' +
      '<button type="button" class="btn lookup-reset-btn" data-action="lookup-table-reset"><span class="lookup-btn-icon" aria-hidden="true">↺</span>重置</button>';
    return lookupTablePickerShellHtml({
      rowsKey: 'planPickerRows',
      hideSelectedBar: true,
      showLevel: false,
      filtersHtml: filtersHtml,
      colWidths: [48, 220, 110, 110, 110, 80, 72],
      columns: ['拟建制度名称', '申报单位', '申报部门', '创建时间', '状态', '操作'],
      defaultPageSize: 30,
      displayTotal: displayTotal,
      headerCheckAll: true,
    }).replace('lookup-table-picker"', 'lookup-table-picker plan-picker-mode plan-declaration-picker-mode"');
  }

  function updateLookupSelectedCount(modal) {
    var countEl = modal.querySelector('.lookup-selected-count');
    if (!countEl) return;
    if (isMultiLookupPicker(modal)) {
      countEl.textContent = String(getLookupSelectedKeys(modal).size);
    } else {
      var n = modal.querySelectorAll('.lookup-table-body input[type="checkbox"]:checked').length;
      countEl.textContent = String(n);
    }
    var confirmBtn = modal.querySelector('[data-action="lookup-confirm-select"]');
    if (confirmBtn) {
      var selected = parseInt(countEl.textContent, 10) || 0;
      confirmBtn.disabled = selected <= 0;
    }
  }

  function updateLookupPageCheckAll(modal) {
    var pageAll = modal.querySelector('[data-action="lookup-check-page-all"]');
    if (!pageAll) return;
    var rows = modal.querySelectorAll('.lookup-table-body tr[data-row-key]');
    if (!rows.length) {
      pageAll.checked = false;
      pageAll.indeterminate = false;
      return;
    }
    var checkedCount = 0;
    rows.forEach(function (tr) {
      if (tr.querySelector('input[type="checkbox"]:checked')) checkedCount++;
    });
    pageAll.checked = checkedCount === rows.length;
    pageAll.indeterminate = checkedCount > 0 && checkedCount < rows.length;
  }

  function bindLookupPageCheckAll(modal) {
    if (modal._lookupPageCheckAllBound) return;
    modal._lookupPageCheckAllBound = true;
    modal.addEventListener('change', function (e) {
      if (!e.target.matches('[data-action="lookup-check-page-all"]')) return;
      if (!isMultiLookupPicker(modal)) return;
      var checked = e.target.checked;
      e.target.indeterminate = false;
      var selected = getLookupSelectedKeys(modal);
      modal.querySelectorAll('.lookup-table-body tr[data-row-key]').forEach(function (tr) {
        var key = tr.getAttribute('data-row-key') || '';
        var chk = tr.querySelector('input[type="checkbox"]');
        if (!chk) return;
        chk.checked = checked;
        if (checked) selected.add(key);
        else selected.delete(key);
        tr.classList.toggle('is-selected', checked);
      });
      updateLookupSelectedCount(modal);
    });
  }

  function bindLookupTablePagination(modal, renderFn) {
    if (modal._lookupPageClick) {
      modal.removeEventListener('click', modal._lookupPageClick);
    }
    if (modal._lookupPageChange) {
      modal.removeEventListener('change', modal._lookupPageChange);
    }
    if (modal._lookupPageKeydown) {
      modal.removeEventListener('keydown', modal._lookupPageKeydown);
    }
    modal._lookupPageClick = function (e) {
      var footer = modal.querySelector('.lookup-table-footer');
      if (!footer) return;
      var prevBtn = e.target.closest('[data-action="lookup-page-prev"]');
      var nextBtn = e.target.closest('[data-action="lookup-page-next"]');
      if (prevBtn) {
        e.preventDefault();
        if (prevBtn.closest('.ant-pagination-prev')?.classList.contains('is-disabled')) return;
        var p = parseInt(footer.getAttribute('data-page') || '1', 10);
        footer.setAttribute('data-page', String(Math.max(1, p - 1)));
        renderFn(modal);
        return;
      }
      if (nextBtn) {
        e.preventDefault();
        if (nextBtn.closest('.ant-pagination-next')?.classList.contains('is-disabled')) return;
        var total = parseInt(footer.getAttribute('data-total') || '0', 10);
        var ps = parseInt(footer.getAttribute('data-page-size') || '30', 10);
        var maxP = Math.max(1, Math.ceil(total / ps));
        var p2 = parseInt(footer.getAttribute('data-page') || '1', 10);
        footer.setAttribute('data-page', String(Math.min(maxP, p2 + 1)));
        renderFn(modal);
        return;
      }
      var num = e.target.closest('.page-num');
      if (!num || !footer.contains(num)) return;
      e.preventDefault();
      footer.setAttribute('data-page', String(parseInt(num.getAttribute('data-page') || '1', 10)));
      renderFn(modal);
    };
    modal._lookupPageChange = function (e) {
      var footer = modal.querySelector('.lookup-table-footer');
      if (!footer || !e.target.matches('.page-size')) return;
      if (!footer.contains(e.target)) return;
      footer.setAttribute('data-page-size', String(parseInt(e.target.value, 10)));
      footer.setAttribute('data-page', '1');
      renderFn(modal);
    };
    modal._lookupPageKeydown = function (e) {
      if (e.key !== 'Enter' || !e.target.matches('.page-jump')) return;
      var footer = modal.querySelector('.lookup-table-footer');
      if (!footer || !footer.contains(e.target)) return;
      e.preventDefault();
      var total = parseInt(footer.getAttribute('data-total') || '0', 10);
      var pageSize = parseInt(footer.getAttribute('data-page-size') || '30', 10);
      var totalPages = Math.max(1, Math.ceil(total / pageSize));
      var page = Math.min(totalPages, Math.max(1, parseInt(e.target.value, 10) || 1));
      footer.setAttribute('data-page', String(page));
      renderFn(modal);
    };
    modal.addEventListener('click', modal._lookupPageClick);
    modal.addEventListener('change', modal._lookupPageChange);
    modal.addEventListener('keydown', modal._lookupPageKeydown);
  }

  function filterLookupTableRows(modal) {
    var root = modal.querySelector('.lookup-table-picker');
    var rowsKey = root?.getAttribute('data-picker-rows-key') || '';
    var allRows = getPickerRows(rowsKey);
    var name = normalizeText(modal.querySelector('[data-field="pickName"]')?.value || '');
    if (rowsKey === 'institutionPickerRows') {
      var docNo = normalizeText(modal.querySelector('[data-field="pickNo"]')?.value || '');
      var deptUnit = (modal.querySelector('[data-field="pickDeptUnit"]')?.value || '').trim();
      return allRows.filter(function (row) {
        var okName = !name || normalizeText(row.name).indexOf(name) >= 0;
        var okNo = !docNo || normalizeText(row.docNo || '').indexOf(docNo) >= 0;
        var okDept = !deptUnit || deptUnit === '请选择' || normalizeText(row.deptUnit || '').indexOf(normalizeText(deptUnit)) >= 0;
        return okName && okNo && okDept;
      });
    }
    if (rowsKey === 'planPickerRows') {
      return allRows.filter(function (row) {
        if (!name) return true;
        return normalizeText(row.name).indexOf(name) >= 0 ||
          normalizeText(row.planNo || row.batch || '').indexOf(name) >= 0 ||
          normalizeText(row.sort || '').indexOf(name) >= 0;
      });
    }
    if (rowsKey === 'greaterPickerRows') {
      var greaterNo = normalizeText(modal.querySelector('[data-field="pickNo"]')?.value || '');
      return allRows.filter(function (row) {
        var okName = !name || normalizeText(row.name).indexOf(name) >= 0;
        var okNo = !greaterNo || normalizeText(row.docNo || '').indexOf(greaterNo) >= 0;
        return okName && okNo;
      });
    }
    var level = modal.querySelector('[data-field="pickLevel"]')?.value || '请选择';
    return allRows.filter(function (row) {
      var okName = !name || normalizeText(row.name).indexOf(name) >= 0;
      var okLevel = !level || level === '请选择' || row.level === level;
      return okName && okLevel;
    });
  }

  function renderLookupTablePicker(modal) {
    var root = modal.querySelector('.lookup-table-picker');
    if (!root) return;
    var tbody = modal.querySelector('.lookup-table-body');
    var footer = modal.querySelector('.lookup-table-footer');
    var filtered = modal._filteredRows || [];
    var page = parseInt(footer.getAttribute('data-page') || '1', 10);
    var pageSize = parseInt(footer.getAttribute('data-page-size') || '30', 10);
    var displayTotal = parseInt(root.getAttribute('data-display-total') || '0', 10);
    var paginationTotal = displayTotal > 0 ? displayTotal : filtered.length;
    var totalPages = Math.max(1, Math.ceil(paginationTotal / pageSize));
    if (page > totalPages) page = totalPages;
    footer.setAttribute('data-page', String(page));
    footer.setAttribute('data-total', String(paginationTotal));
    footer.innerHTML = lookupTablePaginationHtml(paginationTotal, page, pageSize);
    bindLookupTablePagination(modal, renderLookupTablePicker);

    var start = (page - 1) * pageSize;
    var slice = filtered.slice(start, start + pageSize);
    var isFlow = root.getAttribute('data-picker-rows-key') === 'flowPickerRows';
    var isInst = root.getAttribute('data-picker-rows-key') === 'institutionPickerRows';
    var isPlan = root.getAttribute('data-picker-rows-key') === 'planPickerRows';
    var isPlanDeclaration = isPlan && !!root.classList.contains('plan-declaration-picker-mode');
    var isGreater = root.getAttribute('data-picker-rows-key') === 'greaterPickerRows';
    var rowsKey = root.getAttribute('data-picker-rows-key') || '';
    var isInstSingle = isInstitutionSinglePicker(modal);
    var isMulti = (isInst && !isInstSingle) || isFlow || isGreater;
    var colCount = parseInt(root.getAttribute('data-col-count') || '7', 10);
    if (!slice.length) {
      tbody.innerHTML = '<tr><td colspan="' + colCount + '"><div class="empty-state">暂无数据</div></td></tr>';
      updateLookupSelectedCount(modal);
      updateLookupPageCheckAll(modal);
      return;
    }
    tbody.innerHTML = slice.map(function (row, idx) {
      var seq = start + idx + 1;
      var rowKey = getLookupPickerRowKey(row, rowsKey);
      var checked = isMulti
        ? (getLookupSelectedKeys(modal).has(rowKey) ? ' checked' : '')
        : (modal._selectedName === row.name ? ' checked' : '');
      var rowClass = isMulti && checked ? ' class="is-selected"' : '';
      if (isFlow) {
        return '<tr data-row-key="' + escapeAttr(rowKey) + '" data-name="' + escapeAttr(row.name) + '"' + rowClass + '><td class="col-check"><label class="lookup-check"><input type="checkbox"' + checked + '><span class="lookup-check-inner"></span></label></td>' +
          '<td>' + seq + '</td><td class="lookup-name-cell">' + escapeHtml(row.name) + '</td><td>' + escapeHtml(row.bizCategory || '-') + '</td>' +
          '<td>' + escapeHtml(row.nature || '一般') + '</td><td>' + escapeHtml(row.level || '-') + '</td>' +
          '<td><span class="lookup-status-tag">' + escapeHtml(row.status || '有效') + '</span></td></tr>';
      }
      if (isInst) {
        if (isInstSingle) {
          return '<tr data-row-key="' + escapeAttr(rowKey) + '" data-name="' + escapeAttr(row.name) + '">' +
            '<td>' + seq + '</td><td class="lookup-name-cell"><span class="lookup-name-link">' + escapeHtml(row.name) + '</span></td>' +
            '<td class="lookup-docno-cell">' + escapeHtml(row.docNo || '-') + '</td>' +
            '<td class="lookup-dept-cell">' + escapeHtml(row.deptUnit || '-') + '</td>' +
            '<td>' + escapeHtml(row.level || '-') + '</td>' +
            '<td>' + escapeHtml(row.nature || '-') + '</td>' +
            '<td><a href="#" class="action-link" data-action="lookup-pick-row">选择</a></td></tr>';
        }
        return '<tr data-row-key="' + escapeAttr(rowKey) + '" data-name="' + escapeAttr(row.name) + '"' + rowClass + '>' +
          '<td class="col-check"><label class="lookup-check"><input type="checkbox"' + checked + '><span class="lookup-check-inner"></span></label></td>' +
          '<td>' + seq + '</td><td class="lookup-name-cell"><span class="lookup-name-link">' + escapeHtml(row.name) + '</span></td>' +
          '<td class="lookup-docno-cell">' + escapeHtml(row.docNo || '-') + '</td>' +
          '<td class="lookup-dept-cell">' + escapeHtml(row.deptUnit || '-') + '</td>' +
          '<td>' + escapeHtml(row.level || '-') + '</td>' +
          '<td>' + escapeHtml(row.nature || '-') + '</td></tr>';
      }
      if (isPlan) {
        if (isPlanDeclaration) {
          return '<tr data-row-key="' + escapeAttr(rowKey) + '" data-name="' + escapeAttr(row.name) + '">' +
            '<td class="col-check"><label class="lookup-check"><input type="checkbox"' + checked + '><span class="lookup-check-inner"></span></label></td>' +
            '<td class="lookup-name-cell">' + escapeHtml(row.name) + '</td>' +
            '<td>' + escapeHtml(row.unit || '-') + '</td>' +
            '<td>' + escapeHtml(row.dept || '-') + '</td>' +
            '<td>' + escapeHtml(row.createTime || '-') + '</td>' +
            '<td><span class="lookup-status-tag">' + escapeHtml(row.status || '有效') + '</span></td>' +
            '<td><a href="#" class="action-link" data-action="lookup-pick-row">选择</a></td></tr>';
        }
        return '<tr data-row-key="' + escapeAttr(rowKey) + '" data-name="' + escapeAttr(row.name) + '">' +
          '<td class="col-check"><label class="lookup-check"><input type="checkbox"' + checked + '><span class="lookup-check-inner"></span></label></td>' +
          '<td class="lookup-name-cell">' + escapeHtml(row.name) + '</td>' +
          '<td>' + escapeHtml(row.unit || '-') + '</td>' +
          '<td>' + escapeHtml(row.dept || '-') + '</td>' +
          '<td>' + escapeHtml(row.chargeUnit || '-') + '</td>' +
          '<td>' + escapeHtml(row.batch || '-') + '</td>' +
          '<td>' + escapeHtml(row.sort || '-') + '</td></tr>';
      }
      if (isGreater) {
        return '<tr data-row-key="' + escapeAttr(rowKey) + '" data-name="' + escapeAttr(row.name) + '"' + rowClass + '>' +
          '<td class="col-check"><label class="lookup-check"><input type="checkbox"' + checked + '><span class="lookup-check-inner"></span></label></td>' +
          '<td class="lookup-name-cell">' + escapeHtml(row.name) + '</td>' +
          '<td class="lookup-docno-cell">' + escapeHtml(row.docNo || '-') + '</td>' +
          '<td><span class="lookup-status-tag">' + escapeHtml(row.status || '有效') + '</span></td></tr>';
      }
      return '<tr data-name="' + escapeAttr(row.name) + '"><td class="col-check"><label class="lookup-check"><input type="checkbox"' + checked + '><span class="lookup-check-inner"></span></label></td>' +
        '<td>' + seq + '</td><td class="lookup-name-cell">' + row.name + '</td><td>' + (row.bizCategory || '-') + '</td>' +
        '<td>' + (row.biz || '-') + '</td><td>' + (row.level || '-') + '</td>' +
        '<td><span class="lookup-status-tag">' + (row.status || '有效') + '</span></td></tr>';
    }).join('');

    tbody.querySelectorAll('input[type="checkbox"]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var tr = chk.closest('tr');
        if (isMulti) {
          var key = tr?.getAttribute('data-row-key') || '';
          var selected = getLookupSelectedKeys(modal);
          if (chk.checked) selected.add(key);
          else selected.delete(key);
          tr?.classList.toggle('is-selected', chk.checked);
          updateLookupSelectedCount(modal);
          updateLookupPageCheckAll(modal);
          return;
        }
        if (!chk.checked) {
          modal._selectedName = '';
          updateLookupSelectedCount(modal);
          return;
        }
        tbody.querySelectorAll('input[type="checkbox"]').forEach(function (other) {
          if (other !== chk) other.checked = false;
        });
        modal._selectedName = tr?.getAttribute('data-name') || '';
        updateLookupSelectedCount(modal);
        var scrollEl = modal.querySelector('.lookup-table-scroll');
        if (scrollEl && tr) {
          scrollEl.scrollTop = Math.max(0, tr.offsetTop + tr.offsetHeight - scrollEl.clientHeight);
        }
      });
    });
    tbody.querySelectorAll('tr').forEach(function (tr) {
      tr.addEventListener('click', function (e) {
        if (e.target.closest('.lookup-check, input[type="checkbox"], .action-link, [data-action="lookup-pick-row"]')) return;
        if (isInstSingle) return;
        var chk = tr.querySelector('input[type="checkbox"]');
        if (!chk) return;
        chk.checked = isMulti ? !chk.checked : true;
        chk.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
    tbody.querySelectorAll('[data-action="lookup-pick-row"]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var tr = link.closest('tr');
        var name = tr?.getAttribute('data-name') || '';
        if (!name) return;
        modal._selectedName = name;
        if (isInstitutionSinglePicker(modal) && lookupPickerTarget?.getAttribute('data-field') === 'parentRule') {
          var parentModal = document.getElementById('appModal');
          applyRuleParentInstitutionPick(parentModal, name);
        }
        tbody.querySelectorAll('input[type="checkbox"]').forEach(function (other) {
          other.checked = other.closest('tr') === tr;
        });
        var subModal = document.getElementById('appModalSub');
        var okBtn = subModal?.querySelector('.app-modal-ok');
        if (okBtn) {
          okBtn.click();
          return;
        }
        if (typeof subModal?._onOk === 'function') {
          var ok = subModal._onOk();
          if (ok !== false) closeSubModal();
        }
      });
    });
    updateLookupSelectedCount(modal);
    updateLookupPageCheckAll(modal);
    bindLookupPageCheckAll(modal);
  }

  function bindLookupTablePicker(modal, config) {
    config = config || {};
    var isInst = isInstitutionLookupPicker(modal);
    var isInstSingle = isInstitutionSinglePicker(modal);
    var isFlow = isFlowLookupPicker(modal);
    var isGreater = isGreaterLookupPicker(modal);
    if ((isInst && !isInstSingle) || isFlow || isGreater) {
      modal._selectedKeys = new Set();
      var current = config.current && !/^请选择|^选择/.test(config.current) ? config.current : '';
      var rowsKey = modal.querySelector('.lookup-table-picker')?.getAttribute('data-picker-rows-key') || '';
      if (current) {
        if (isGreater) {
          var names = parseInstitutionNamesFromValue(current);
          getPickerRows(rowsKey).forEach(function (row) {
            if (names.indexOf(row.name) >= 0) {
              getLookupSelectedKeys(modal).add(getLookupPickerRowKey(row, rowsKey));
            }
          });
        } else {
          getPickerRows(rowsKey).forEach(function (row) {
            if (row.name === current) getLookupSelectedKeys(modal).add(getLookupPickerRowKey(row, rowsKey));
          });
        }
      }
      modal._selectedName = current;
    } else {
      modal._selectedName = config.current && !/^请选择|^选择/.test(config.current) ? config.current : '';
    }
    modal._filteredRows = filterLookupTableRows(modal);
    renderLookupTablePicker(modal);

    var searchBtn = modal.querySelector('[data-action="lookup-table-search"]');
    var resetBtn = modal.querySelector('[data-action="lookup-table-reset"]');
    searchBtn?.addEventListener('click', function (e) {
      e.preventDefault();
      modal._filteredRows = filterLookupTableRows(modal);
      modal.querySelector('.lookup-table-footer')?.setAttribute('data-page', '1');
      renderLookupTablePicker(modal);
    });
    resetBtn?.addEventListener('click', function (e) {
      e.preventDefault();
      var nameInput = modal.querySelector('[data-field="pickName"]');
      var noInput = modal.querySelector('[data-field="pickNo"]');
      var levelSelect = modal.querySelector('[data-field="pickLevel"]');
      var deptInput = modal.querySelector('[data-field="pickDeptUnit"]');
      if (nameInput) nameInput.value = '';
      if (noInput) noInput.value = '';
      if (levelSelect) {
        levelSelect.selectedIndex = 0;
        refreshCustomSelectUI(levelSelect);
      }
      if (deptInput) {
        deptInput.value = '';
        deptInput.classList.remove('has-value');
      }
      modal._filteredRows = filterLookupTableRows(modal);
      modal.querySelector('.lookup-table-footer')?.setAttribute('data-page', '1');
      renderLookupTablePicker(modal);
    });
    modal.querySelector('[data-action="lookup-filter-toggle"]')?.addEventListener('click', function (e) {
      e.preventDefault();
      e.currentTarget.classList.toggle('is-open');
    });
    modal.querySelector('[data-action="lookup-select-all"]')?.addEventListener('click', function (e) {
      e.preventDefault();
      if (!isMultiLookupPicker(modal)) return;
      var selected = getLookupSelectedKeys(modal);
      modal.querySelectorAll('.lookup-table-body tr[data-row-key]').forEach(function (tr) {
        var key = tr.getAttribute('data-row-key') || '';
        var chk = tr.querySelector('input[type="checkbox"]');
        if (!chk) return;
        chk.checked = true;
        selected.add(key);
        tr.classList.add('is-selected');
      });
      updateLookupSelectedCount(modal);
      updateLookupPageCheckAll(modal);
    });
    modal.querySelector('[data-action="lookup-clear-select"]')?.addEventListener('click', function (e) {
      e.preventDefault();
      modal._selectedName = '';
      if (isMultiLookupPicker(modal)) getLookupSelectedKeys(modal).clear();
      modal.querySelectorAll('.lookup-table-body input[type="checkbox"]').forEach(function (chk) {
        chk.checked = false;
        chk.closest('tr')?.classList.remove('is-selected');
      });
      updateLookupSelectedCount(modal);
      updateLookupPageCheckAll(modal);
    });
    modal.querySelector('[data-action="lookup-confirm-select"]')?.addEventListener('click', function (e) {
      e.preventDefault();
      var subModal = document.getElementById('appModalSub');
      var okBtn = subModal?.querySelector('.app-modal-ok');
      if (okBtn) {
        okBtn.click();
        return;
      }
      if (typeof subModal?._onOk === 'function') {
        var ok = subModal._onOk();
        if (ok !== false) closeSubModal();
      }
    });
  }

  function openLookupTablePicker(inputEl, config) {
    config = config || {};
    lookupPickerTarget = inputEl;
    var current = (inputEl?.value || '').trim();
    openSubModal(
      config.title || '选择制度',
      config.bodyHtml || institutionPickerModalHtml(),
      config.noFooter ? '' : modalFooterCancelOk(),
      function () {
        var sub = document.getElementById('appModalSub');
        var bd = sub?.querySelector('.app-modal-bd') || sub;
        var name = '';
        if (isInstitutionSinglePicker(bd)) {
          name = bd._selectedName || '';
          if (!name) { toast(config.emptyMsg || '请选择'); return false; }
          if (lookupPickerTarget?.getAttribute('data-field') === 'parentRule') {
            var parentModal = document.getElementById('appModal');
            name = applyRuleParentInstitutionPick(parentModal, name);
          } else {
            var instRow = findInstitutionPickerRow(name);
            if (instRow) name = formatInstitutionParentRuleDisplay(instRow);
          }
        } else if (isFlowLookupPicker(bd) || isGreaterLookupPicker(bd)) {
          var keys = Array.from(getLookupSelectedKeys(bd));
          if (!keys.length) { toast(config.emptyMsg || '请选择'); return false; }
          if (isGreaterLookupPicker(bd)) {
            name = keys.map(function (k) { return k.split('\x01').slice(1).join('\x01') || ''; }).filter(Boolean).join('');
          } else {
            name = keys[0] || '';
          }
          bd._selectedName = name;
        } else if (isInstitutionLookupPicker(bd)) {
          var instKeys = Array.from(getLookupSelectedKeys(bd));
          if (!instKeys.length) { toast(config.emptyMsg || '请选择'); return false; }
          name = instKeys[0].split('\x01').slice(1).join('\x01') || '';
          bd._selectedName = name;
        } else {
          name = sub?._selectedName || sub?.querySelector('.lookup-table-body input[type="checkbox"]:checked')?.closest('tr')?.getAttribute('data-name');
          if (!name) { toast(config.emptyMsg || '请选择'); return false; }
        }
        if (lookupPickerTarget) {
          var tagsWrap = lookupPickerTarget.closest('.picker-tags-field');
          if (tagsWrap) {
            if (isGreaterLookupPicker(bd) || isFlowLookupPicker(bd)) {
              keys.forEach(function (k) {
                var itemName = isGreaterLookupPicker(bd)
                  ? (k.split('\x01').slice(1).join('\x01') || '')
                  : k;
                if (itemName) appendPickerTag(tagsWrap, itemName);
              });
            } else if (name) {
              appendPickerTag(tagsWrap, name);
            }
          } else {
            lookupPickerTarget.value = name;
            lookupPickerTarget.classList.add('has-value');
          }
        }
        return true;
      },
      { size: config.size || 'inst-picker', noFooter: !!config.noFooter }
    );
    setTimeout(function () {
      var sub = document.getElementById('appModalSub');
      var bd = sub?.querySelector('.app-modal-bd') || sub;
      bindLookupTablePicker(bd, { current: current });
      bd?.querySelectorAll('.lookup-filter-item .form-select').forEach(function (sel) {
        enhanceCustomSelect(sel, 'is-modal');
      });
    }, 0);
  }

  function openInstitutionPicker(inputEl) {
    openLookupTablePicker(inputEl, {
      title: '选择制度',
      bodyHtml: institutionPickerModalHtml(),
      emptyMsg: '请选择制度',
      noFooter: true,
    });
  }

  function openGreaterInstitutionPicker(inputEl) {
    openLookupTablePicker(inputEl, {
      title: '选择上位制度',
      bodyHtml: greaterInstitutionPickerModalHtml(),
      emptyMsg: '请选择上位制度',
      size: 'greater-inst-picker',
      noFooter: true,
    });
  }

  function openFlowPicker(inputEl) {
    openLookupTablePicker(inputEl, {
      title: '选择流程',
      bodyHtml: flowPickerModalHtml(),
      emptyMsg: '请选择旧流程',
      noFooter: true,
    });
  }

  function openPlanDeclarationPicker(inputEl, config) {
    config = config || {};
    openLookupTablePicker(inputEl, {
      title: config.title || '制度计划申报',
      bodyHtml: planDeclarationPickerModalHtml(),
      emptyMsg: config.emptyMsg || '请选择对应计划',
    });
  }

  function openPlanPicker(inputEl) {
    openPlanDeclarationPicker(inputEl);
  }

  function openAbolishPlanPicker(inputEl) {
    openPlanDeclarationPicker(inputEl, { emptyMsg: '请选择对应计划' });
  }

  function personPickerPaginationHtml(total, page, pageSize) {
    return buildAntPaginationHtml(total, page, pageSize, 'lookup-page-', '条数据');
  }

  function personPickerModalHtml(opts) {
    opts = opts || {};
    var codeLabel = opts.codeLabel || '学号';
    var deptLabel = opts.deptLabel || '部门';
    var displayTotal = opts.displayTotal != null ? opts.displayTotal
      : ((window.PICKER_DATA && window.PICKER_DATA.displayTotals)
        ? window.PICKER_DATA.displayTotals.person : 12227);
    var selectedBar = opts.hideSelectedBar ? '' :
      '<div class="person-picker-selected-bar"><span class="person-picker-selected-label">已选列表</span>' +
      '<div class="person-picker-selected-tags"></div></div>';
    return '<div class="lookup-table-picker person-picker-mode" data-display-total="' + displayTotal + '">' +
      '<div class="lookup-search-card">' +
      '<form class="lookup-search-form" onsubmit="return false">' +
      '<div class="lookup-search-row lookup-search-row-filters-only">' +
      '<div class="lookup-table-filters">' +
      '<div class="lookup-filter-item"><label>姓名</label><input class="form-input" data-field="personName" placeholder="请输入"></div>' +
      '<div class="lookup-filter-item"><label>' + escapeHtml(codeLabel) + '</label><input class="form-input" data-field="personCode" placeholder="请输入"></div>' +
      '<div class="lookup-filter-item"><label>' + escapeHtml(deptLabel) + '</label>' +
      '<div class="picker-field is-field-picker is-lookup-filter-picker">' +
      '<input class="form-input picker-input" data-field="personDept" data-picker-field="personDept" data-picker-kind="org-tree" placeholder="请选择" readonly></div></div>' +
      '<button type="button" class="btn btn-primary" data-action="person-picker-search">查询</button>' +
      '<button type="button" class="btn" data-action="person-picker-reset">重置</button>' +
      '</div></div></form></div>' +
      '<div class="lookup-table-scroll"><table class="data-table lookup-data-table person-picker-table">' +
      '<colgroup><col style="width:48px"><col style="width:60px"><col style="width:100px"><col style="width:120px"><col></colgroup>' +
      '<thead><tr><th class="col-radio"></th><th>序号</th><th>姓名</th><th>员工编号</th><th>组织机构</th></tr></thead>' +
      '<tbody class="person-picker-body"></tbody></table></div>' +
      '<div class="lookup-table-footer person-picker-footer" data-page="1" data-page-size="30" data-total="0"></div>' +
      selectedBar + '</div>';
  }

  function updatePersonPickerTitle(sub) {
    if (!sub) sub = document.getElementById('appModalSub');
    var titleEl = sub?.querySelector('.app-modal-title');
    if (!titleEl) return;
    if (sub._flowSubmitReviewMode) {
      titleEl.textContent = '选择人员--总法律顾问';
      return;
    }
    var count = sub._selectedPerson ? 1 : 0;
    titleEl.textContent = '选择人员-已选' + count + '人';
  }

  function updatePersonPickerTags(sub) {
    if (!sub) sub = document.getElementById('appModalSub');
    var box = sub?.querySelector('.person-picker-selected-tags');
    if (!box) return;
    if (!sub._selectedPerson) {
      box.innerHTML = '';
      return;
    }
    var p = sub._selectedPerson;
    var label = p.name + '-' + p.org;
    box.innerHTML = '<span class="person-picker-tag">' + escapeHtml(label) +
      '<button type="button" class="person-picker-tag-remove" aria-label="移除">×</button></span>';
    box.querySelector('.person-picker-tag-remove')?.addEventListener('click', function () {
      sub._selectedPerson = null;
      sub.querySelectorAll('.person-picker-body input[type="radio"]').forEach(function (r) { r.checked = false; });
      sub.querySelectorAll('.person-picker-body tr.is-selected').forEach(function (tr) { tr.classList.remove('is-selected'); });
      updatePersonPickerTags(sub);
      updatePersonPickerTitle(sub);
    });
  }

  function filterPersonPickerRows(sub) {
    var allRows = getPickerRows('personPickerRows');
    if (!allRows.length) {
      allRows = [
        { name: '周志辉', code: '99010001', org: '西南油气田公司/公司机关/企管法规部' },
        { name: '张三', code: '99010002', org: '西南油气田公司/公司机关/企管法规部' },
        { name: '李四', code: '99010003', org: '西南油气田公司/公司机关/办公室' },
        { name: '王五', code: '99010004', org: '西南油气田公司/公司机关/财务部' },
        { name: '唐燕', code: '99000001', org: '四川川港燃气有限责任公司/四川川港燃气有限责任公司' },
        { name: '唐燕', code: '99000001', org: '西南油气田公司/公司机关/企管法规部' },
        { name: '毛云峰', code: '50239169', org: '西南油气田公司/公司机关/办公室' },
        { name: '刘晓蛟', code: '99063020', org: '西南油气田公司/公司机关/人力资源部（党委组织部）' },
        { name: '李超', code: '99022787', org: '西南油气田公司/公司机关/气田开发管理部' },
      ];
    }
    var name = normalizeText(sub.querySelector('[data-field="personName"]')?.value || '');
    var code = normalizeText(sub.querySelector('[data-field="personCode"]')?.value || '');
    var dept = (sub.querySelector('[data-field="personDept"]')?.value || '').trim();
    return allRows.filter(function (row) {
      var okName = !name || normalizeText(row.name).indexOf(name) >= 0;
      var okCode = !code || normalizeText(row.code).indexOf(code) >= 0;
      var okDept = !dept || dept === '请选择' || normalizeText(row.org).indexOf(normalizeText(dept)) >= 0;
      return okName && okCode && okDept;
    });
  }

  function selectPersonPickerRow(sub, rowData) {
    sub._selectedPerson = rowData;
    updatePersonPickerTags(sub);
    updatePersonPickerTitle(sub);
  }

  function renderPersonPickerTable(sub) {
    if (!sub) sub = document.getElementById('appModalSub');
    var root = sub?.querySelector('.person-picker-mode') || sub?.querySelector('.lookup-table-picker');
    if (!root) return;
    var tbody = sub.querySelector('.person-picker-body');
    var footer = sub.querySelector('.person-picker-footer');
    var filtered = sub._filteredPersonRows || [];
    var page = parseInt(footer.getAttribute('data-page') || '1', 10);
    var pageSize = parseInt(footer.getAttribute('data-page-size') || '30', 10);
    var displayTotal = parseInt(root.getAttribute('data-display-total') || '0', 10);
    var paginationTotal = displayTotal > 0 ? displayTotal : filtered.length;
    var totalPages = Math.max(1, Math.ceil(paginationTotal / pageSize));
    if (page > totalPages) page = totalPages;
    footer.setAttribute('data-page', String(page));
    footer.setAttribute('data-total', String(paginationTotal));
    footer.innerHTML = personPickerPaginationHtml(paginationTotal, page, pageSize);
    bindLookupTablePagination(sub, renderPersonPickerTable);

    var start = (page - 1) * pageSize;
    var slice = filtered.slice(start, start + pageSize);
    if (!slice.length) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state">暂无数据</div></td></tr>';
      return;
    }
    var multiStaff = !!sub._flowAnalysisStaffMode;
    tbody.innerHTML = slice.map(function (row, idx) {
      var seq = start + idx + 1;
      var selected = multiStaff
        ? (sub._selectedPersons || []).some(function (p) {
          return p.name === row.name && p.code === row.code && p.org === row.org;
        })
        : sub._selectedPerson && sub._selectedPerson.name === row.name &&
          sub._selectedPerson.code === row.code && sub._selectedPerson.org === row.org;
      var inputType = multiStaff ? 'checkbox' : 'radio';
      var inputName = multiStaff ? '' : ' name="personPickRadio"';
      return '<tr data-person-key="' + escapeAttr(row.name + '|' + row.code + '|' + row.org) + '"' +
        (selected ? ' class="is-selected"' : '') + '>' +
        '<td class="col-radio"><label class="person-radio"><input type="' + inputType + '"' + inputName +
        (selected ? ' checked' : '') + '><span class="person-radio-inner"></span></label></td>' +
        '<td>' + seq + '</td><td class="lookup-name-cell">' + escapeHtml(row.name) + '</td><td>' + escapeHtml(row.code) + '</td>' +
        '<td class="person-org-cell lookup-name-cell">' + escapeHtml(row.org) + '</td></tr>';
    }).join('');

    if (multiStaff) {
      tbody.querySelectorAll('input[type="checkbox"]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          var tr = chk.closest('tr');
          var key = tr?.getAttribute('data-person-key') || '';
          var parts = key.split('|');
          var rowData = { name: parts[0] || '', code: parts[1] || '', org: parts[2] || '' };
          toggleFlowAnalysisStaffPerson(sub, rowData);
          var stillSelected = (sub._selectedPersons || []).some(function (p) {
            return p.name === rowData.name && p.code === rowData.code && p.org === rowData.org;
          });
          chk.checked = stillSelected;
          tr?.classList.toggle('is-selected', stillSelected);
        });
      });
      tbody.querySelectorAll('tr').forEach(function (tr) {
        tr.addEventListener('click', function (e) {
          if (e.target.closest('input[type="checkbox"]')) return;
          var chk = tr.querySelector('input[type="checkbox"]');
          if (!chk) return;
          chk.checked = !chk.checked;
          chk.dispatchEvent(new Event('change', { bubbles: true }));
        });
      });
      return;
    }

    tbody.querySelectorAll('input[type="radio"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (!radio.checked) return;
        var tr = radio.closest('tr');
        var key = tr?.getAttribute('data-person-key') || '';
        var parts = key.split('|');
        tbody.querySelectorAll('tr').forEach(function (r) { r.classList.remove('is-selected'); });
        tr?.classList.add('is-selected');
        selectPersonPickerRow(sub, { name: parts[0] || '', code: parts[1] || '', org: parts[2] || '' });
      });
    });
    tbody.querySelectorAll('tr').forEach(function (tr) {
      tr.addEventListener('click', function (e) {
        if (e.target.closest('input[type="radio"]')) return;
        var radio = tr.querySelector('input[type="radio"]');
        if (!radio) return;
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  }

  function bindPersonPickerModal(sub, parsed) {
    parsed = parsed || { name: '', org: '' };
    sub._filteredPersonRows = filterPersonPickerRows(sub);
    if (parsed.name) {
      var matched = sub._filteredPersonRows.find(function (row) {
        return row.name === parsed.name && (!parsed.org || row.org === parsed.org);
      }) || getPickerRows('personPickerRows').find(function (row) {
        return row.name === parsed.name && (!parsed.org || row.org === parsed.org);
      });
      sub._selectedPerson = matched || { name: parsed.name, code: '', org: parsed.org };
    } else {
      sub._selectedPerson = null;
    }
    renderPersonPickerTable(sub);
    updatePersonPickerTags(sub);
    updatePersonPickerTitle(sub);

    sub.querySelector('[data-action="person-picker-search"]')?.addEventListener('click', function (e) {
      e.preventDefault();
      sub._filteredPersonRows = filterPersonPickerRows(sub);
      sub.querySelector('.person-picker-footer')?.setAttribute('data-page', '1');
      renderPersonPickerTable(sub);
    });
    sub.querySelector('[data-action="person-picker-reset"]')?.addEventListener('click', function (e) {
      e.preventDefault();
      var nameInput = sub.querySelector('[data-field="personName"]');
      var codeInput = sub.querySelector('[data-field="personCode"]');
      var deptInput = sub.querySelector('[data-field="personDept"]');
      if (nameInput) nameInput.value = '';
      if (codeInput) codeInput.value = '';
      if (deptInput) {
        deptInput.value = '';
        deptInput.classList.remove('has-value');
      }
      sub._filteredPersonRows = filterPersonPickerRows(sub);
      sub.querySelector('.person-picker-footer')?.setAttribute('data-page', '1');
      renderPersonPickerTable(sub);
    });
  }

  function personPickerLabel(row) {
    return (row.name || '') + '-' + (row.org || '');
  }

  function flowAnalysisStaffUnitKey(org) {
    var parts = String(org || '').split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 1] : String(org || '');
  }

  function parseFlowAnalysisStaffTags(tags) {
    return (tags || []).map(function (tag) {
      var idx = tag.lastIndexOf('-');
      if (idx <= 0) return { name: tag, code: '', org: '' };
      return { name: tag.slice(0, idx), code: '', org: tag.slice(idx + 1) };
    });
  }

  function updateFlowAnalysisStaffPickerTitle(sub) {
    if (!sub) sub = document.getElementById('appModalSub');
    var titleEl = sub?.querySelector('.app-modal-title');
    if (!titleEl) return;
    var count = (sub._selectedPersons || []).length;
    titleEl.textContent = '选择人员-已选' + count + '人';
  }

  function updateFlowAnalysisStaffPickerTags(sub) {
    if (!sub) sub = document.getElementById('appModalSub');
    var box = sub?.querySelector('.person-picker-selected-tags');
    if (!box) return;
    var selected = sub._selectedPersons || [];
    if (!selected.length) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = selected.map(function (row, idx) {
      return '<span class="person-picker-tag" data-person-index="' + idx + '">' + escapeHtml(personPickerLabel(row)) +
        '<button type="button" class="person-picker-tag-remove" aria-label="移除">×</button></span>';
    }).join('');
    box.querySelectorAll('.person-picker-tag-remove').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tag = btn.closest('.person-picker-tag');
        var index = parseInt(tag?.getAttribute('data-person-index') || '-1', 10);
        if (index < 0) return;
        sub._selectedPersons.splice(index, 1);
        renderPersonPickerTable(sub);
        updateFlowAnalysisStaffPickerTags(sub);
        updateFlowAnalysisStaffPickerTitle(sub);
      });
    });
  }

  function toggleFlowAnalysisStaffPerson(sub, rowData) {
    sub._selectedPersons = sub._selectedPersons || [];
    var unitKey = flowAnalysisStaffUnitKey(rowData.org);
    var existingIdx = sub._selectedPersons.findIndex(function (p) {
      return flowAnalysisStaffUnitKey(p.org) === unitKey;
    });
    var sameIdx = sub._selectedPersons.findIndex(function (p) {
      return p.name === rowData.name && p.code === rowData.code && p.org === rowData.org;
    });
    if (sameIdx >= 0) {
      sub._selectedPersons.splice(sameIdx, 1);
    } else {
      if (existingIdx >= 0) sub._selectedPersons.splice(existingIdx, 1);
      sub._selectedPersons.push(rowData);
    }
    updateFlowAnalysisStaffPickerTags(sub);
    updateFlowAnalysisStaffPickerTitle(sub);
  }

  function bindFlowAnalysisStaffPickerModal(sub, parsedTags) {
    sub._flowAnalysisStaffMode = true;
    sub._selectedPersons = parseFlowAnalysisStaffTags(parsedTags || []);
    sub._selectedPerson = null;
    sub._filteredPersonRows = filterPersonPickerRows(sub);
    renderPersonPickerTable(sub);
    updateFlowAnalysisStaffPickerTags(sub);
    updateFlowAnalysisStaffPickerTitle(sub);

    sub.querySelector('[data-action="person-picker-search"]')?.addEventListener('click', function (e) {
      e.preventDefault();
      sub._filteredPersonRows = filterPersonPickerRows(sub);
      sub.querySelector('.person-picker-footer')?.setAttribute('data-page', '1');
      renderPersonPickerTable(sub);
    });
    sub.querySelector('[data-action="person-picker-reset"]')?.addEventListener('click', function (e) {
      e.preventDefault();
      var nameInput = sub.querySelector('[data-field="personName"]');
      var codeInput = sub.querySelector('[data-field="personCode"]');
      var deptInput = sub.querySelector('[data-field="personDept"]');
      if (nameInput) nameInput.value = '';
      if (codeInput) codeInput.value = '';
      if (deptInput) {
        deptInput.value = '';
        deptInput.classList.remove('has-value');
      }
      sub._filteredPersonRows = filterPersonPickerRows(sub);
      sub.querySelector('.person-picker-footer')?.setAttribute('data-page', '1');
      renderPersonPickerTable(sub);
    });
  }

  function openFlowAnalysisStaffPicker(inputEl) {
    var tagsWrap = inputEl?.closest('.picker-tags-field');
    lookupPickerTarget = inputEl;
    var currentTags = tagsWrap ? getPickerTags(tagsWrap) : parseTagsValue(inputEl?.value || '');
    openSubModal(
      '选择人员-已选0人',
      personPickerModalHtml(),
      modalFooterCancelOk(),
      function () {
        var sub = document.getElementById('appModalSub');
        var selected = sub?._selectedPersons || [];
        if (!selected.length) {
          toast('请选择');
          return false;
        }
        var wrap = lookupPickerTarget?.closest('.picker-tags-field');
        if (wrap) setPickerTags(wrap, selected.map(personPickerLabel));
        return true;
      },
      { size: 'inst-picker' }
    );
    setTimeout(function () {
      var sub = document.getElementById('appModalSub');
      if (!sub) return;
      bindFlowAnalysisStaffPickerModal(sub, currentTags);
    }, 0);
  }

  function openFlowSubmitReviewPicker(inputEl) {
    lookupPickerTarget = inputEl;
    var current = (inputEl?.value || '').trim();
    var parsed = { name: current && current !== '请选择' ? current : '', org: '' };
    var subModal = ensureModalSub();
    subModal.classList.add('is-center-compact');
    openSubModal(
      '选择人员--总法律顾问',
      personPickerModalHtml({ codeLabel: '编号', deptLabel: '机构', hideSelectedBar: true, displayTotal: 3630 }),
      modalFooterCancelOk(),
      function () {
        var sub = document.getElementById('appModalSub');
        if (!sub || !sub._selectedPerson) {
          toast('请选择');
          return false;
        }
        if (lookupPickerTarget) {
          lookupPickerTarget.value = sub._selectedPerson.name;
          lookupPickerTarget.classList.add('has-value');
        }
        return true;
      },
      {
        size: 'inst-picker',
        onDismiss: function () {
          var m = document.getElementById('appModalSub');
          if (!m) return;
          m.classList.remove('is-center-compact');
          delete m._flowSubmitReviewMode;
        },
      }
    );
    setTimeout(function () {
      var sub = document.getElementById('appModalSub');
      if (!sub) return;
      sub._flowSubmitReviewMode = true;
      sub._selectedPerson = null;
      bindPersonPickerModal(sub, parsed);
      updatePersonPickerTitle(sub);
    }, 0);
  }

  function openPersonPicker(inputEl) {
    lookupPickerTarget = inputEl;
    var current = (inputEl?.value || '').trim();
    var parsed = parseReporterPersonValue(current);
    openSubModal(
      '选择人员-已选0人',
      personPickerModalHtml(),
      modalFooterCancelOk(),
      function () {
        var sub = document.getElementById('appModalSub');
        if (!sub || !sub._selectedPerson) {
          toast('请选择填报人');
          return false;
        }
        if (lookupPickerTarget) {
          var p = sub._selectedPerson;
          lookupPickerTarget.value = p.name + '-' + p.org;
          lookupPickerTarget.classList.add('has-value');
          syncOpinionAffixClear(lookupPickerTarget);
        }
        return true;
      },
      { size: 'inst-picker' }
    );
    setTimeout(function () {
      var sub = document.getElementById('appModalSub');
      if (!sub) return;
      sub._selectedPerson = null;
      bindPersonPickerModal(sub, parsed);
    }, 0);
  }

  function openOrgDeptPicker(inputEl) {
    openDeptOrgTreePicker(inputEl, { title: '请选择', emptyMsg: '请选择归口部门', single: true });
  }

  function validateDeclarationPlan(vals, planType) {
    if ((planType === '修订' || planType === '废止') && (!vals.oldName || vals.oldName === '选择制度')) {
      toast('请选择旧制度'); return false;
    }
    if (planType !== '废止' && !vals.name) { toast('请输入制度名称'); return false; }
    if (!vals.reason || vals.reason === '请选择申报事由') { toast('请选择申报事由'); return false; }
    if (!vals.finishDate) { toast('请选择计划完成时间'); return false; }
    if (!vals.dept || vals.dept === '请选择') { toast('请选择申报部门'); return false; }
    if (planType !== '废止' && (!vals.createRule || vals.createRule === '请选择')) { toast('请选择创建细则'); return false; }
    if (!vals.owner) { toast('请填写承办人'); return false; }
    return true;
  }

  function validateUnitDeclarationPlan(vals, planType) {
    if (planType === '修订' && (!vals.oldName || vals.oldName === '选择流程')) {
      toast('请选择旧流程'); return false;
    }
    if (!vals.name) { toast('请输入流程名称'); return false; }
    if (!vals.reason || vals.reason === '请选择申报事由') { toast('请选择申报事由'); return false; }
    if (!vals.finishDate) { toast('请选择计划完成时间'); return false; }
    if (!vals.dept || vals.dept === '请选择') { toast('请选择申报部门'); return false; }
    return true;
  }

  function declarationPlanModalHtml(planType, prefilled) {
    prefilled = prefilled || {};
    planType = planType || '新建';
    var isAbolish = planType === '废止';
    var isRevise = planType === '修订';
    var fields = [
      horizontalFormField({ name: 'planType', label: '制度计划类型', type: 'static', value: planType }),
    ];
    if (isRevise || isAbolish) {
      fields.push(horizontalFormField({
        name: 'oldName', label: '旧制度名称', type: 'picker', pickerKind: 'institution', optionKey: 'institutionLookup', value: prefilled.oldName,
      }));
    }
    if (!isAbolish) {
      fields.push(horizontalFormField({
        name: 'name', label: '拟建制度名称', placeholder: '请输入', maxlength: 50, value: defaultInstitutionName(prefilled.name),
      }));
    }
    fields.push(
      horizontalFormField({ name: 'reason', label: '申报事由', type: 'select', optionKey: 'declarationReason', value: prefilled.reason }),
      horizontalFormField({ name: 'finishDate', label: '计划完成时间', type: 'date', value: prefilled.finishDate || '2026-11-30' }),
      horizontalFormField({ name: 'dept', label: '申报部门', type: 'picker', pickerKind: 'org-tree', value: prefilled.dept })
    );
    if (!isAbolish) {
      fields.push(horizontalFormField({ name: 'createRule', label: '创建细则', type: 'select', optionKey: 'createRule', value: prefilled.createRule }));
    }
    fields.push(horizontalFormField({ name: 'owner', label: '承办人', placeholder: '请填写', value: prefilled.owner }));
    return '<form class="plan-form">' + fields.join('') + '</form>';
  }

  function unitDeclarationPlanModalHtml(planType, prefilled) {
    prefilled = prefilled || {};
    planType = planType || '新建';
    var fields = [
      horizontalFormField({ name: 'planType', label: '流程计划类型', type: 'static', value: planType }),
    ];
    if (planType === '修订') {
      fields.push(horizontalFormField({
        name: 'oldName', label: '旧流程名称', type: 'picker', pickerKind: 'flow', optionKey: 'flowLookup', value: prefilled.oldName,
      }));
    }
    fields.push(
      horizontalFormField({ name: 'name', label: '拟建流程名称', placeholder: '请输入', maxlength: 30, value: prefilled.name }),
      horizontalFormField({ name: 'reason', label: '申报事由', type: 'select', optionKey: 'unitDeclarationReason', value: prefilled.reason }),
      horizontalFormField({ name: 'finishDate', label: '计划完成时间', type: 'date', value: prefilled.finishDate || '2026-11-30' }),
      horizontalFormField({ name: 'dept', label: '申报部门', type: 'picker', pickerKind: 'org-tree', value: prefilled.dept })
    );
    return '<form class="plan-form">' + fields.join('') + '</form>';
  }

  function plainCell(val) {
    return String(val || '').replace(/<[^>]+>/g, '').trim();
  }

  function capabilityPositionCheckboxField(value) {
    var selected = (value || '制度、流程').split(/[、,]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var opts = ['制度', '流程'];
    var boxes = opts.map(function (o) {
      return '<label class="notice-checkbox"><input type="checkbox" data-field="position" value="' + o + '"' + (selected.indexOf(o) >= 0 ? ' checked' : '') + '><span>' + o + '</span></label>';
    }).join('');
    return '<div class="plan-form-item"><label class="plan-form-label"><span class="req">*</span>作用位置</label><div class="plan-form-control"><div class="notice-checkbox-group">' + boxes + '</div></div></div>';
  }

  function capabilityEnabledOn(cells, options) {
    if (options && options.enabled !== undefined) return !!options.enabled;
    var raw = String(cells[2] || '');
    if (raw.indexOf('is-checked') >= 0) return true;
    if (raw.indexOf('cap-switch') >= 0) return false;
    return plainCell(cells[2]) !== '';
  }

  function capabilityParentPlateField(parentName) {
    var val = parentName || '';
    return '<div class="plan-form-item"><label class="plan-form-label"><span class="req">*</span>业务版块</label><div class="plan-form-control">' +
      '<div class="input-with-count"><input class="form-input is-readonly-field" type="text" data-field="parentPlate" readonly disabled maxlength="30" value="' + escapeAttr(val) + '">' +
      '<span class="input-char-count">' + String(val.length) + ' / 30</span></div></div></div>';
  }

  function capabilityPositionMultiSelectField(value) {
    var selected = (value || '').split(/[、,]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var tagsHtml = selected.map(function (t) {
      return '<span class="cap-pos-tag" data-value="' + escapeAttr(t) + '"><span>' + escapeHtml(t) + '</span><button type="button" class="cap-pos-tag-remove" aria-label="移除">&times;</button></span>';
    }).join('');
    var optsHtml = ['制度', '流程'].map(function (o) {
      var picked = selected.indexOf(o) >= 0;
      return '<div class="cap-pos-option' + (picked ? ' is-picked' : '') + '" data-value="' + o + '">' +
        '<span class="cap-pos-option-check" aria-hidden="true">' + (picked ? '✓' : '') + '</span><span>' + o + '</span></div>';
    }).join('');
    return '<div class="plan-form-item"><label class="plan-form-label"><span class="req">*</span>作用位置</label><div class="plan-form-control">' +
      '<div class="cap-pos-select" data-cap-pos-select>' +
      '<div class="cap-pos-control" tabindex="0" role="combobox" aria-expanded="false">' +
      '<div class="cap-pos-tags">' + tagsHtml + '</div>' +
      '<span class="cap-pos-placeholder' + (selected.length ? ' is-hidden' : '') + '">请选择</span>' +
      '<input type="hidden" data-field="position" value="' + escapeAttr(selected.join('、')) + '">' +
      '</div><div class="cap-pos-dropdown" hidden>' + optsHtml + '</div></div></div></div>';
  }

  function capabilityEnabledSwitchField(enabled) {
    return '<div class="plan-form-item"><label class="plan-form-label"><span class="req">*</span>是否开启</label><div class="plan-form-control">' +
      '<input type="checkbox" class="cap-enabled-input" data-field="enabled" value="是"' + (enabled ? ' checked' : '') + ' hidden>' +
      capabilitySwitchHtml(!!enabled) +
      '</div></div>';
  }

  function bindCapabilityPositionSelect(wrap) {
    if (!wrap || wrap.dataset.capPosBound === '1') return;
    wrap.dataset.capPosBound = '1';
    var control = wrap.querySelector('.cap-pos-control');
    var dropdown = wrap.querySelector('.cap-pos-dropdown');
    var hidden = wrap.querySelector('[data-field="position"]');
    var tagsEl = wrap.querySelector('.cap-pos-tags');
    var placeholder = wrap.querySelector('.cap-pos-placeholder');
    if (!control || !dropdown || !hidden) return;

    function getSelected() {
      return (hidden.value || '').split(/[、,]/).map(function (s) { return s.trim(); }).filter(Boolean);
    }
    function setSelected(list) {
      hidden.value = list.join('、');
      tagsEl.innerHTML = list.map(function (t) {
        return '<span class="cap-pos-tag" data-value="' + escapeAttr(t) + '"><span>' + escapeHtml(t) + '</span><button type="button" class="cap-pos-tag-remove" aria-label="移除">&times;</button></span>';
      }).join('');
      if (placeholder) placeholder.classList.toggle('is-hidden', list.length > 0);
      dropdown.querySelectorAll('.cap-pos-option').forEach(function (opt) {
        var val = opt.getAttribute('data-value');
        var picked = list.indexOf(val) >= 0;
        opt.classList.toggle('is-picked', picked);
        var check = opt.querySelector('.cap-pos-option-check');
        if (check) check.textContent = picked ? '✓' : '';
      });
    }

    control.addEventListener('click', function (e) {
      if (e.target.closest('.cap-pos-tag-remove')) return;
      e.stopPropagation();
      var open = dropdown.hidden;
      document.querySelectorAll('.cap-pos-dropdown').forEach(function (panel) { panel.hidden = true; });
      dropdown.hidden = !open;
      control.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    dropdown.addEventListener('click', function (e) {
      var opt = e.target.closest('.cap-pos-option');
      if (!opt) return;
      e.stopPropagation();
      var val = opt.getAttribute('data-value');
      var list = getSelected();
      var idx = list.indexOf(val);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(val);
      setSelected(list);
    });
    tagsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.cap-pos-tag-remove');
      if (!btn) return;
      e.stopPropagation();
      var tag = btn.closest('.cap-pos-tag');
      var val = tag && tag.getAttribute('data-value');
      setSelected(getSelected().filter(function (t) { return t !== val; }));
    });
  }

  function bindCapabilityModal(modal) {
    var form = modal?.querySelector('.capability-form');
    if (!form) return;
    var sw = form.querySelector('.cap-enabled-input')?.closest('.plan-form-control')?.querySelector('.cap-switch');
    var input = form.querySelector('.cap-enabled-input');
    if (sw && input) {
      sw.addEventListener('click', function (e) {
        e.preventDefault();
        var on = !sw.classList.contains('is-checked');
        sw.classList.toggle('is-checked', on);
        sw.setAttribute('aria-checked', on ? 'true' : 'false');
        input.checked = on;
      });
    }
    form.querySelectorAll('[data-cap-pos-select]').forEach(bindCapabilityPositionSelect);
    if (!document.body.dataset.capPosDocBound) {
      document.body.dataset.capPosDocBound = '1';
      document.addEventListener('click', function () {
        document.querySelectorAll('.cap-pos-dropdown').forEach(function (panel) { panel.hidden = true; });
        document.querySelectorAll('.cap-pos-control').forEach(function (c) { c.setAttribute('aria-expanded', 'false'); });
      });
    }
  }

  function capabilityModalHtml(cells, options) {
    cells = cells || [];
    options = options || {};
    var mode = options.mode;
    if (!mode) {
      if (options.isPlateRow) mode = 'edit-plate';
      else mode = 'edit-child';
    }
    var nameVal = plainCell(cells[0]).replace(/^\+ /, '');
    if (mode === 'edit-plate') {
      return '<form class="plan-form capability-form">' +
        horizontalFormField({ name: 'name', label: '业务能力名称', value: nameVal, maxlength: 30, placeholder: '请输入业务能力名称' }) +
        '</form>';
    }
    if (mode === 'add-child') {
      return '<form class="plan-form capability-form">' +
        capabilityParentPlateField(options.parentName || '') +
        horizontalFormField({ name: 'name', label: '业务能力名称', value: '', maxlength: 30, placeholder: '请输入业务能力名称' }) +
        '</form>';
    }
    if (mode === 'add-plate') {
      return '<form class="plan-form capability-form">' +
        horizontalFormField({ name: 'name', label: '业务板块', value: '', maxlength: 30, placeholder: '请输入业务板块' }) +
        capabilityPositionMultiSelectField('制度、流程') +
        capabilityEnabledSwitchField(false) +
        '</form>';
    }
    if (mode === 'edit-child') {
      return '<form class="plan-form capability-form">' +
        horizontalFormField({ name: 'name', label: '业务名称', value: nameVal, maxlength: 20, placeholder: '请输入业务名称' }) +
        '</form>';
    }
    return '<form class="plan-form capability-form">' +
      horizontalFormField({ name: 'name', label: '业务名称', value: nameVal, maxlength: 20, placeholder: '请输入业务名称' }) +
      '</form>';
  }

  var FLOW_FILE_TIP = '1. 仅支持上传一个流程正文文件（pdf类型），大小不超过200MB。2. 文件名称需与流程名称保持一致，如：XXX流程名称流程名称（本项内容由系统自动校验，如不一致，无法上传）。3. 若上传文件带有签章，请上传PDF格式的带有签章的正式文件。文件大小不超过200MB，格式为PDF文件。';
  var FLOW_ATTACH_TIP = '1. 支持上传一个流程附件（如流程图等），大小不超过200MB。2. 文件名称需与流程名称保持一致，如：XXX流程名称流程附件（本项内容由系统自动校验，如不一致，无法上传）。3. 支持上传多个流程附件，格式为压缩包或单个文件（doc、docx、pdf、xls、xlsx等格式均可），文件大小不超过200MB。';

  function maintainUploadBlockHtml(label, tip, required) {
    var req = required === true ? '<span class="req">*</span>' : '';
    return '<div class="maintain-upload-block"><div class="plan-form-item align-top"><label class="plan-form-label">' + req + label + '</label><div class="plan-form-control">' +
      '<div class="maintain-upload-row"><button type="button" class="btn btn-primary maintain-upload-btn" data-action="upload">' + ICON_EXCEL + '<span>选择文件</span></button></div>' +
      (tip ? '<p class="maintain-upload-tip">' + tip + '</p>' : '') +
      '</div></div></div>';
  }

  function flowMaintainField(opts) {
    opts = Object.assign({}, opts);
    if (opts.type === 'picker' || opts.pickerKind) opts.suffixIcon = true;
    return horizontalFormField(opts);
  }

  function ruleMaintainField(opts) {
    opts = Object.assign({}, opts);
    if (opts.type === 'picker' || opts.pickerKind) opts.suffixIcon = true;
    return horizontalFormField(opts);
  }

  function ruleParentInstitutionField(value, otherChecked) {
    var val = institutionalListValue(value) || '';
    var other = !!otherChecked || val === '其它';
    return '<div class="plan-form-item"><label class="plan-form-label"><span class="req">*</span>隶属制度</label><div class="plan-form-control">' +
      '<div class="rule-parent-inst-row">' +
      pickerFieldControl({ name: 'parentRule', pickerKind: 'institution', value: other ? '' : val, placeholder: other ? '请输入' : '请选择', suffixIcon: true }) +
      '<label class="notice-checkbox rule-parent-other-check"><input type="checkbox" data-field="parentRuleOther" value="是"' + (other ? ' checked' : '') + '><span>其它</span></label>' +
      '</div></div></div>';
  }

  function ruleOtherItemModalHtml(prefill) {
    prefill = prefill || {};
    return '<form class="plan-form rule-other-form">' +
      horizontalFormField({ name: 'bizRuleName', label: '其他细则来源信息', type: 'select', optionKey: 'ruleOtherSourceInfo', value: prefill.bizRuleName || '存在' }) +
      horizontalFormField({ name: 'name', label: '通知文件名称', value: defaultInstitutionName(prefill.name), maxlength: 50, placeholder: '请输入细则名称', allowClear: true }) +
      horizontalFormField({ name: 'docNo', label: '通知文件号', value: defaultInstitutionDocNo(prefill.docNo), maxlength: 30, placeholder: '请输入细则文号', allowClear: true }) +
      horizontalFormField({ name: 'bizResource', label: '业务能力类别', type: 'tree-select', treeSelectKind: 'biz-resource', value: prefill.bizResource || '', placeholder: '' }) +
      horizontalFormField({ name: 'bizPlate', label: '业务板块', type: 'readonly', derivedFrom: 'bizResource', value: prefill.bizPlate || '', placeholder: '请选择' }) +
      horizontalFormField({ name: 'category', label: '制度分类', type: 'select', optionKey: 'ruleCategoryPick', value: prefill.category || '' }) +
      '</form>';
  }

  function setModalFieldValue(container, field, value) {
    if (!container) return;
    var el = container.querySelector('[data-field="' + field + '"]');
    if (!el) return;
    el.value = value || '';
    el.classList.toggle('has-value', !!value);
    if (el.tagName === 'SELECT') refreshCustomSelectUI(el);
  }

  function syncRuleOtherToMainForm(parentModal, vals) {
    var form = parentModal?.querySelector('.maintain-form-rule');
    if (!form || !vals) return;
    setMaintainFormFieldValue(form, 'name', vals.name);
    setMaintainFormFieldValue(form, 'docNo', vals.docNo);
    setMaintainFormFieldValue(form, 'bizPlate', vals.bizPlate);
    setMaintainFormFieldValue(form, 'category', vals.category);
    var pickerInput = form.querySelector('[data-field="parentRule"]');
    if (pickerInput) {
      var display = formatRuleOtherParentDisplay(vals);
      pickerInput.value = display;
      pickerInput.classList.toggle('has-value', !!display);
    }
  }

  function validateRuleOtherItem(vals) {
    if (!vals.bizRuleName) { toast('请选择其他细则来源信息'); return false; }
    if (!vals.name || vals.name === INST_NAME_BRACKETS) { toast('请填写通知文件名称'); return false; }
    if (!vals.docNo || vals.docNo === INST_DOCNO_BRACKETS) { toast('请填写通知文件号'); return false; }
    if (!vals.bizResource || /^请选择/.test(vals.bizResource)) { toast('请选择业务能力类别'); return false; }
    if (!vals.bizPlate) { toast('请选择业务能力类别'); return false; }
    if (!vals.category || vals.category === '请选择') { toast('请选择制度分类'); return false; }
    return true;
  }

  function openRuleOtherItemModal(parentModal, prefill) {
    if (!parentModal) return;
    openSubModal(
      '其它隶属制度',
      ruleOtherItemModalHtml(prefill),
      '<button type="button" class="btn btn-primary app-modal-ok">确 定</button>',
      function () {
        var sub = document.getElementById('appModalSub');
        var vals = getModalValues(sub);
        if (!validateRuleOtherItem(vals)) return false;
        parentModal._ruleOtherData = vals;
        syncRuleOtherToMainForm(parentModal, vals);
        return true;
      },
      {
        size: 'rule-other',
        onDismiss: function () {
          var otherCheck = parentModal.querySelector('[data-field="parentRuleOther"]');
          if (!parentModal._ruleOtherData && otherCheck) {
            otherCheck.checked = false;
            var pickerInput = parentModal.querySelector('[data-field="parentRule"]');
            var pickerWrap = pickerInput?.closest('.picker-field');
            if (pickerInput) {
              pickerInput.disabled = false;
              pickerInput.value = '';
              pickerInput.classList.remove('has-value');
            }
            if (pickerWrap) pickerWrap.classList.remove('is-disabled');
          }
        },
        afterOpen: function (subModal) {
          bindModalFormControls(subModal);
          hydrateRuleOtherForm(subModal, prefill);
        },
      }
    );
  }

  function buildRulePrefill(cells, isNew) {
    cells = cells || [];
    var name = isNew ? '' : institutionalListValue(cells[0]);
    var docNo = isNew ? '' : institutionalListValue(cells[1]);
    var parentRuleRaw = institutionalListValue(cells[6]);
    var parentRule = resolveRuleParentRuleDisplay(parentRuleRaw);
    var instRow = findInstitutionPickerRow(parentRuleRaw) || findInstitutionPickerRow(parentRule);
    var category = institutionalListValue(cells[4]) || (instRow ? inferRuleCategoryFromInstRow(instRow) : (isNew ? '' : ''));
    var bizPlate = instRow ? inferRuleBizPlateFromInstRow(instRow) : (isNew ? '' : '');
    return {
      oldName: name,
      oldDocNo: docNo,
      name: name,
      docNo: docNo,
      parentRule: parentRule,
      flow: institutionalListValue(cells[7]),
      bizPlate: bizPlate,
      category: category,
      dept: institutionalListValue(cells[3]),
      publishTime: institutionalListValue(cells[9]),
      publicType: institutionalListValue(cells[8]) || (isNew ? '公开' : ''),
      parentOther: parentRuleRaw === '其它',
    };
  }

  function ruleFormGridFields(prefill, opts) {
    opts = opts || {};
    prefill = prefill || {};
    var fields = '';
    if (opts.revise) {
      fields += ruleMaintainField({ name: 'oldName', label: '修订细则名称', type: 'textarea-readonly', value: prefill.oldName, span: 2 });
      fields += ruleMaintainField({ name: 'name', label: '细则名称', value: INST_NAME_BRACKETS, maxlength: 50, span: 2, placeholder: '请输入细则名称' });
      fields += ruleMaintainField({ name: 'oldDocNo', label: '修订前细则文号', type: 'textarea-readonly', value: prefill.oldDocNo, span: 2 });
      fields += ruleMaintainField({ name: 'docNo', label: '细则文号', value: INST_DOCNO_BRACKETS, maxlength: 30, placeholder: '请输入细则文号' });
    } else {
      fields += ruleMaintainField({ name: 'name', label: '细则名称', value: defaultInstitutionName(prefill.name), maxlength: 50, span: 2, placeholder: '请输入细则名称' });
      fields += ruleMaintainField({ name: 'docNo', label: '细则文号', value: defaultInstitutionDocNo(prefill.docNo), maxlength: 30, placeholder: '请输入细则文号' });
    }
    fields += ruleParentInstitutionField(prefill.parentRule, prefill.parentOther);
    fields += ruleMaintainField({ name: 'flow', label: '业务流程', type: 'picker', pickerKind: 'flow', value: prefill.flow, placeholder: '请选择', required: false });
    fields += ruleMaintainField({ name: 'bizPlate', label: '业务板块', type: 'readonly', value: prefill.bizPlate, placeholder: '请选择' });
    fields += ruleMaintainField({ name: 'category', label: '制度分类', type: 'readonly', value: prefill.category, placeholder: '请选择' });
    fields += ruleMaintainField({ name: 'dept', label: '归口部门', type: 'picker', pickerKind: 'org-tree', value: prefill.dept, placeholder: '请选择' });
    fields += ruleMaintainField({ name: 'publishTime', label: '发布时间', type: 'date', value: prefill.publishTime, placeholder: '请选择日期', required: false });
    fields += ruleMaintainField({ name: 'publicType', label: '公开类型', type: 'select', optionKey: 'institutionalPublic', value: prefill.publicType });
    return fields;
  }

  function ruleMaintainFormHtml(cells, isNew, options) {
    options = options || {};
    var prefill = buildRulePrefill(cells, isNew);
    var reviseCls = options.revise ? ' maintain-form-revise' : '';
    return '<div class="maintain-modal maintain-modal-rule">' +
      '<form class="plan-form maintain-form maintain-form-grid maintain-form-rule' + reviseCls + '">' +
      ruleFormGridFields(prefill, { revise: !!options.revise }) +
      '</form></div>';
  }

  function bindRuleMaintainForm(modal) {
    var form = modal?.querySelector('.maintain-form-rule');
    if (!form) return;
    var otherCheck = form.querySelector('[data-field="parentRuleOther"]');
    var pickerInput = form.querySelector('[data-field="parentRule"]');
    var pickerWrap = pickerInput?.closest('.picker-field');
    function syncOther() {
      var on = !!otherCheck?.checked;
      if (pickerInput) {
        pickerInput.disabled = on;
        if (on) {
          if (modal._ruleOtherData) {
            var display = formatRuleOtherParentDisplay(modal._ruleOtherData);
            pickerInput.value = display;
            pickerInput.classList.toggle('has-value', !!display);
          } else {
            pickerInput.value = '';
            pickerInput.classList.remove('has-value');
          }
        }
      }
      if (pickerWrap) pickerWrap.classList.toggle('is-disabled', on);
    }
    function openOtherEditor() {
      openRuleOtherItemModal(modal, Object.assign({}, modal._ruleOtherData || {}));
    }
    if (otherCheck) {
      otherCheck.addEventListener('change', function () {
        if (otherCheck.checked) {
          openOtherEditor();
        } else {
          modal._ruleOtherData = null;
          if (pickerInput) {
            pickerInput.value = '';
            pickerInput.classList.remove('has-value');
          }
        }
        syncOther();
      });
      syncOther();
      if (otherCheck.checked && modal._ruleOtherData) {
        syncRuleOtherToMainForm(modal, modal._ruleOtherData);
      }
    }
  }

  function validateRuleMaintain(vals, modal) {
    if (vals.parentRuleOther === '是') {
      if (!modal?._ruleOtherData) { toast('请填写其它隶属制度信息'); return false; }
      return validateRuleOtherItem(modal._ruleOtherData);
    }
    if (!vals.name || vals.name === INST_NAME_BRACKETS) { toast('请填写细则名称'); return false; }
    if (!vals.docNo || vals.docNo === INST_DOCNO_BRACKETS) { toast('请填写细则文号'); return false; }
    if (vals.parentRuleOther !== '是' && (!vals.parentRule || /^请选择|^选择/.test(vals.parentRule))) {
      toast('请选择隶属制度');
      return false;
    }
    if (!vals.bizPlate || vals.bizPlate === '请选择') { toast('请选择业务板块'); return false; }
    if (!vals.category || vals.category === '请选择') { toast('请选择制度分类'); return false; }
    if (!vals.dept || /^请选择|^选择/.test(vals.dept)) { toast('请选择归口部门'); return false; }
    if (!vals.publicType || vals.publicType === '请选择') { toast('请选择公开类型'); return false; }
    return true;
  }

  function flowMaintainFormHtml(cells, isNew) {
    cells = cells || [];
    var deptVal = plainCell(cells[4]) || '';
    var unitVal = plainCell(cells[3]) || '';
    if (deptVal) {
      unitVal = resolveChargeUnitFromDeptTitle(deptVal, unitVal || '公司机关');
    } else if (!unitVal) {
      unitVal = '公司机关';
    }
    return '<div class="maintain-modal maintain-modal-flow">' +
      '<form class="plan-form maintain-form maintain-form-grid">' +
      flowMaintainField({ name: 'name', label: '流程名称', value: plainCell(cells[0]) || '', maxlength: 50, placeholder: '请输入' }) +
      flowMaintainField({ name: 'bizPlate', label: '业务板块', type: 'select', optionKey: 'bizPlateValues', value: isNew ? '' : (plainCell(cells[1]) || '') }) +
      flowMaintainField({ name: 'nature', label: '流程性质', type: 'select', optionKey: 'flowNatureValues', value: isNew ? '' : (plainCell(cells[2]) || '') }) +
      flowMaintainField({ name: 'relatedPlan', label: '对应计划', type: 'picker', pickerKind: 'related-plan', placeholder: '请选择', required: false }) +
      flowMaintainField({ name: 'dept', label: '归口部门', type: 'picker', pickerKind: 'org-tree', value: deptVal, placeholder: '请选择', required: false }) +
      flowMaintainField({ name: 'unit', label: '归口单位', type: 'readonly', value: unitVal, required: false }) +
      '</form>' +
      maintainUploadBlockHtml('流程文件', FLOW_FILE_TIP, true) +
      maintainUploadBlockHtml('流程附件', FLOW_ATTACH_TIP, false) +
      '</div>';
  }

  function getMaintainModalMeta(page, cells) {
    var isNew = !cells || !cells.length || !plainCell(cells[0]);
    return {
      title: ({
        institutional: isNew ? '新增制度' : '详情',
        flow: '流程管理维护',
        greater: isNew ? '新增上位制度' : '修改上位制度',
        rule: isNew ? '新增细则' : '修改细则',
      })[page] || '详情',
      size: (page === 'institutional' || page === 'flow' || page === 'rule') ? 'maintain-wide' : (page === 'greater' ? 'medium' : 'maintain'),
    };
  }

  function flowAnalysisReviewModalHtml(el) {
    var tr = el.closest('tr');
    var cells = tr ? Array.from(tr.cells).map(function (c) { return plainCell(c.innerHTML); }) : [];
    var offset = tr?.querySelector('.col-check') ? 1 : 0;
    return '<form class="plan-form flow-review-form">' +
      horizontalFormField({ name: 'year', label: '年度', type: 'static', value: cells[offset + 1] || '2026', required: false }) +
      horizontalFormField({ name: 'reporter', label: '填报人', type: 'static', value: cells[offset + 2] || '', required: false }) +
      horizontalFormField({ name: 'unit', label: '填报单位', type: 'static', value: cells[offset + 3] || '', required: false }) +
      '<div class="plan-form-item align-top"><label class="plan-form-label"><span class="req">*</span>审查意见</label><div class="plan-form-control"><textarea class="form-input" rows="4" data-field="opinion" placeholder="请输入审查意见"></textarea></div></div>' +
      horizontalFormField({ name: 'result', label: '审查结果', type: 'select', optionKey: 'reviewResult' }) +
      '</form>';
  }

  function taskRejectModalHtml() {
    return '<form class="plan-form"><div class="plan-form-item align-top"><label class="plan-form-label"><span class="req">*</span>退回原因</label><div class="plan-form-control"><textarea class="form-input" rows="4" data-field="reason" placeholder="请输入退回原因"></textarea></div></div></form>';
  }

  function maintainFileSectionHtml(labels) {
    return '<div class="maintain-file-section">' + labels.map(function (label) {
      return '<div class="detail-file-row"><div class="detail-file-label">' + label + '</div>' +
        '<div class="upload-line"><button type="button" class="btn" data-action="upload">上传</button><span class="detail-file-empty">暂无文件</span></div></div>';
    }).join('') + '</div>';
  }

  function maintainModalHtml(page, cells, options) {
    cells = cells || [];
    options = options || {};
    if (page === 'institutional') {
      var isNew = !cells.length || !institutionalListValue(cells[0]);
      var prefill = buildInstitutionalPrefill(cells, options.sourceTr, {
        revise: !!options.revise,
        isNew: isNew,
      });
      if (options.revise) {
        return '<div class="maintain-modal maintain-modal-inst">' + institutionalReviseFormHtml(prefill) + '</div>';
      }
      return '<div class="maintain-modal maintain-modal-inst">' + institutionalMaintainFormHtml(prefill, { isNew: isNew }) + '</div>';
    }
    if (page === 'greater') {
      return '<div class="maintain-modal"><form class="plan-form maintain-form">' +
        horizontalFormField({ name: 'name', label: '制度名称', value: defaultInstitutionName(plainCell(cells[0])), maxlength: 50 }) +
        horizontalFormField({ name: 'docNo', label: '制度文号', value: defaultInstitutionDocNo(plainCell(cells[1])), maxlength: 30 }) +
        '</form>' +
        maintainUploadBlockHtml('制度文件', '上传文件是制度通知（doc、pdf类型）和制度正文（doc、pdf类型），文件名称中必须包含制度名称，如：《制度名称》，且文件名称包含的制度必须与制度名称一致，请上传大小不超过 500MB， 格式为 doc/docx/pdf的文件') +
        maintainUploadBlockHtml('制度附件', '1、只允许上传1个制度附件压缩文件，附件名称命名如：《制度名称》附件，且文件名称包含的制度名称必须与制度名称一致；<br>2、请上传大小不超过500MB，格式为zip的文件,目前仅支持doc、docx、pdf、zip、rar格式文件在线预览，其余格式请下载后阅读。') +
        '</div>';
    }
    if (page === 'rule') {
      var ruleIsNew = !cells.length || !institutionalListValue(cells[0]);
      return ruleMaintainFormHtml(cells, ruleIsNew, { revise: !!options.revise });
    }
    if (page === 'flow') {
      var flowIsNew = !cells.length || !plainCell(cells[0]);
      return flowMaintainFormHtml(cells, flowIsNew);
    }
    if (page === 'capability') {
      return capabilityModalHtml(cells, { mode: 'edit-child' });
    }
    if (page === 'deptMain') {
      return '<form class="plan-form">' +
        horizontalFormField({ name: 'name', label: '机构名称', value: plainCell(cells[0]).replace(/^\+ /, '') }) +
        horizontalFormField({ name: 'sort', label: '排序', value: plainCell(cells[1]) }) +
        horizontalFormField({ name: 'orgId', label: '组织机构ID', value: plainCell(cells[2]) }) +
        horizontalFormField({ name: 'parent', label: '父级机构', value: plainCell(cells[3]) }) +
        '</form>';
    }
    return formFields([{ name: 'name', label: '名称', value: plainCell(cells[0]) }]);
  }

  function openMaintainModal(page, cells, onSave, options) {
    options = options || {};
    var meta = getMaintainModalMeta(page, cells);
    var userAfterOpen = options.afterOpen;
    if (page === 'institutional') {
      var isNew = !cells || !cells.length || !institutionalListValue(cells[0]);
      var prefill = buildInstitutionalPrefill(cells, options.sourceTr, {
        revise: !!options.revise,
        isNew: isNew,
      });
      options.afterOpen = function (modal) {
        hydrateInstitutionalMaintainForm(modal, prefill);
        if (userAfterOpen) userAfterOpen(modal);
      };
    }
    if (page === 'flow') {
      options.afterOpen = function (modal) {
        hydrateFlowMaintainForm(modal);
        if (userAfterOpen) userAfterOpen(modal);
      };
    }
    openModal(options.title || meta.title, maintainModalHtml(page, cells, options), modalFooterCancelOk(), onSave, {
      size: options.size || meta.size,
      bindForm: true,
      afterOpen: options.afterOpen,
    });
  }

  function openDeclarationPlanModal(el, planType, title, prefilled, onOk) {
    openModal(title, declarationPlanModalHtml(planType, prefilled), modalFooterCancelOk(), onOk, {
      size: 'plan',
    });
  }

  function openUnitDeclarationPlanModal(el, planType, title, prefilled, onOk) {
    openModal(title, unitDeclarationPlanModalHtml(planType, prefilled), modalFooterCancelOk(), onOk, {
      size: 'plan',
    });
  }

  function appendDeclarationRow(table, vals, typeLabel) {
    var today = new Date().toISOString().slice(0, 10);
    var planType = vals.planType || typeLabel || '新建';
    var isAbolish = planType === '废止';
    appendTableRow(table, [
      planType,
      vals.oldName && vals.oldName !== '选择制度' ? vals.oldName : '-',
      '-', '-',
      isAbolish ? '-' : (vals.name || '-'),
      '公司机关',
      vals.dept && vals.dept !== '请选择' ? vals.dept : '办公室',
      vals.owner || '唐燕',
      today,
      vals.finishDate || '-',
      '待审核',
      '<a href="#" class="action-link" data-action="detail">详情</a> <a href="#" class="action-link" data-action="edit">修改</a> <a href="#" class="action-link" data-action="submit">提交</a>',
    ]);
  }

  function appendUnitDeclarationRow(table, vals) {
    var today = new Date().toISOString().slice(0, 10);
    var planType = vals.planType || '新建';
    appendTableRow(table, [
      planType,
      vals.oldName && vals.oldName !== '选择流程' ? vals.oldName : '-',
      vals.name || '-',
      '公司机关',
      vals.dept && vals.dept !== '请选择' ? vals.dept : '办公室',
      today,
      vals.finishDate || '-',
      '待审核',
      '<a href="#" class="action-link" data-action="detail">详情</a> <a href="#" class="action-link" data-action="edit">修改</a> <a href="#" class="action-link" data-action="submit">提交</a>',
    ]);
  }

  var pickerTargetField = '';

  function getTable(el) {
    return el?.closest('.pro_table, .content-view')?.querySelector('.data-table') || null;
  }

  function persistPageState() {
    var page = currentPage();
    if (!page) return;
    var tables = Array.from(document.querySelectorAll('.data-table'));
    if (!tables.length) return;
    var payload = {
      tables: tables.map(function (table) {
        var scope = table.closest('.pro_table, main');
        var footer = scope?.querySelector('.my-footer');
        return {
          tbodyHtml: table.querySelector('tbody')?.innerHTML || '',
          footer: footer ? {
            total: footer.getAttribute('data-total') || '',
            page: footer.getAttribute('data-page') || '1',
            pageSize: footer.getAttribute('data-page-size') || '30',
            totalText: footer.querySelector('.ant-pagination-total-text')?.textContent || footer.querySelector('.total')?.textContent || ''
          } : null
        };
      }),
      savedAt: Date.now()
    };
    try {
      localStorage.setItem(pageStateKey(), JSON.stringify(payload));
    } catch (_) {}
  }

  function clearPersistedPageState() {
    try {
      Object.keys(localStorage).forEach(function (key) {
        if (key.indexOf('regsys_state_v2_') === 0) localStorage.removeItem(key);
      });
    } catch (_) {}
  }

  function restorePageState() {
    if (currentPage() === 'deptMain') return;
    var raw = '';
    try {
      raw = localStorage.getItem(pageStateKey()) || '';
    } catch (_) {
      return;
    }
    if (!raw) return;
    var payload = null;
    try {
      payload = JSON.parse(raw);
    } catch (_) {
      return;
    }
    if (!payload || !Array.isArray(payload.tables)) return;

    var tables = Array.from(document.querySelectorAll('.data-table'));
    tables.forEach(function (table, idx) {
      var saved = payload.tables[idx];
      if (!saved) return;
      var tbody = table.querySelector('tbody');
      if (tbody && typeof saved.tbodyHtml === 'string' && saved.tbodyHtml) {
        tbody.innerHTML = saved.tbodyHtml;
      }
      var scope = table.closest('.pro_table, main');
      var footer = scope?.querySelector('.my-footer');
      if (footer && saved.footer) {
        if (saved.footer.total) footer.setAttribute('data-total', saved.footer.total);
        if (saved.footer.page) footer.setAttribute('data-page', saved.footer.page);
        if (saved.footer.pageSize) footer.setAttribute('data-page-size', saved.footer.pageSize);
        var totalEl = footer.querySelector('.ant-pagination-total-text') || footer.querySelector('.total');
        if (totalEl && saved.footer.totalText) totalEl.textContent = saved.footer.totalText;
      }
    });
  }

  function getBodyRows(table) {
    if (!table) return [];
    return Array.from(table.querySelectorAll('tbody tr')).filter(function (tr) {
      var td = tr.querySelector('td');
      return !(tr.children.length === 1 && td && td.hasAttribute('colspan'));
    });
  }

  function ensureNoDataRow(table) {
    if (!table) return;
    var tbody = table.querySelector('tbody');
    if (!tbody) return;
    var rows = getBodyRows(table);
    var empty = tbody.querySelector('tr.empty-row');
    if (!rows.length && !empty) {
      var cols = table.querySelectorAll('thead th').length || 1;
      var tr = document.createElement('tr');
      tr.className = 'empty-row';
      tr.innerHTML = '<td colspan="' + cols + '"><div class="empty-state">暂无数据</div></td>';
      tbody.appendChild(tr);
    }
    if (rows.length && empty) empty.remove();
  }

  function updateFooterTotal(scope, total) {
    var footer = scope?.querySelector('.my-footer');
    if (!footer) return;
    renderFooterTotalText(footer, total);
  }

  function ensurePageMeta(footer, table, listItems) {
    if (!footer) return;
    if (table) {
      if (!table.dataset.pageInited) {
        getBodyRows(table).forEach(function (tr, i) { tr.dataset.baseIndex = String(i); });
        table.dataset.pageInited = '1';
      }
      if (!footer.dataset.baseTotal) footer.dataset.baseTotal = String(getBodyRows(table).length);
    } else if (listItems && listItems.length) {
      listItems.forEach(function (item, i) { item.dataset.baseIndex = String(i); });
      if (!footer.dataset.baseTotal) footer.dataset.baseTotal = String(listItems.length);
    }
    if (!footer.dataset.filteredMode) footer.dataset.filteredMode = '0';
  }

  function getListCandidates(footer, table, listItems) {
    var filteredMode = footer.dataset.filteredMode === '1';
    if (table) {
      var rows = getBodyRows(table);
      return filteredMode ? rows.filter(function (tr) { return tr.dataset.filterMatch !== '0'; }) : rows;
    }
    return filteredMode
      ? listItems.filter(function (item) { return item.dataset.filterMatch !== '0'; })
      : listItems;
  }

  function renderFooterTotalText(footer, total) {
    footer.setAttribute('data-total', String(total));
    var totalEl = footer.querySelector('.ant-pagination-total-text') || footer.querySelector('.total');
    if (!totalEl) return;
    totalEl.textContent = '共 ' + total + ' 条';
  }

  function renderPagePaginationBar(footer, total, page, pageSize) {
    var html = buildAntPaginationHtml(total, page, pageSize, 'page-');
    var existing = footer.querySelector('.lookup-pagination');
    if (existing) existing.outerHTML = html;
    else footer.innerHTML = html;
  }

  function getFooterPaginationTotal(footer, candidateCount) {
    var displayTotal = parseInt(footer.getAttribute('data-display-total') || '0', 10);
    if (footer.dataset.filteredMode === '1') return candidateCount;
    return displayTotal > 0 ? displayTotal : candidateCount;
  }

  function applyPaginationState(footer) {
    var scope = footer.closest('.pro_table, .content-view, main');
    var table = scope?.querySelector('.data-table');
    var listItems = table ? [] : getRegRows(scope || footer.closest('main'));
    if (!table && !listItems.length) return;

    ensurePageMeta(footer, table, listItems);

    var page = parseInt(footer.getAttribute('data-page') || '1', 10);
    var pageSize = parseInt(footer.getAttribute('data-page-size') || '30', 10);
    var allItems = table ? getBodyRows(table) : listItems;
    var candidateItems = getListCandidates(footer, table, listItems);
    var paginationTotal = getFooterPaginationTotal(footer, candidateItems.length);
    var totalPages = Math.max(1, Math.ceil(paginationTotal / pageSize));
    page = Math.min(Math.max(page, 1), totalPages);

    allItems.forEach(function (item) { item.style.display = 'none'; });
    var start = (page - 1) * pageSize;
    var end = start + pageSize;
    candidateItems.slice(start, end).forEach(function (item) { item.style.display = ''; });

    footer.setAttribute('data-page', String(page));
    renderPagePaginationBar(footer, paginationTotal, page, pageSize);
  }

  function tableHasRowCheck(table) {
    return !!(table && table.querySelector('thead .col-check'));
  }

  function normalizeRowCellsForTable(table, cellsHtml) {
    var cells = (cellsHtml || []).slice();
    if (!tableHasRowCheck(table)) return cells;
    if (cells.length && String(cells[0]).indexOf('type="checkbox"') >= 0) return cells;
    return ['<input type="checkbox">'].concat(cells);
  }

  function appendTableRow(table, cellsHtml) {
    var tbody = table?.querySelector('tbody');
    if (!tbody) return;
    var cells = normalizeRowCellsForTable(table, cellsHtml);
    var tr = document.createElement('tr');
    tr.innerHTML = cells.map(function (c, i) {
      var isCheck = tableHasRowCheck(table) && i === 0 && String(c).indexOf('type="checkbox"') >= 0;
      return '<td' + (isCheck ? ' class="col-check"' : '') + '>' + c + '</td>';
    }).join('');
    tbody.appendChild(tr);
    ensureNoDataRow(table);
    var scope = table.closest('.pro_table, main');
    updateFooterTotal(scope, getBodyRows(table).length);
    persistPageState();
  }

  function removeTableRow(el) {
    var tr = el.closest('tr');
    if (!tr) return;
    var table = tr.closest('.data-table');
    tr.remove();
    ensureNoDataRow(table);
    var scope = table.closest('.pro_table, main');
    updateFooterTotal(scope, getBodyRows(table).length);
    persistPageState();
  }

  function handleAction(action, el) {
    var text = (el.textContent || '').trim();
    var info = rowText(el);
    var page = currentPage();

    switch (action) {
      case 'search':
        if (applyTableSearch(el.closest('.pro_table, main')) || applyRegListSearch(el.closest('main'))) {
          toast('查询完成');
        } else {
          toast('暂无可查询数据');
        }
        return;
      case 'reset':
        var resetScope = el.closest('.pro_table, .header-view, .content-view, main');
        resetForm(resetScope);
        resetSearchResults(el.closest('main'));
        toast('已重置');
        return;
      case 'expand': {
        var expandRoot = el.closest('.pro_table, .header-view, .content-view');
        var advanced = expandRoot && expandRoot.querySelector('.tool-advanced');
        if (advanced) {
          advanced.classList.toggle('is-open');
          el.textContent = advanced.classList.contains('is-open') ? '收起' : '展开';
          return;
        }
        toast('已展开高级筛选');
        return;
      }
      case 'export':
        toast(text + '：已开始处理（演示）');
        return;
      case 'import-template':
        if (el.closest('[data-flow-submission-form]')) {
          simulateFileDownload(
            '公司业务流程适用情况表模版.xlsx',
            '公司业务流程适用情况表模版（演示）',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          );
          toast('下载模版：已开始处理（演示）');
          return;
        }
        if (['institutional', 'greater', 'flow', 'rule'].indexOf(page) >= 0) {
          openImportModal(MAINTAIN_IMPORT_TEMPLATE_TITLES[page] || '导入模板', maintainImportTemplateModalHtml());
          return;
        }
        toast(text + '：已开始处理（演示）');
        return;
      case 'import-file':
        if (page === 'declaration') {
          openImportModal('制度计划导入', importPlanModalHtml('declaration'));
          return;
        }
        if (page === 'unitDeclaration') {
          openImportModal('流程计划导入', importPlanModalHtml('unitDeclaration'));
          return;
        }
        if (['institutional', 'greater', 'flow', 'rule'].indexOf(page) >= 0) {
          openImportModal(
            MAINTAIN_IMPORT_FILE_TITLES[page] || '导入文件',
            maintainImportFileModalHtml(page),
            page === 'flow' ? 'import-flow' : 'import'
          );
          return;
        }
        toast(text + '：已开始处理（演示）');
        return;
      case 'import-template-download':
        toast('模板下载：已开始处理（演示）');
        return;
      case 'import-pick-file': {
        var importModal = document.getElementById('appModal');
        var fileInput = importModal?.querySelector('.import-file-input');
        if (!fileInput) {
          toast('请选择文件（演示）');
          return;
        }
        fileInput.onchange = function () {
          if (fileInput.files && fileInput.files[0]) {
            toast('已选择文件：' + fileInput.files[0].name + '（演示）');
            fileInput.value = '';
          }
        };
        fileInput.click();
        return;
      }
      case 'upload':
        if (el.closest('[data-flow-submission-form]') && el.getAttribute('data-upload-field')) {
          handleFlowPublishUpload(el.getAttribute('data-upload-field'));
          return;
        }
        if (currentPage() === 'flowAnalysisPublish' && el.getAttribute('data-upload-field')) {
          handleFlowPublishUpload(el.getAttribute('data-upload-field'));
          return;
        }
        if (['institutional', 'greater'].indexOf(currentPage()) >= 0) {
          var uploadModal = el.closest('#appModal');
          if (uploadModal) {
            var uploadName = uploadModal.querySelector('[data-field="name"]')?.value || '';
            var uploadDocNo = uploadModal.querySelector('[data-field="docNo"]')?.value || '';
            if (currentPage() === 'institutional') {
              invalidateComparisonAnalysisByInstitution(uploadName, uploadDocNo);
            } else {
              invalidateComparisonAnalysisByUpperTitle(uploadName);
            }
          }
        }
        toast(text + '：已开始处理（演示）');
        return;
      case 'review-detail':
        openModal('详情', flowSubmissionReviewDetailHtml(el), '', null, flowReviewDetailModalOptions());
        return;
      case 'download':
        if (el.closest('.feedback-detail-modal')) {
          toast('下载文件：已开始处理（演示）');
          return;
        }
        if (page === 'opinions' && el.closest('tr')) {
          openModal('详情', opinionFullDetailHtml(el), '', null, { hideFooter: true, size: 'opinion-fill', silentOk: true });
          return;
        }
        if (page === 'flowAnalysisSubmission' && el.closest('tr')) {
          openModal('详情', flowSubmissionReviewDetailHtml(el), '', null, flowReviewDetailModalOptions());
          return;
        }
        toast(text + '：已开始处理（演示）');
        return;
      case 'download-inner':
        toast('下载意见汇总表：已开始处理（演示）');
        return;
      case 'batch-download':
        var batchModal = el.closest('.feedback-detail-modal');
        if (batchModal) {
          var modalSelected = getSelectedTableRows(batchModal);
          if (!modalSelected.length) {
            toast('请至少选中一个');
            return;
          }
          toast((text || '批量下载') + '：已开始处理（已选 ' + modalSelected.length + ' 条）');
          return;
        }
        if (isRegDataListMode()) {
          if (regDataStore.selected.size === 0) {
            toast('请至少选中一个');
            return;
          }
          simulateFileDownload('制度批量下载_' + formatDownloadStamp() + '.zip', '制度批量下载（演示）', 'application/zip');
          toast('批量下载：已开始处理（已选 ' + regDataStore.selected.size + ' 条）');
          return;
        }
        var batchMain = el.closest('main') || document.querySelector('main');
        var selectedReg = getSelectedRegRows(batchMain);
        var selectedTable = getSelectedTableRows(batchMain);
        var batchSelected = selectedReg.length ? selectedReg : selectedTable;
        if (!batchSelected.length) {
          toast('请至少选中一个');
          return;
        }
        toast((text || '批量下载') + '：已开始处理（已选 ' + batchSelected.length + ' 条）');
        return;
      case 'compile':
        if (isRegDataListMode()) {
          if (regDataStore.selected.size === 0) {
            toast('请至少选中一个');
            return;
          }
          simulateFileDownload('制度汇编_' + formatDownloadStamp() + '.docx', '制度汇编（演示文档）', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
          toast('汇编成功');
          return;
        }
        var selectedCompile = getSelectedRegRows(document.querySelector('main'));
        if (!selectedCompile.length) {
          toast('请至少选中一个');
          return;
        }
        toast('制度汇编：已开始处理（已选 ' + selectedCompile.length + ' 条）');
        return;
      case 'read-all':
        var tableRead = getTable(el);
        if (tableRead) {
          var headers = Array.from(tableRead.querySelectorAll('thead th')).map(function (th) { return th.textContent.trim(); });
          var statusIdx = headers.indexOf('阅读状态');
          getBodyRows(tableRead).forEach(function (tr) {
            if (statusIdx >= 0 && tr.children[statusIdx]) {
              tr.children[statusIdx].textContent = '已读';
            }
          });
          persistPageState();
          syncMyNoticeReadAllButton(tableRead.closest('.pro_table') || document);
        }
        toast('全部通知已标记为已读');
        return;
      case 'submit':
        if (currentPage() === 'flowAnalysisPublish') {
          return submitFlowAnalysisPublish();
        }
        if (page === 'declaration' || page === 'unitDeclaration') {
          openModal('确认提交', '<p>确定提交该计划申报吗？</p>', modalFooterCancelOk('确定'), function () {
            var tr = el.closest('tr');
            if (tr) {
              Array.from(tr.cells).forEach(function (td) {
                if (/待审核|已驳回|草稿/.test(td.textContent)) td.textContent = '待审核';
              });
              persistPageState();
            }
            return true;
          });
          return;
        }
        (function () {
          var tr = el.closest('tr');
          if (tr) {
            Array.from(tr.cells).forEach(function (td) {
              if (/待审核|已驳回|草稿/.test(td.textContent)) td.textContent = '待审核';
            });
            persistPageState();
          }
        })();
        toast('提交成功');
        return;
      case 'approve':
        openModal('审批通过', '<div class="plan-confirm-text"><p>确认通过该条待办吗？</p><p class="text-muted">通过后将进入正式维护环节。</p></div>',
          modalFooterCancelOk('确认通过'), function () {
          removeTableRow(el);
          return true;
        }, { size: 'plan' });
        return;
      case 'reject':
        openModal('退回', taskRejectModalHtml(), modalFooterCancelOk('确认退回'), function () {
          var vals = getModalValues();
          if (!vals.reason) { toast('请填写退回原因'); return false; }
          removeTableRow(el);
          return true;
        }, { size: 'plan' });
        return;
      case 'publish':
        openModal('发布通知', noticePublishModalHtml(),
          modalFooterCancelOk('发布'),
          function () {
            var vals = getModalValues();
            if (!vals.type || vals.type === '请选择') { toast('请选择类型'); return false; }
            if (!vals.title) { toast('请填写通知标题'); return false; }
            if (!vals.content) { toast('请填写通知内容'); return false; }
            var scope = vals.recipientScope || '所有人';
            if (scope === '按部门' && (!vals.dept || /^请选择/.test(vals.dept))) { toast('请选择部门'); return false; }
            if (scope === '指定用户' && (!vals.users || /^请选择/.test(vals.users))) { toast('请选择用户'); return false; }
            var recipients = scope === '所有人' ? 'system、唐燕' : (scope === '按部门' ? vals.dept : vals.users);
            var table = getTable(el);
            if (!table) return true;
            var now = new Date();
            var ts = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0')
              + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
            appendTableRow(table, formatNoticeTableCells(
              getBodyRows(table).length + 1,
              vals.type,
              '唐燕',
              vals.title,
              vals.content,
              ts,
              vals.deadline || '-'
            ));
            var rows = getBodyRows(table);
            var newTr = rows[rows.length - 1];
            if (newTr) {
              newTr.setAttribute('data-recipients', recipients);
              newTr.setAttribute('data-status', '有效');
              newTr.setAttribute('data-read-count', '0');
              newTr.setAttribute('data-notice-level', vals.noticeLevel || '分公司');
            }
            return true;
          },
          { size: 'notice', afterOpen: bindNoticePublishForm });
        return;
      case 'pick-org': {
        pickerTargetField = el.getAttribute('data-target-field') || el.getAttribute('data-picker-field') || '';
        var pickInput = resolvePickerInputFromTrigger(el);
        if (pickInput && openPickerByKind(pickInput)) return;
        openModal('请选择',
          buildOrgPickerTreeHtml(),
          '<button type="button" class="btn">取消</button><button type="button" class="btn btn-primary app-modal-ok">确定</button>',
          function () {
            var modal = document.getElementById('appModal');
            if (!modal) return true;
            var checked = Array.from(modal.querySelectorAll('.org-node input:checked')).map(function (i) { return i.value; });
            var text = checked.join('、');
            if (!text) { toast('请至少选择一个部门/单位'); return false; }
            if (pickerTargetField) {
              var input = document.querySelector('.picker-input[data-picker-field="' + pickerTargetField + '"]');
              if (input) input.value = text;
            }
            return true;
          },
          null,
          { silentOk: true, bindForm: false, size: 'org-picker' }
        );
        var fieldInput = pickerTargetField
          ? document.querySelector('.picker-input[data-picker-field="' + pickerTargetField + '"]')
          : null;
        var currentVals = (fieldInput?.value || '')
          .split('、')
          .map(function (v) { return v.trim(); })
          .filter(Boolean);
        if (currentVals.length) {
          var modalNow = document.getElementById('appModal');
          modalNow?.querySelectorAll('.org-node input[type="checkbox"]').forEach(function (chk) {
            chk.checked = currentVals.indexOf(chk.value) >= 0;
          });
        }
        setTimeout(function () {
          var modalNow = document.getElementById('appModal');
          var bd = modalNow?.querySelector('.app-modal-bd') || modalNow;
          bindOrgPickerModal(bd, { single: false });
        }, 0);
        return;
      }
      case 'preview': {
        if (el.closest('[data-reg-list]')) {
          openRegDocumentPreview(el.closest('.reg-row')?.querySelector('.table-item-title') || el, 'reg');
          return;
        }
        var previewPage = currentPage();
        var fileLabels = previewPage === 'flowSearch'
          ? ['流程文件', '流程附件']
          : ['制度文件', '制度附件', '废止文件'];
        openModal('详情', detailFilesHtml(fileLabels), '', null, fileDetailModalOptions());
        return;
      }
      case 'relation':
        openModal('详情', relationGraphHtml(), '', null, {
          hideFooter: true,
          size: 'fullscreen',
          silentOk: true,
          afterOpen: bindRelationModal,
        });
        return;
      case 'comparison':
        navigateToComparisonFromRegRow(el.closest('.reg-row'));
        return;
      case 'comparison-analyze':
      case 'comparison-reset':
      case 'comparison-back':
      case 'comparison-download-file':
      case 'comparison-export':
      case 'comparison-locate-article':
      case 'comparison-ux-scheme':
      case 'comparison-diff-prev':
      case 'comparison-diff-next':
      case 'comparison-review-exit':
      case 'comparison-sidebar-toggle':
      case 'comparison-report-tab':
        return;
      case 'feedback':
        openModal(
          '详情',
          '<div class="feedback-modal-body"><div class="feedback-textarea-wrap"><textarea class="feedback-textarea" maxlength="1000" placeholder="请输入您的意见/建议"></textarea><span class="feedback-char-count">0 / 1000</span></div></div>',
          modalFooterCancelOk(),
          function () {
            var modal = document.getElementById('appModal');
            var content = modal?.querySelector('.feedback-textarea')?.value?.trim();
            if (!content) { toast('请填写评价内容'); return false; }
            return true;
          },
          { size: 'feedback', afterOpen: bindFeedbackModal }
        );
        return;
      case 'detail':
        if (page === 'rule' && el?.classList?.contains('table-record-link')) {
          // 细则维护按参考图：点击名称区域不弹详情，仅操作列“详情”可打开
          return;
        }
        openRecordDetail(el);
        return;
      case 'view-feedback': {
        var feedbackItem = getCockpitFeedbackItem(el);
        var fromPanel = !!el.closest('.feedback-card[data-feedback-id]');
        var regName = feedbackItem?.name || info.split(' | ')[4] || getFeedbackName(el) || '';
        if (fromPanel && feedbackItem) {
          openModal('评价详情', cockpitFeedbackDetailHtml(feedbackItem), '', null, {
            hideFooter: true,
            size: 'cockpit-feedback',
            silentOk: true,
          });
        } else if (el.closest('.feedback-card')) {
          openModal('评价详情', cockpitFeedbackDetailHtml({ name: regName, details: [] }), '', null, {
            hideFooter: true,
            size: 'cockpit-feedback',
            silentOk: true,
          });
        } else {
          openModal('评价详情', feedbackPageDetailHtml(regName), '', null, {
            hideFooter: true,
            size: 'xlarge',
            silentOk: true,
            afterOpen: function (modal) {
              bindFeedbackPageDetailModal(modal);
              modal.querySelector('.feedback-detail-modal')?.classList.add('is-feedback-view-dialog');
            },
          });
        }
        return;
      }
      case 'score-feedback': {
        var scoreRegName = info.split(' | ')[4] || getFeedbackName(el) || '';
        openFeedbackInlineScorePage(scoreRegName);
        return;
      }
      case 'feedback-back-page':
        closeFeedbackInlineDetailPage();
        return;
      case 'toggle-feedback-text': {
        var wrap = el.closest('.feedback-content-wrap');
        if (!wrap) return;
        var text = wrap.querySelector('.feedback-text');
        var expanded = wrap.getAttribute('data-expanded') === '1';
        if (expanded) {
          text.classList.add('clamped');
          wrap.setAttribute('data-expanded', '0');
          el.textContent = '展开';
        } else {
          text.classList.remove('clamped');
          wrap.setAttribute('data-expanded', '1');
          el.textContent = '收起';
        }
        return;
      }
      case 'cockpit-search': {
        var kw = document.getElementById('cockpitSearchInput')?.value?.trim() || '';
        var url = 'zdSearch.html';
        if (kw) url += '?keyword=' + encodeURIComponent(kw);
        window.location.href = url;
        return;
      }
      case 'fill-opinion':
        openModal(
          '填写意见',
          opinionFillModalHtml(el),
          '<button type="button" class="btn app-modal-cancel">取 消</button><button type="button" class="btn btn-primary app-modal-ok">提 交</button>',
          function () {
            var modal = document.getElementById('appModal');
            if (!validateOpinionFillModal(modal)) return false;
            incrementOpinionCount(el);
            return true;
          },
          { size: 'opinion-fill', afterOpen: bindOpinionFillModal }
        );
        return;
      case 'fill':
        if (page === 'flowAnalysisSubmission') {
          openFlowSubmissionFillModal(el, false);
          return;
        }
        toast(text + '（演示）');
        return;
      case 'fill-form':
        if (page === 'flowAnalysisSubmission') {
          openFlowSubmissionFillModal(el, false);
          return;
        }
        openModal('填报', formFields([
          { label: '年度', value: info.split(' | ')[1] || '2026' },
          { label: '填报说明', type: 'textarea', placeholder: '请填写流程适用性分析说明' },
        ]), '<button type="button" class="btn">取消</button><button type="button" class="btn btn-primary app-modal-ok">提交填报</button>', function () {
          var modal = document.getElementById('appModal');
          var content = modal?.querySelector('textarea')?.value?.trim();
          if (!content) { toast('请填写填报说明'); return false; }
          var tr = el.closest('tr');
          if (tr) {
            Array.from(tr.cells).forEach(function (td) {
              if (/待填报|退回/.test(td.textContent)) td.textContent = '已完成';
            });
            persistPageState();
          }
          return true;
        });
        return;
      case 'review':
        if (page === 'flowAnalysisSubmission') {
          openModal('详情', flowSubmissionReviewDetailHtml(el), '', null, flowReviewDetailModalOptions());
          return;
        }
        if (page === 'flowAnalysisSubmissionReview') {
          openModal('审查', flowAnalysisReviewModalHtml(el), modalFooterCancelOk('提交审查'), function () {
            var vals = getModalValues();
            if (!vals.opinion) { toast('请填写审查意见'); return false; }
            var tr = el.closest('tr');
            if (tr) {
              Array.from(tr.cells).forEach(function (td) {
                if (/待审查|待填报|退回/.test(td.textContent)) td.textContent = '已完成';
              });
              persistPageState();
            }
            return true;
          }, { size: 'plan' });
          return;
        }
        openModal('审查', tableDetailHtml([
          ['记录信息', info || '-'],
        ]) + formFields([
          { name: 'opinion', label: '审查意见', type: 'textarea', placeholder: '请输入审查意见' },
          { name: 'result', label: '审查结果', type: 'select', optionKey: 'reviewResult' },
        ]), modalFooterCancelOk('提交审查'), function () {
          var vals = getModalValues();
          if (!vals.opinion) { toast('请填写审查意见'); return false; }
          var tr = el.closest('tr');
          if (tr) {
            Array.from(tr.cells).forEach(function (td) {
              if (/待审查|待填报|退回/.test(td.textContent)) td.textContent = '已完成';
            });
            persistPageState();
          }
          return true;
        }, { size: 'plan' });
        return;
      case 'add':
      case 'add-child':
        if (page === 'declaration' && action === 'add') {
          openDeclarationPlanModal(el, '新建', '新建制度计划', null, function () {
            var vals = getModalValues();
            if (!validateDeclarationPlan(vals, '新建')) return false;
            appendDeclarationRow(getTable(el), vals);
            return true;
          });
          return;
        }
        if (page === 'unitDeclaration' && action === 'add') {
          openUnitDeclarationPlanModal(el, '新建', '新增流程计划', null, function () {
            var vals = getModalValues();
            if (!validateUnitDeclarationPlan(vals, '新建')) return false;
            appendUnitDeclarationRow(getTable(el), vals);
            return true;
          });
          return;
        }
        if (['institutional', 'greater', 'rule', 'flow'].indexOf(page) >= 0 && action === 'add') {
          openMaintainModal(page, [], function () {
            var vals = getModalValues();
            if (page === 'institutional' && !validateInstitutionalMaintain(vals)) return false;
            if (page === 'rule' && !validateRuleMaintain(vals, document.getElementById('appModal'))) return false;
            if (!vals.name) { toast('请填写名称'); return false; }
            var table = getTable(el);
            if (!table) return true;
            var dataColCount = table.querySelectorAll('thead th:not(.col-check)').length;
            var cells = Array.from({ length: dataColCount }).map(function () { return '-'; });
            cells[0] = vals.name;
            if (page === 'greater' && vals.docNo) cells[1] = vals.docNo;
            if (page === 'greater' || page === 'institutional') {
              cells[dataColCount - 2] = '<span class="tag-valid">有效</span>';
            }
            cells[dataColCount - 1] = '<a href="#" class="action-link" data-action="detail">详情</a> <a href="#" class="action-link" data-action="edit">修改</a>' +
              (page === 'greater' || page === 'flow' ? ' <a href="#" class="action-link" data-action="abolish">作废</a>' : '') +
              (page === 'rule' ? ' <a href="#" class="action-link" data-action="delete">删除</a>' : '');
            appendTableRow(table, cells);
            return true;
          });
          return;
        }
        if (page === 'capability') {
          if (action === 'add-child') {
            var capParentTr = el.closest('tr');
            var capParentName = capParentTr?.querySelector('.cap-name-text')?.textContent?.trim() || '';
            openModal('新增业务能力', capabilityModalHtml([], { mode: 'add-child', parentName: capParentName }), modalFooterCancelOk(), function () {
              var vals = getModalValues();
              if (!vals.name) { toast('请填写业务能力名称'); return false; }
              addCapabilityTreeNode(capParentTr, vals.name);
              return true;
            }, { size: 'capability' });
            return;
          }
          openModal('新增业务板块', capabilityModalHtml([], { mode: 'add-plate' }), modalFooterCancelOk(), function () {
            var vals = getModalValues();
            if (!vals.name) { toast('请填写业务板块'); return false; }
            if (!vals.position) { toast('请选择作用位置'); return false; }
            addCapabilityTreeNode(null, vals.name, { position: vals.position, enabled: !!vals.enabled });
            return true;
          }, { size: 'capability' });
          return;
        }
        if (page === 'opinions' && action === 'add') {
          openModal('新增征求意见', formFields([
            { name: 'title', label: '制度征求意见标题', placeholder: '请输入' },
            { name: 'dept', label: '草案发起部门', type: 'picker', pickerKind: 'org-tree', placeholder: '请选择' },
            { name: 'creator', label: '草案发起人', value: '唐燕' },
            { name: 'range', label: '征求范围', type: 'textarea', placeholder: '请输入征求范围' },
            { label: '征求意见时间', type: 'date-range', startField: 'startDate', endField: 'endDate' },
          ]), '<button type="button" class="btn">取消</button><button type="button" class="btn btn-primary app-modal-ok">确定</button>', function () {
            var vals = getModalValues();
            if (!vals.title) { toast('请填写征求意见标题'); return false; }
            var table = getTable(el);
            if (!table) return true;
            var range = vals.startDate && vals.endDate ? (vals.startDate + '至' + vals.endDate) : '-';
            appendTableRow(table, [
              String(getBodyRows(table).length + 1),
              vals.title,
              vals.dept && vals.dept !== '请选择' ? vals.dept : '企管法规部',
              vals.creator || '唐燕',
              range,
              '0', '0', '进行中',
              '<a href="#" class="action-link" data-action="fill-opinion">填写意见</a> <a href="#" class="action-link" data-action="detail">详情</a> <a href="#" class="action-link" data-action="download">下载意见汇总表</a>',
            ]);
            return true;
          }, { size: 'plan' });
          return;
        }
        openModal(action === 'add-child' ? '新增子项' : '新增', formFields([
          { name: 'name', label: '名称', placeholder: '请输入名称' },
          { name: 'desc', label: '说明', type: 'textarea', placeholder: '请输入说明' },
        ]), '<button type="button" class="btn">取消</button><button type="button" class="btn btn-primary app-modal-ok">保存</button>', function () {
          var vals = getModalValues();
          if (!vals.name) { toast('请填写名称'); return false; }
          var table = getTable(el);
          if (!table) return true;
          var colCount = table.querySelectorAll('thead th').length;
          var cells = Array.from({ length: colCount }).map(function () { return '-'; });
          cells[0] = vals.name;
          if (colCount > 1) cells[1] = vals.desc || '-';
          cells[colCount - 1] = '<a href="#" class="action-link" data-action="detail">详情</a> <a href="#" class="action-link" data-action="edit">修改</a> <a href="#" class="action-link" data-action="delete">删除</a>';
          appendTableRow(table, cells);
          return true;
        });
        return;
      case 'edit':
      case 'revise':
        if (page === 'declaration') {
          if (isToolbarAction(el) && action === 'revise') {
            openDeclarationPlanModal(el, '修订', '修订制度计划', null, function () {
              var vals = getModalValues();
              if (!validateDeclarationPlan(vals, '修订')) return false;
              appendDeclarationRow(getTable(el), vals, '修订');
              return true;
            });
            return;
          }
          var declCells = getTableRowCells(el);
          var declType = declCells[0] || '新建';
          openDeclarationPlanModal(el, declType, '修改制度计划', {
            oldName: declCells[1] !== '-' ? declCells[1] : '',
            name: declCells[4] !== '-' ? declCells[4] : '',
            dept: declCells[6],
            owner: declCells[7],
            finishDate: declCells[9] !== '-' ? declCells[9] : '2026-11-30',
          }, function () {
            var vals = getModalValues();
            if (!validateDeclarationPlan(vals, declType)) return false;
            var tr = el.closest('tr');
            if (tr) {
              if (tr.children[4] && vals.name) tr.children[4].textContent = vals.name;
              if (tr.children[7] && vals.owner) tr.children[7].textContent = vals.owner;
              persistPageState();
            }
            return true;
          });
          return;
        }
        if (page === 'unitDeclaration') {
          if (isToolbarAction(el) && action === 'revise') {
            openUnitDeclarationPlanModal(el, '修订', '修订流程计划', null, function () {
              var vals = getModalValues();
              if (!validateUnitDeclarationPlan(vals, '修订')) return false;
              appendUnitDeclarationRow(getTable(el), vals);
              return true;
            });
            return;
          }
          var unitCells = getTableRowCells(el);
          openUnitDeclarationPlanModal(el, unitCells[0] || '新建', '修改流程计划', {
            oldName: unitCells[1] !== '-' ? unitCells[1] : '',
            name: unitCells[2] !== '-' ? unitCells[2] : '',
            dept: unitCells[5],
            finishDate: unitCells[7] !== '-' ? unitCells[7] : '2026-11-30',
          }, function () {
            var vals = getModalValues();
            if (!validateUnitDeclarationPlan(vals, unitCells[0] || '新建')) return false;
            var tr = el.closest('tr');
            if (tr && tr.children[2] && vals.name) tr.children[2].textContent = vals.name;
            persistPageState();
            return true;
          });
          return;
        }
        if (page === 'flowAnalysisSubmission' && action === 'edit') {
          openFlowSubmissionFillModal(el, true);
          return;
        }
        if (['institutional', 'greater', 'rule', 'flow', 'capability'].indexOf(page) >= 0) {
          var targetTr = el.closest('tr');
          var maintainCells = getMaintainTableRowCells(el);
          if (isToolbarAction(el)) {
            var selectedRows = getToolbarSelectedRows(el);
            if (!selectedRows.length) {
              toast('请选择要操作的数据');
              return;
            }
            targetTr = selectedRows[0];
            maintainCells = getMaintainTableRowCells(targetTr);
          }
          if (page === 'capability') {
            var capTr = targetTr || el.closest('tr');
            var capId = capTr && capTr.getAttribute('data-cap-id');
            var isPlateRow = !!(capId && capId.indexOf('p:') === 0);
            var capModalTitle = isPlateRow ? '编辑业务板块' : '修改';
            openModal(capModalTitle, capabilityModalHtml(maintainCells, { mode: isPlateRow ? 'edit-plate' : 'edit-child' }), modalFooterCancelOk(), function () {
              var vals = getModalValues();
              if (!vals.name) { toast(isPlateRow ? '请填写业务能力名称' : '请填写业务名称'); return false; }
              var tr = targetTr || el.closest('tr');
              if (tr) {
                var capId = tr.getAttribute('data-cap-id');
                var nameEl = tr.querySelector('.cap-name-text');
                if (nameEl) nameEl.textContent = vals.name;
                if (capId && capabilityTreeState) {
                  var node = capabilityTreeState.nodes.find(function (n) { return n.id === capId; });
                  if (node) {
                    node.title = vals.name;
                    if (node.level === 0) node.plate = vals.name;
                  }
                }
                persistPageState();
              }
              return true;
            }, { size: 'capability' });
            return;
          }
          openMaintainModal(page, maintainCells, function () {
            var vals = getModalValues();
            if (page === 'institutional' && !validateInstitutionalMaintain(vals)) return false;
            if (page === 'rule' && !validateRuleMaintain(vals, document.getElementById('appModal'))) return false;
            if (!vals.name) { toast('请填写名称'); return false; }
            var tr = targetTr;
            if (tr) {
              var nameOffset = tr.querySelector('.col-check') ? 1 : 0;
              if (tr.children[nameOffset]) tr.children[nameOffset].textContent = vals.name;
              if (action === 'revise' && tr.children[nameOffset + 1] && vals.docNo) {
                tr.children[nameOffset + 1].textContent = vals.docNo;
              }
              if (page === 'flow') {
                if (tr.children[nameOffset + 1] && vals.bizPlate) tr.children[nameOffset + 1].textContent = vals.bizPlate;
                if (tr.children[nameOffset + 2] && vals.nature) tr.children[nameOffset + 2].textContent = vals.nature;
                if (tr.children[nameOffset + 3]) tr.children[nameOffset + 3].textContent = vals.unit || '公司机关';
                if (tr.children[nameOffset + 4]) tr.children[nameOffset + 4].textContent = vals.dept || '';
              }
              if (page === 'institutional') {
                var meta = {
                  bizResource: vals.bizResource || '',
                  relatedPlan: vals.relatedPlan || '',
                  ruleUnit: vals.ruleUnit || '',
                };
                tr.setAttribute('data-inst-meta', JSON.stringify(meta));
              }
              persistPageState();
            }
            if (page === 'institutional') {
              invalidateComparisonAnalysisByInstitution(vals.name, vals.docNo);
            }
            if (page === 'greater') {
              invalidateComparisonAnalysisByUpperTitle(vals.name);
            }
            return true;
          }, Object.assign(
            { sourceTr: targetTr },
            page === 'institutional' && action === 'revise' ? { title: '修订制度', revise: true } : null,
            page === 'rule' && action === 'revise' ? { title: '修订细则', revise: true } : null
          ));
          return;
        }
        openModal(action === 'revise' ? '修订' : '修改', formFields([
          { name: 'name', label: '名称', value: info.split(' | ')[0] || '' },
          { name: 'memo', label: '备注', type: 'textarea', placeholder: '请输入修改说明' },
        ]), modalFooterCancelOk('保存'), function () {
          var vals = getModalValues();
          if (!vals.name) { toast('请填写名称'); return false; }
          var tr = el.closest('tr');
          if (tr && tr.children[0]) tr.children[0].textContent = vals.name;
          persistPageState();
          return true;
        });
        return;
      case 'abolish':
      case 'delete':
        if (page === 'declaration' && action === 'abolish' && isToolbarAction(el)) {
          openDeclarationPlanModal(el, '废止', '废止制度计划', null, function () {
            var vals = getModalValues();
            if (!validateDeclarationPlan(vals, '废止')) return false;
            appendDeclarationRow(getTable(el), vals, '废止');
            return true;
          });
          return;
        }
        if (page === 'greater' && action === 'abolish') {
          var greaterCells = isToolbarAction(el) ? [] : getMaintainTableRowCells(el);
          if (!greaterCells.length || !greaterCells[0]) {
            toast('请选择要作废的数据');
            return;
          }
          openSystemConfirmModal(greaterAbolishConfirmText(greaterCells), function () {
            var tr = el.closest('tr');
            if (tr) {
              var checkOffset = tr.querySelector('.col-check') ? 1 : 0;
              var statusCell = tr.cells[checkOffset + 2];
              if (statusCell) statusCell.textContent = '无效';
              persistPageState();
            }
            return true;
          });
          return;
        }
        if (page === 'institutional' && action === 'abolish') {
          var instAbolishRows = isToolbarAction(el) ? getToolbarSelectedRows(el) : [el.closest('tr')].filter(Boolean);
          if (!instAbolishRows.length) {
            toast('请选择要作废的数据');
            return;
          }
          openMaintainAbolishModal(function () {
            markMaintainRowsAbolished(instAbolishRows, el);
            return true;
          });
          return;
        }
        if (['rule', 'flow'].indexOf(page) >= 0 && action === 'abolish') {
          var abolishRows = isToolbarAction(el) ? getToolbarSelectedRows(el) : [el.closest('tr')].filter(Boolean);
          if (!abolishRows.length) {
            toast('请选择要作废的数据');
            return;
          }
          openMaintainAbolishModal(function () {
            markMaintainRowsAbolished(abolishRows, el);
            return true;
          });
          return;
        }
        if (page === 'rule' && action === 'delete') {
          var ruleDeleteCells = getMaintainTableRowCells(el);
          openSystemConfirmModal(ruleDeleteConfirmText(ruleDeleteCells), function () {
            removeTableRow(el);
            toast('删除成功');
            return true;
          });
          return;
        }
        if (page === 'deptMain' && action === 'delete') {
          var trDel = el.closest('tr');
          var metaDel = getDeptRowMetaFromTr(trDel);
          openSystemConfirmModal(deptDeleteConfirmText(metaDel), function () {
            if (metaDel && metaDel.path) {
              var tree = getDeptTreeState();
              var pathParts = metaDel.path.split('/').filter(Boolean);
              removeOrgNodeByPathParts(tree, pathParts);
              var parentPath = pathParts.slice(0, -1).join('/');
              refreshDeptTree(parentPath || tree.root || '');
            } else {
              removeTableRow(el);
            }
            toast('删除成功');
            persistPageState();
            return true;
          }, { footerHtml: modalFooterCancelOk('确定') });
          return;
        }
        if (page === 'notice' && action === 'delete') {
          openActionPopconfirm(el, '确认删除该通知?', function () {
            removeTableRow(el);
            toast('删除成功');
            persistPageState();
          });
          return;
        }
        openModal('确认' + text, '<p>确定要执行「' + text + '」操作吗？</p><p class="text-muted">此操作为演示，但会更新当前页面数据。</p>', modalFooterCancelOk('确定'), function () {
          if (action === 'delete') {
            removeTableRow(el);
          } else {
            var tr = el.closest('tr');
            if (tr) {
              var statusCell = Array.from(tr.children).find(function (td) { return /有效|进行中|待审查|待填报/.test(td.textContent); });
              if (statusCell) statusCell.innerHTML = '<span style="color:#999">作废</span>';
              persistPageState();
            }
          }
          return true;
        });
        return;
      case 'merge-org':
        openModal('合并机构', mergeOrgFormHtml(), modalFooterCancelOk('确定合并'), function () {
          return applyOrgMerge(getModalValues());
        }, { size: 'merge-org', bindForm: true, afterOpen: bindMergeOrgForm });
        return;
      case 'rename-dept':
        if (page === 'deptMain') {
          var trRename = el.closest('tr');
          var metaRename = getDeptRowMetaFromTr(trRename);
          if (!metaRename) return;
          openModal('修改名称', '<form class="plan-form">' +
            horizontalFormField({ name: 'name', label: '机构名称', value: metaRename.title || '', placeholder: '请输入机构名称', maxlength: 30 }) +
            '</form>', modalFooterCancelOk('确 定'), function () {
            var vals = getModalValues();
            var name = (vals.name || '').trim();
            if (!name) { toast('请输入机构名称'); return false; }
            metaRename.title = name;
            applyDeptRename(metaRename, name);
            return true;
          }, { size: 'plan', bindForm: true, afterOpen: bindPlanFormModal });
          return;
        }
        break;
      case 'dept-change':
        if (page === 'deptMain') {
          var trDeptChange = el.closest('tr');
          var metaDeptChange = getDeptRowMetaFromTr(trDeptChange);
          if (!metaDeptChange) return;
          openModal('部门变更', deptChangeFormHtml(metaDeptChange), modalFooterCancelOk('确 定'), function () {
            return applyDeptChange(metaDeptChange, getModalValues());
          }, { size: 'dept-change', bindForm: true, afterOpen: bindPlanFormModal });
          return;
        }
        break;
      case 'add-dept-child':
        if (page === 'deptMain') {
          var trAdd = el.closest('tr');
          var metaAdd = getDeptRowMetaFromTr(trAdd) || { path: deptCurrentPath, depth: 0 };
          var parentName = metaAdd.title || deptCurrentPath.split('/').pop() || '';
          openModal('维护子机构', '<form class="plan-form">' +
            horizontalFormField({ name: 'parentOrg', label: '上级机构', type: 'picker', pickerKind: 'org-tree', value: parentName, placeholder: '请选择' }) +
            horizontalFormField({ name: 'name', label: '机构名称', placeholder: '请输入机构名称', maxlength: 20 }) +
            horizontalFormField({ name: 'orgId', label: '组织机构ID', placeholder: '请输入组织机构ID', required: false }) +
            horizontalFormField({ name: 'sort', label: '排序', placeholder: '请输入排序', required: false }) +
            '</form>', modalFooterCancelOk('确 定'), function () {
            var vals = getModalValues();
            var childName = (vals.name || '').trim();
            if (!childName) { toast('请输入机构名称'); return false; }
            var selParent = (vals.parentOrg || '').trim();
            if (!selParent || selParent.indexOf('请选择') >= 0) { toast('请选择上级机构'); return false; }
            var sortRawAdd = (vals.sort || '').trim();
            if (sortRawAdd && (!/^\d+$/.test(sortRawAdd) || parseInt(sortRawAdd, 10) <= 0)) {
              toast('排序需为正整数');
              return false;
            }
            var tree = getDeptTreeState();
            var parentPath, parentNode;
            if (selParent === parentName) {
              parentPath = metaAdd.path || deptCurrentPath || tree.root || '';
              parentNode = findOrgNodeByPathParts(tree, parentPath.split('/').filter(Boolean));
            } else {
              var parentMatches = findOrgNodesByTitles(tree, [selParent]);
              if (!parentMatches.length) { toast('未找到上级机构'); return false; }
              parentNode = parentMatches[0].node;
              parentPath = parentMatches[0].pathParts.join('/');
            }
            if (!parentNode) { toast('未找到上级机构'); return false; }
            addOrgChildNode(parentNode, childName);
            var newPath = parentPath.split('/').filter(Boolean).join('/') + '/' + childName;
            var addSortVal = sortRawAdd ? parseInt(sortRawAdd, 10) : 1;
            deptSortOverrides[newPath] = addSortVal;
            // 新增子机构后，选中该上级机构以展示其下级列表
            refreshDeptTree(parentPath);
            toast('添加成功');
            persistPageState();
            return true;
          }, { size: 'plan', bindForm: true, afterOpen: bindPlanFormModal });
          return;
        }
        break;
      default:
        toast(text + '（演示）');
    }
  }

  function resetForm(scope) {
    if (!scope) return;
    var page = document.body.dataset.page || '';
    var header = scope.classList.contains('header-view') ? scope : scope.querySelector('.header-view') || scope.closest('.header-view');

    scope.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])').forEach(function (el) {
      el.value = '';
    });
    scope.querySelectorAll('textarea').forEach(function (el) { el.value = ''; });

    scope.querySelectorAll('.picker-input').forEach(function (el) {
      el.value = '';
      el.classList.remove('has-value');
    });

    if (window.DateRangePicker) {
      scope.querySelectorAll('.date-range-picker, .date-picker').forEach(function (el) { DateRangePicker.clear(el); });
    }

    scope.querySelectorAll('select').forEach(function (el) {
      if (el.classList.contains('page-size')) return;
      if (page === 'zdSearch' && el.closest('.filter-item') && el.closest('.filter-item').querySelector('label')?.textContent.indexOf('制度状态') >= 0) {
        var validIdx = Array.from(el.options).findIndex(function (opt) { return opt.textContent.trim() === '有效'; });
        el.selectedIndex = validIdx >= 0 ? validIdx : 0;
        el.classList.toggle('has-value', validIdx >= 0);
      } else {
        el.selectedIndex = 0;
      }
      refreshCustomSelectUI(el);
    });

    var checkboxScope = header || scope;
    resetScopeCheckboxes(checkboxScope);
    syncScopeFilterDisabled(checkboxScope);
  }

  function getScopeLockedFilterItems(header) {
    if (!header) return [];
    return Array.from(header.querySelectorAll('.filter-item')).filter(function (item) {
      var label = item.querySelector('label')?.textContent || '';
      return /归口部门|制度分类|制度性质/.test(label);
    });
  }

  function getStatusFilterItem(header) {
    if (!header) return null;
    return Array.from(header.querySelectorAll('.filter-item')).find(function (item) {
      return (item.querySelector('label')?.textContent || '').indexOf('制度状态') >= 0;
    }) || null;
  }

  function clearScopeLockedFilters(header) {
    getScopeLockedFilterItems(header).forEach(function (item) {
      var picker = item.querySelector('.picker-input');
      if (picker) picker.value = '';
      var select = item.querySelector('select');
      if (select) {
        select.selectedIndex = 0;
        select.classList.remove('has-value');
        refreshCustomSelectUI(select);
      }
    });
  }

  function resetStatusFilter(header) {
    var statusItem = getStatusFilterItem(header);
    var select = statusItem?.querySelector('select');
    if (!select) return;
    var validIdx = Array.from(select.options).findIndex(function (opt) {
      return opt.textContent.trim() === '有效';
    });
    select.selectedIndex = validIdx >= 0 ? validIdx : 0;
    select.classList.toggle('has-value', validIdx >= 0);
    refreshCustomSelectUI(select);
  }

  function syncScopeFilterDisabled(header) {
    if (!header || document.body.dataset.page !== 'zdSearch') return;
    var groupChecked = !!header.querySelector('input[data-scope="group"]')?.checked;
    var lockedItems = getScopeLockedFilterItems(header);

    if (groupChecked) {
      clearScopeLockedFilters(header);
      var statusItem = getStatusFilterItem(header);
      var statusSelect = statusItem?.querySelector('select');
      if (statusSelect) {
        var phIdx = Array.from(statusSelect.options).findIndex(function (opt) {
          return /请选择/.test(opt.textContent);
        });
        if (phIdx >= 0) statusSelect.selectedIndex = phIdx;
        statusSelect.classList.remove('has-value');
        refreshCustomSelectUI(statusSelect);
      }
    }

    lockedItems.forEach(function (item) {
      item.classList.toggle('is-scope-disabled', groupChecked);
      item.querySelectorAll('select').forEach(function (select) {
        select.disabled = groupChecked;
        var trigger = select.closest('.custom-select')?.querySelector('.custom-select-trigger');
        if (trigger) trigger.disabled = groupChecked;
      });
      var picker = item.querySelector('.picker-input');
      if (picker) picker.tabIndex = groupChecked ? -1 : 0;
    });
  }

  function resetScopeCheckboxes(scope) {
    var group = scope?.querySelector('.checkbox-group');
    if (!group) return;
    var page = document.body.dataset.page;
    var inputs = Array.from(group.querySelectorAll('input[type="checkbox"]'));
    inputs.forEach(function (cb) { cb.checked = false; });
    if (page === 'zdSearch') {
      var branch = inputs.find(function (cb) { return cb.dataset.scope === 'branch'; });
      if (branch) branch.checked = true;
    } else if (page === 'flowSearch') {
      var flowBranch = inputs.find(function (cb) { return cb.dataset.scope === 'branch'; });
      if (flowBranch) flowBranch.checked = true;
    } else {
      inputs.forEach(function (cb) { cb.checked = !!cb.defaultChecked; });
    }
    syncScopeFilterDisabled(scope?.closest('.header-view') || scope);
  }

  function applyScopeCheckboxRules(inputs, changedIndex) {
    var page = document.body.dataset.page;
    var changed = inputs[changedIndex];
    var header = inputs[0]?.closest('.header-view');

    if (!changed.checked) {
      var hasOther = inputs.some(function (inp, i) { return i !== changedIndex && inp.checked; });
      if (!hasOther) changed.checked = true;
      syncScopeFilterDisabled(header);
      return;
    }

    if (page === 'zdSearch') {
      var group = inputs.find(function (cb) { return cb.dataset.scope === 'group'; });
      var branch = inputs.find(function (cb) { return cb.dataset.scope === 'branch'; });
      var unit = inputs.find(function (cb) { return cb.dataset.scope === 'unit'; });
      if (changed === group) {
        if (branch) branch.checked = false;
        if (unit) unit.checked = false;
      } else if (changed === branch) {
        if (group) group.checked = false;
      } else if (changed === unit) {
        if (group) group.checked = false;
      }
    }
    syncScopeFilterDisabled(header);
  }

  function initScopeCheckboxes() {
    document.querySelectorAll('.header-view .checkbox-group').forEach(function (group) {
      var inputs = Array.from(group.querySelectorAll('input[type="checkbox"]'));
      if (!inputs.length) return;
      var page = document.body.dataset.page;
      if ((page === 'zdSearch' || page === 'flowSearch') && !inputs.some(function (i) { return i.checked; })) {
        resetScopeCheckboxes(group.closest('.header-view') || document);
      }
      inputs.forEach(function (input, index) {
        if (input.dataset.scopeBound === '1') return;
        input.dataset.scopeBound = '1';
        input.addEventListener('change', function () {
          applyScopeCheckboxRules(inputs, index);
        });
      });
      syncScopeFilterDisabled(group.closest('.header-view'));
    });
  }

  function markSearchResults(items, filters) {
    var matched = 0;
    items.forEach(function (item) {
      var text = normalizeText(item.textContent);
      var ok = !filters.length || filters.every(function (f) { return text.indexOf(f.value) >= 0; });
      item.dataset.filterMatch = ok ? '1' : '0';
      if (ok) matched++;
    });
    return matched;
  }

  function refreshCustomSelectUI(select) {
    if (!select) return;
    syncSelectValueClass(select);
    var wrap = select.closest('.custom-select');
    if (!wrap) return;
    var trigger = wrap.querySelector('.custom-select-trigger');
    var opt = select.options[select.selectedIndex];
    if (trigger) {
      trigger.textContent = opt ? opt.textContent : '';
      trigger.classList.toggle('is-placeholder', isPlaceholderOption(opt));
    }
    wrap.querySelectorAll('.custom-select-option').forEach(function (item) {
      item.classList.toggle('selected', parseInt(item.dataset.index, 10) === select.selectedIndex);
    });
  }

  function runHeaderSearch(btn) {
    var main = btn.closest('main') || document.querySelector('main');
    if (!main) return false;
    if (applyRegListSearch(main)) return true;
    if (applyTableSearch(main.querySelector('.pro_table') || main)) return true;
    return false;
  }

  function isPlaceholderValue(v) {
    return !v || /^请选择/.test(v) || v === '全部';
  }

  function normalizeText(s) {
    return (s || '').replace(/\s+/g, '').toLowerCase();
  }

  function collectFilters(container) {
    var filters = [];
    if (!container) return filters;
    var fields = container.querySelectorAll('input, select, textarea');
    fields.forEach(function (el) {
      if (el.type === 'checkbox' || el.type === 'radio' || el.classList.contains('page-jump')) return;
      if (el.classList.contains('picker-input') && el.readOnly && !el.value) return;
      var raw = (el.value || '').trim();
      if (el.tagName === 'SELECT' && isPlaceholderValue(raw)) return;
      if (!raw) return;
      filters.push({ value: normalizeText(raw) });
    });
    return filters;
  }

  function applyTableSearch(scope) {
    var main = scope?.closest('main') || scope;
    if (syncVirtualTableFilters(main)) return true;

    var table = main?.querySelector('.data-table');
    if (!table) return false;
    var tbody = table.querySelector('tbody');
    if (!tbody) return false;

    var rows = getBodyRows(table);
    if (!rows.length) return false;
    var firstTd = rows[0].querySelector('td');
    if (rows.length === 1 && firstTd && firstTd.hasAttribute('colspan')) return false;

    var filters = collectAllFilters(main);
    var matched = markSearchResults(rows, filters);

    var footer = main.querySelector('.my-footer');
    if (footer) {
      footer.dataset.filteredMode = filters.length ? '1' : '0';
      footer.setAttribute('data-page', '1');
      applyPaginationState(footer);
    }
    return true;
  }

  function applyRegListSearch(scope) {
    if (isRegDataListMode()) {
      syncRegDataFilters(scope?.closest('main') || scope);
      return true;
    }
    var main = scope?.closest('main') || scope;
    var list = main?.querySelector('.content-view');
    if (!list) return false;
    var items = Array.from(list.querySelectorAll('.reg-row'));
    if (!items.length) return false;

    var filters = collectAllFilters(main);
    markSearchResults(items, filters);

    var footer = main.querySelector('.my-footer');
    if (footer) {
      footer.dataset.filteredMode = filters.length ? '1' : '0';
      footer.setAttribute('data-page', '1');
      applyPaginationState(footer);
    }
    return true;
  }

  function resetSearchResults(scope) {
    if (isRegDataListMode()) {
      resetRegDataFilters();
      return;
    }
    var main = scope?.closest('main') || scope;
    if (resetVirtualTableFilters(main)) return;

    main?.querySelectorAll('.my-footer').forEach(function (footer) {
      footer.dataset.filteredMode = '0';
      footer.setAttribute('data-page', '1');
      var baseTotal = parseInt(footer.dataset.baseTotal || footer.getAttribute('data-total') || '0', 10);
      if (!isNaN(baseTotal) && baseTotal >= 0) {
        footer.setAttribute('data-total', String(baseTotal));
      }
      applyPaginationState(footer);
    });
    main?.querySelectorAll('.reg-row, .data-table tbody tr').forEach(function (el) {
      el.dataset.filterMatch = '1';
      el.style.display = '';
    });
  }

  function getSelectedTableRows(scope) {
    var root = scope?.closest('main') || scope || document;
    return Array.from(root.querySelectorAll('.data-table tbody .col-check input[type="checkbox"]:checked'))
      .map(function (cb) { return cb.closest('tr'); })
      .filter(Boolean);
  }

  function tableDetailHtml(pairs) {
    return '<table class="notice-detail-table"><tbody>' + pairs.map(function (p) {
      return '<tr><th>' + p[0] + '</th><td>' + (p[1] || '-') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }

  function openRecordDetail(el) {
    var page = currentPage();
    var tr = el.closest('tr');
    var cells = tr ? Array.from(tr.cells).map(function (c) { return c.textContent.trim(); }) : [];
    var opts = { hideFooter: true, size: 'wide', silentOk: true };

    if (page === 'institutional') {
      openModal('详情', detailFilesHtml(['制度文件', '制度附件', '废止文件']), '', null, fileDetailModalOptions());
      return;
    }
    if (page === 'greater') {
      openModal('详情', greaterDetailFilesHtml(cells), '', null, greaterDetailModalOptions());
      return;
    }
    if (page === 'rule') {
      openModal('详情', detailFilesHtml(['细则正文', '细则附件', '废止文件']), '', null, fileDetailModalOptions());
      return;
    }
    if (page === 'flow') {
      openModal('详情', detailFilesHtml(['流程文件', '流程附件']), '', null, fileDetailModalOptions());
      return;
    }
    if (page === 'opinions' && tr) {
      openModal('详情', opinionFullDetailHtml(el), '', null, { hideFooter: true, size: 'opinion-fill', silentOk: true });
      return;
    }
    if (page === 'flowAnalysisHistory' && tr) {
      openModal('详情', flowAnalysisHistoryDetailHtml(cells[1] || '2026'), '', null, {
        hideFooter: true, size: 'flow-analysis', silentOk: true,
        afterOpen: function (modal) { bindDetailTableCheck(modal); },
      });
      return;
    }
    if (page === 'declaration' && cells.length >= 11) {
      openModal('计划详情', borderedDetailHtml([
        ['制度计划类型', cells[0]],
        ['旧制度名称', cells[1]],
        ['旧制度文号', cells[2]],
        ['旧制度性质', cells[3]],
        ['拟建制度名称(暂定)', cells[4]],
        ['申报单位', cells[5]],
        ['申报部门', cells[6]],
        ['承办人', cells[7]],
        ['计划发起时间', cells[8]],
        ['计划完成时间', cells[9]],
        ['审核状态', cells[10]],
      ]), '', null, { hideFooter: true, size: 'notice', silentOk: true });
      return;
    }
    if (page === 'unitDeclaration' && cells.length >= 8) {
      openModal('计划详情', borderedDetailHtml([
        ['流程计划类型', cells[0]],
        ['旧流程名称', cells[1]],
        ['拟建流程名称(暂定)', cells[2]],
        ['申报单位', cells[3]],
        ['申报部门', cells[4]],
        ['计划发起时间', cells[5]],
        ['计划完成时间', cells[6]],
        ['审核状态', cells[7]],
      ]), '', null, { hideFooter: true, size: 'notice', silentOk: true });
      return;
    }
    if (page === 'flowAnalysisSubmissionReview' && tr) {
      var offset = tr.querySelector('.col-check') ? 1 : 0;
      openModal('详情', borderedDetailHtml([
        ['年度', cells[offset + 1]],
        ['填报人', cells[offset + 2]],
        ['填报单位', cells[offset + 3]],
        ['发起时间', cells[offset + 4]],
        ['填报截止时间', cells[offset + 5]],
        ['初次填报时间', cells[offset + 6]],
        ['时间超限', cells[offset + 7]],
        ['退回次数', cells[offset + 8]],
        ['修改次数', cells[offset + 9]],
        ['状态', cells[offset + 10]],
      ]), '', null, { hideFooter: true, size: 'notice', silentOk: true });
      return;
    }
    if (page === 'notice' && cells.length >= 7) {
      var notice = getNoticeRowData(el) || {};
      openModal('通知详情', borderedDetailHtml([
        ['类型', notice.type || cells[1]],
        ['通知标题', notice.title || cells[3]],
        ['通知内容', notice.content || cells[4]],
        ['收件范围', notice.recipients],
        ['发布人', notice.publisher || cells[2]],
        ['发布时间', notice.publishTime || cells[5]],
        ['截止时间', notice.deadline || cells[6] || '-'],
        ['状态', notice.status],
        ['已读人数', notice.readCount],
      ]), '', null, { hideFooter: true, size: 'notice', silentOk: true });
      return;
    }
    if (page === 'myNotice' && cells.length >= 8) {
      var mine = getMyNoticeRowData(el) || {};
      openModal('通知详情', borderedDetailHtml([
        ['通知层级', mine.noticeLevel],
        ['类型', mine.type || cells[1]],
        ['通知标题', mine.title || cells[2]],
        ['通知内容', mine.content || cells[3]],
        ['发布人', mine.publisher || cells[4]],
        ['发布时间', mine.publishTime || cells[5]],
        ['截止时间', mine.deadline || cells[6] || '-'],
        ['状态', mine.status],
      ]), '', null, { hideFooter: true, size: 'notice', silentOk: true });
      return;
    }

    if (page === 'task' && cells.length >= 7) {
      openModal('计划详情', borderedDetailHtml([
        ['拟建制度名称', cells[0] !== '-' ? cells[0] : ''],
        ['拟建流程名称', cells[1] !== '-' ? cells[1] : ''],
        ['申报单位', cells[2]],
        ['申报部门', cells[3]],
        ['创建时间', cells[4]],
        ['制度计划申报类型', cells[5] !== '-' ? cells[5] : ''],
        ['业务流程申报类型', cells[6] !== '-' ? cells[6] : ''],
      ]), '', null, { hideFooter: true, size: 'notice', silentOk: true });
      return;
    }

    var table = tr?.closest('.data-table');
    if (table && cells.length) {
      var headers = Array.from(table.querySelectorAll('thead th'))
        .filter(function (th) { return !th.classList.contains('col-check'); })
        .map(function (th) { return th.textContent.trim(); });
      var offset = table.querySelector('thead .col-check') ? 1 : 0;
      var pairs = headers.map(function (h, i) {
        return [h, cells[i + offset] || '-'];
      }).filter(function (p) { return p[0] && p[0] !== '操作'; });
      var titles = {
        task: '待办详情',
        declaration: '计划详情',
        unitDeclaration: '计划详情',
        institutional: '制度详情',
        flow: '流程详情',
        rule: '细则详情',
        greater: '上位制度详情',
        flowAnalysisHistory: '分析详情',
        flowAnalysisSubmission: '填报详情',
        flowAnalysisSubmissionReview: '审查详情',
      };
      openModal(titles[page] || '详情', tableDetailHtml(pairs), '', null, opts);
      return;
    }

    openModal('详情', '<div class="detail-list"><p>' + (rowText(el) || '暂无详情') + '</p></div>', '', null, opts);
  }

  function initRowClicks() {
    var page = currentPage();

    if (page === 'flowSearch') {
      document.querySelectorAll('.data-table tbody tr').forEach(function (tr) {
        if (tr.classList.contains('empty-row')) return;
        var nameCell = tr.cells[0];
        if (!nameCell) return;
        nameCell.classList.add('link-cell');
        nameCell.addEventListener('click', function (e) {
          if (e.target.closest('a, button')) return;
          handleAction('preview', nameCell);
        });
      });
    }

    if (page === 'feedback') {
      document.querySelectorAll('.data-table tbody tr').forEach(function (tr) {
        if (tr.classList.contains('empty-row')) return;
        var nameCell = tr.cells[4];
        if (!nameCell) return;
        nameCell.classList.add('link-cell');
        nameCell.addEventListener('click', function (e) {
          if (e.target.closest('a, button')) return;
          handleAction('view-feedback', nameCell);
        });
      });
    }

    var namePages = { institutional: true, flow: true, rule: true, greater: true };
    if (namePages[page]) {
      document.querySelectorAll('.data-table tbody tr').forEach(function (tr) {
        if (tr.classList.contains('empty-row')) return;
        var table = tr.closest('.data-table');
        var cellIndex = tableHasRowCheck(table) ? 1 : 0;
        var cell = tr.cells[cellIndex];
        if (!cell || cell.querySelector('input')) return;
        if (cell.querySelector('.table-record-link')) return;
        cell.classList.add('link-cell');
        cell.addEventListener('click', function (e) {
          if (e.target.closest('a, button')) return;
          handleAction('detail', cell);
        });
      });
    }
  }

  var deptSortOverrides = {};
  var deptCurrentPath = '';
  var deptTreeState = null;

  function getDeptTreeState() {
    if (!deptTreeState) {
      deptTreeState = JSON.parse(JSON.stringify(getOrgTree()));
    }
    return deptTreeState;
  }

  function findOrgNodeByPathParts(tree, parts) {
    if (!tree || !parts || !parts.length) return null;
    if (parts.length === 1 && parts[0] === tree.root) return tree;
    if (parts[0] !== tree.root) return null;
    var current = tree;
    for (var i = 1; i < parts.length; i++) {
      var child = (current.children || []).find(function (c) { return c.title === parts[i]; });
      if (!child) return null;
      current = child;
    }
    return current;
  }

  function findOrgNodesByTitles(tree, titles) {
    var wanted = (titles || []).filter(Boolean);
    var results = [];
    if (!tree || !wanted.length) return results;
    function walk(node, pathParts) {
      (node.children || []).forEach(function (child) {
        var parts = pathParts.concat([child.title]);
        if (wanted.indexOf(child.title) >= 0) {
          results.push({ node: child, parent: node, pathParts: parts });
        }
        walk(child, parts);
      });
    }
    walk(tree, [tree.root]);
    return results;
  }

  function removeOrgNodeByPathParts(tree, parts) {
    if (!tree || !parts || parts.length < 2) return false;
    var parentParts = parts.slice(0, -1);
    var title = parts[parts.length - 1];
    var parent = findOrgNodeByPathParts(tree, parentParts);
    if (!parent || !parent.children) return false;
    var idx = parent.children.findIndex(function (c) { return c.title === title; });
    if (idx < 0) return false;
    parent.children.splice(idx, 1);
    return true;
  }

  function addOrgChildNode(parentNode, title) {
    if (!parentNode) return null;
    if (!parentNode.children) parentNode.children = [];
    var child = {
      title: title,
      checkbox: true,
      selectAll: false,
      children: [],
    };
    parentNode.children.push(child);
    return child;
  }

  function refreshDeptTree(reselectPath) {
    if (currentPage() !== 'deptMain') return;
    var treeWrap = document.querySelector('.dept-tree');
    if (!treeWrap) return;
    treeWrap.querySelectorAll('.tree-node-item').forEach(function (n) { n.remove(); });
    if (treeWrap._deptTreeClick) {
      treeWrap.removeEventListener('click', treeWrap._deptTreeClick);
      treeWrap._deptTreeClick = null;
    }
    deptCurrentPath = reselectPath || '';
    initDeptTreeBinding();
    if (reselectPath) {
      var node = Array.from(treeWrap.querySelectorAll('.tree-node')).find(function (n) {
        return (n.getAttribute('data-path') || '') === reselectPath;
      });
      if (node) node.click();
    }
  }

  function applyOrgMerge(vals) {
    var sources = parseTagsValue(vals.sources || '');
    var mergedName = (vals.mergedName || '').trim();
    var parentTitle = (vals.parentOrg || '').trim();
    var sortRaw = (vals.sort || '').trim();
    if (!sources.length) {
      toast('请选择合并机构');
      return false;
    }
    if (!mergedName) {
      toast('请输入目标机构名称');
      return false;
    }
    if (sortRaw && (!/^\d+$/.test(sortRaw) || parseInt(sortRaw, 10) <= 0)) {
      toast('排序需为正整数');
      return false;
    }
    var tree = getDeptTreeState();
    var matches = findOrgNodesByTitles(tree, sources);
    if (!matches.length) {
      toast('未找到被合并机构');
      return false;
    }
    var targetParent = null;
    var targetParentPath = '';
    if (parentTitle && parentTitle.indexOf('请选择') < 0) {
      var parentMatches = findOrgNodesByTitles(tree, [parentTitle]);
      if (!parentMatches.length) {
        toast('未找到上级机构');
        return false;
      }
      targetParent = parentMatches[0].node;
      targetParentPath = parentMatches[0].pathParts.join('/');
    } else {
      targetParent = matches[0].parent;
      targetParentPath = matches[0].pathParts.slice(0, -1).join('/');
    }
    if (!targetParent) {
      toast('无法确定上级机构');
      return false;
    }
    var pathsToRemove = matches
      .map(function (m) { return m.pathParts.join('/'); })
      .sort(function (a, b) { return b.length - a.length; });
    pathsToRemove.forEach(function (path) {
      removeOrgNodeByPathParts(tree, path.split('/'));
    });
    addOrgChildNode(targetParent, mergedName);
    var newPath = targetParentPath + '/' + mergedName;
    var sortVal = sortRaw ? parseInt(sortRaw, 10) : 1;
    deptSortOverrides[newPath] = sortVal;
    // 合并后选中目标上级机构，展示其下级列表（含合并后的机构）
    refreshDeptTree(targetParentPath || deptCurrentPath || newPath);
    persistPageState();
    return true;
  }

  function applyDeptRename(meta, newName) {
    var tree = getDeptTreeState();
    var pathParts = (meta.path || '').split('/').filter(Boolean);
    if (pathParts.length >= 2) {
      var parentParts = pathParts.slice(0, -1);
      var oldTitle = pathParts[pathParts.length - 1];
      var parent = findOrgNodeByPathParts(tree, parentParts);
      var node = parent?.children?.find(function (c) { return c.title === oldTitle; });
      if (node) node.title = newName;
      meta.path = parentParts.join('/') + '/' + newName;
    }
    meta.title = newName;
    refreshDeptTree(deptCurrentPath || meta.path || '');
    persistPageState();
  }

  function applyDeptChange(meta, vals) {
    var changeTo = (vals.changeTo || '').trim();
    if (!changeTo || changeTo.indexOf('请选择') >= 0) {
      toast('请选择变更至机构');
      return false;
    }
    if (changeTo === (meta.parent || '')) {
      toast('变更机构不能与当前所属父级机构相同');
      return false;
    }
    var tree = getDeptTreeState();
    var pathParts = (meta.path || '').split('/').filter(Boolean);
    if (pathParts.length < 2) {
      toast('根机构不可变更');
      return false;
    }
    var oldParentParts = pathParts.slice(0, -1);
    var nodeTitle = pathParts[pathParts.length - 1];
    var oldParent = findOrgNodeByPathParts(tree, oldParentParts);
    if (!oldParent || !oldParent.children) {
      toast('未找到当前机构');
      return false;
    }
    var idx = oldParent.children.findIndex(function (c) { return c.title === nodeTitle; });
    if (idx < 0) {
      toast('未找到当前机构');
      return false;
    }
    var parentMatches = findOrgNodesByTitles(tree, [changeTo]);
    if (!parentMatches.length) {
      toast('未找到目标上级机构');
      return false;
    }
    var newParent = parentMatches[0].node;
    var newParentPath = parentMatches[0].pathParts.join('/');
    if (meta.path && newParentPath.indexOf(meta.path) === 0) {
      toast('不能变更至当前机构的下级');
      return false;
    }
    var movedNode = oldParent.children.splice(idx, 1)[0];
    if (!newParent.children) newParent.children = [];
    newParent.children.push(movedNode);
    var newPath = newParentPath + '/' + nodeTitle;
    meta.parent = newParent.title || changeTo;
    meta.path = newPath;
    meta.depth = Math.max(1, newPath.split('/').length - 1);
    refreshDeptTree(deptCurrentPath || newPath);
    toast('部门变更成功');
    persistPageState();
    return true;
  }

  function deptOpsHtml(meta) {
    if (!meta) return '';
    var depth = Number(meta.depth || 0);
    if (depth <= 0) return '';
    if (depth === 1) return '<a href=\"#\" class=\"action-link\" data-action=\"add-dept-child\">维护子机构</a>';
    return '<a href=\"#\" class=\"action-link\" data-action=\"rename-dept\">修改名称</a> ' +
      '<a href=\"#\" class=\"action-link\" data-action=\"dept-change\">部门变更</a> ' +
      '<a href=\"#\" class=\"action-link\" data-action=\"add-dept-child\">维护子机构</a> ' +
      '<a href=\"#\" class=\"action-link\" data-action=\"delete\">删除</a>';
  }

  function buildDeptTreeFlatList(tree) {
    var list = [];
    if (!tree) return list;
    var root = tree.root || '西南油气田公司';
    list.push({
      title: root,
      parent: '',
      depth: 0,
      path: root,
      sort: 1,
    });
    function walk(nodes, parentTitle, depth, pathPrefix) {
      (nodes || []).forEach(function (n, index) {
        var path = (pathPrefix ? pathPrefix + '/' : '') + n.title;
        list.push({
          title: n.title,
          parent: parentTitle || '',
          depth: depth,
          path: path,
          // 同级顺序即组织树中的真实排序
          sort: index + 1,
        });
        walk(n.children || [], n.title, depth + 1, path);
      });
    }
    walk(tree.children || [], root, 1, root);
    return list;
  }

  function buildDeptNodeId(path) {
    var seed = path || '';
    var hash = 0;
    for (var i = 0; i < seed.length; i++) {
      hash = ((hash << 5) - hash) + seed.charCodeAt(i);
      hash |= 0;
    }
    var code = Math.abs(hash).toString(16).toUpperCase().padStart(8, '0');
    return 'ORG' + code;
  }

  var DEPT_SORT_EDIT_ICON = '<svg viewBox="64 64 896 896" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M904 512h-56c-4.4 0-8 3.6-8 8v320H184V184h320c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8H144c-17.7 0-32 14.3-32 32v736c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V520c0-4.4-3.6-8-8-8z"></path><path d="M355.9 534.9L354 653.8c-.1 8.9 7.1 16.2 16 16.2h.4l118-2.9c2-.1 4-.9 5.4-2.3l415.9-415c3.1-3.1 3.1-8.2 0-11.3L785.4 114.3c-1.6-1.6-3.6-2.3-5.7-2.3s-4.1.8-5.7 2.3l-415.8 415a8.3 8.3 0 00-2.3 5.6zm63.5 23.6L779.7 199l45.2 45.1-360.5 359.7-45.7 1.1.7-46.4z"></path></svg>';

  function buildDeptRowHtml(meta, hasCheck) {
    var parent = meta.parent || '';
    var sortVal = String(meta.sort || 1);
    return '<tr data-dept-path="' + escapeAttr(meta.path || '') + '" data-dept-depth="' + escapeAttr(String(meta.depth || 0)) + '">' +
      (hasCheck ? '<td class="col-check"><input type="checkbox"></td>' : '') +
      '<td>' + (meta.title || '') + '</td>' +
      '<td><span class="dept-sort-value" data-field="deptSortValue">' + escapeAttr(sortVal) + '</span> ' +
      '<a href="#" class="action-link dept-sort-edit" data-action="edit-dept-sort" aria-label="修改排序">' + DEPT_SORT_EDIT_ICON + '</a></td>' +
      '<td>' + buildDeptNodeId(meta.path || meta.title || '') + '</td>' +
      '<td>' + parent + '</td>' +
      '<td>' + deptOpsHtml(meta) + '</td>' +
      '</tr>';
  }

  function getDeptChildrenMetas(parentPath) {
    var tree = getDeptTreeState();
    var rootTitle = tree.root || '西南油气田公司';
    var parts = (parentPath || rootTitle).split('/').filter(Boolean);
    var parentDepth = parts.length - 1;
    var parentTitle = parts[parts.length - 1] || rootTitle;
    var node = findOrgNodeByPathParts(tree, parts);
    var children = (node && node.children) ? node.children : [];
    return children.map(function (c, i) {
      var childPath = parts.join('/') + '/' + c.title;
      return {
        title: c.title,
        parent: parentTitle,
        path: childPath,
        sort: deptSortOverrides[childPath] || (i + 1),
        depth: parentDepth + 1,
      };
    });
  }

  function hideDeptFooter(table) {
    var scope = table.closest('.pro_table, main');
    var footer = scope?.querySelector('.my-footer');
    if (footer) {
      footer.setAttribute('data-page', '1');
      var jump = footer.querySelector('.page-jump');
      if (jump) jump.value = '1';
      // 组织机构维护按参考：不展示底部分页与统计区
      footer.style.display = 'none';
    }
    return scope;
  }

  // 选中机构节点后，右侧表格列出其下级机构（与参考站一致）
  function renderDeptChildrenTable(parentPath) {
    var table = document.querySelector('.dept-panel .data-table');
    if (!table) return;
    var tbody = table.querySelector('tbody');
    if (!tbody) return;
    var hasCheck = tableHasRowCheck(table);
    var colCount = hasCheck ? 6 : 5;
    var metas = getDeptChildrenMetas(parentPath);
    if (!metas.length) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="' + colCount + '" style="text-align:center;color:#999;padding:24px 0">暂无数据</td></tr>';
    } else {
      tbody.innerHTML = metas.map(function (m) { return buildDeptRowHtml(m, hasCheck); }).join('');
    }
    var scope = hideDeptFooter(table);
    updateFooterTotal(scope, metas.length);
  }

  function renderDeptPanelRow(meta) {
    if (!meta) return;
    var table = document.querySelector('.dept-panel .data-table');
    if (!table) return;
    var tbody = table.querySelector('tbody');
    if (!tbody) return;
    var hasCheck = tableHasRowCheck(table);
    tbody.innerHTML = buildDeptRowHtml(meta, hasCheck);
    var scope = hideDeptFooter(table);
    updateFooterTotal(scope, 1);
  }

  // ====== 组织机构树形表格（参考站：选中节点为首行，下级缩进，行内 +/- 展开折叠） ======
  var deptTableExpanded = {};
  var deptTableRootPath = '';

  function isDeptRowExpanded(path, isRoot) {
    if (Object.prototype.hasOwnProperty.call(deptTableExpanded, path)) return deptTableExpanded[path];
    return !!isRoot;
  }

  function buildDeptTreeRowHtml(meta, hasChildren, expanded, tableDepth, hasCheck) {
    var parent = meta.parent || '';
    var sortVal = String(meta.sort || 1);
    var indent = tableDepth * 18;
    var toggle = hasChildren
      ? '<button type="button" class="dept-row-toggle' + (expanded ? ' open' : '') + '" data-action="toggle-dept-row" aria-label="展开/折叠"></button>'
      : '<span class="dept-row-toggle-spacer" aria-hidden="true"></span>';
    return '<tr data-dept-path="' + escapeAttr(meta.path || '') + '" data-dept-depth="' + escapeAttr(String(meta.depth || 0)) + '">' +
      (hasCheck ? '<td class="col-check"><input type="checkbox"></td>' : '') +
      '<td><span class="dept-name-wrap" style="padding-left:' + indent + 'px">' + toggle +
      '<span class="dept-name-text">' + (meta.title || '') + '</span></span></td>' +
      '<td><span class="dept-sort-value" data-field="deptSortValue">' + escapeAttr(sortVal) + '</span> ' +
      '<a href="#" class="action-link dept-sort-edit" data-action="edit-dept-sort" aria-label="修改排序">' + DEPT_SORT_EDIT_ICON + '</a></td>' +
      '<td>' + buildDeptNodeId(meta.path || meta.title || '') + '</td>' +
      '<td>' + parent + '</td>' +
      '<td>' + deptOpsHtml(meta) + '</td>' +
      '</tr>';
  }

  function renderDeptTreeTable(rootPath) {
    var table = document.querySelector('.dept-panel .data-table');
    if (!table) return;
    var tbody = table.querySelector('tbody');
    if (!tbody) return;
    var hasCheck = tableHasRowCheck(table);
    var colCount = hasCheck ? 6 : 5;
    var tree = getDeptTreeState();
    var rootTitle = tree.root || '西南油气田公司';
    deptTableRootPath = rootPath || rootTitle;
    var parts = deptTableRootPath.split('/').filter(Boolean);
    var rootNode = findOrgNodeByPathParts(tree, parts);
    if (!rootNode) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="' + colCount + '" style="text-align:center;color:#999;padding:24px 0">暂无数据</td></tr>';
      hideDeptFooter(table);
      return;
    }
    var rows = [];
    var count = 0;
    function walk(node, meta, tableDepth) {
      var hasChildren = !!(node.children && node.children.length);
      var expanded = isDeptRowExpanded(meta.path, tableDepth === 0);
      rows.push(buildDeptTreeRowHtml(meta, hasChildren, expanded, tableDepth, hasCheck));
      count++;
      if (hasChildren && expanded) {
        node.children.forEach(function (child, i) {
          var childPath = meta.path + '/' + child.title;
          walk(child, {
            title: child.title,
            parent: meta.title,
            path: childPath,
            depth: (meta.depth || 0) + 1,
            sort: deptSortOverrides[childPath] || (i + 1),
          }, tableDepth + 1);
        });
      }
    }
    walk(rootNode, {
      title: parts[parts.length - 1] || rootTitle,
      parent: parts.length >= 2 ? parts[parts.length - 2] : '',
      path: deptTableRootPath,
      depth: parts.length - 1,
      sort: deptSortOverrides[deptTableRootPath] || 1,
    }, 0);
    tbody.innerHTML = rows.join('');
    var scope = hideDeptFooter(table);
    updateFooterTotal(scope, count);
  }

  function deptSortEditHtml(value) {
    return '<span class="dept-sort-inline-edit">' +
      '<input class="form-input dept-sort-input" data-field="deptSortInput" value="' + escapeAttr(String(value || '1')) + '" style="width:44px;height:22px;padding:0 6px">' +
      '<a href="#" class="action-link" data-action="save-dept-sort">确定</a> ' +
      '<a href="#" class="action-link" data-action="cancel-dept-sort">取消</a>' +
      '</span>';
  }

  function getDeptRowMetaFromTr(tr) {
    if (!tr) return null;
    var table = tr.closest('.data-table');
    var offset = tableHasRowCheck(table) ? 1 : 0;
    return {
      title: (tr.children[offset]?.textContent || '').trim(),
      sort: parseInt((tr.querySelector('[data-field="deptSortValue"]')?.textContent || '1').trim(), 10) || 1,
      path: tr.getAttribute('data-dept-path') || deptCurrentPath || '',
      parent: (tr.children[offset + 3]?.textContent || '').trim(),
      depth: Number(tr.getAttribute('data-dept-depth') || 0),
    };
  }

  function initDeptTreeBinding() {
    if (currentPage() !== 'deptMain') return;
    var treeWrap = document.querySelector('.dept-tree');
    if (!treeWrap) return;
    var tree = getDeptTreeState();
    var searchBox = treeWrap.querySelector('input[placeholder="搜索"]');
    treeWrap.querySelectorAll('.tree-node-item').forEach(function (n) { n.remove(); });
    var deptMetaMap = {};
    var rootTitle = tree.root || '西南油气田公司';

    function renderDeptTreeNodeHtml(node, depth, parentTitle, parentPath, sort) {
      var title = node.title || '';
      var path = parentPath ? (parentPath + '/' + title) : title;
      var hasChildren = !!(node.children && node.children.length);
      var expanded = hasChildren && depth <= 1;
      var pad = depth === 0 ? 0 : (depth * 16);
      deptMetaMap[path] = {
        title: title,
        parent: parentTitle || '',
        path: path,
        sort: sort || 1,
        depth: depth,
      };
      var toggle = hasChildren
        ? '<button type="button" class="org-tree-toggle' + (expanded ? ' open' : '') + '" data-action="toggle-dept-tree" aria-label="展开"></button>'
        : '<span class="org-tree-toggle-spacer" aria-hidden="true"></span>';
      var childrenHtml = hasChildren
        ? '<div class="tree-node-children"' + (expanded ? '' : ' hidden') + '>' +
          node.children.map(function (child, idx) {
            return renderDeptTreeNodeHtml(child, depth + 1, title, path, idx + 1);
          }).join('') +
          '</div>'
        : '';
      return '<div class="tree-node-item" data-path="' + escapeAttr(path) + '">' +
        '<div class="tree-node' + (depth === 0 ? ' root' : '') + '"' +
        ' data-title="' + escapeAttr(title) + '"' +
        ' data-parent="' + escapeAttr(parentTitle || '') + '"' +
        ' data-sort="' + escapeAttr(String(sort || 1)) + '"' +
        ' data-path="' + escapeAttr(path) + '"' +
        ' style="padding-left:' + pad + 'px">' + toggle + '<span class="tree-node-text">' + title + '</span></div>' +
        childrenHtml + '</div>';
    }

    var treeHtml = '<div class="tree-node-item" data-path="' + escapeAttr(rootTitle) + '">' +
      '<div class="tree-node root" data-title="' + escapeAttr(rootTitle) + '"' +
      ' data-parent="" data-sort="1" data-path="' + escapeAttr(rootTitle) + '" style="padding-left:0">' +
      '<button type="button" class="org-tree-toggle open" data-action="toggle-dept-tree" aria-label="展开"></button>' +
      '<span class="tree-node-text">' + rootTitle + '</span></div>' +
      '<div class="tree-node-children">' +
      (tree.children || []).map(function (child, idx) {
        return renderDeptTreeNodeHtml(child, 1, rootTitle, rootTitle, idx + 1);
      }).join('') +
      '</div></div>';
    treeWrap.insertAdjacentHTML('beforeend', treeHtml);

    var selectedPath = '';
    if (treeWrap._deptTreeClick) {
      treeWrap.removeEventListener('click', treeWrap._deptTreeClick);
    }
    treeWrap._deptTreeClick = function (e) {
      var toggleBtn = e.target.closest('[data-action="toggle-dept-tree"]');
      if (toggleBtn) {
        e.preventDefault();
        e.stopPropagation();
        var nodeItem = toggleBtn.closest('.tree-node-item');
        var childrenWrap = nodeItem?.querySelector(':scope > .tree-node-children');
        if (childrenWrap) {
          childrenWrap.hidden = !childrenWrap.hidden;
          toggleBtn.classList.toggle('open', !childrenWrap.hidden);
        }
        return;
      }
      var node = e.target.closest('.tree-node');
      if (!node) return;
      treeWrap.querySelectorAll('.tree-node').forEach(function (n) { n.classList.remove('selected'); });
      node.classList.add('selected');
      selectedPath = node.getAttribute('data-path') || '';
      deptCurrentPath = selectedPath;
      var meta = deptMetaMap[selectedPath] || {
        title: node.getAttribute('data-title') || '',
        parent: node.getAttribute('data-parent') || '',
        path: selectedPath,
        sort: parseInt(node.getAttribute('data-sort') || '1', 10) || 1,
        depth: node.classList.contains('root') ? 0 : Math.max(1, (selectedPath.split('/').length - 1)),
      };
      deptTableExpanded = {};
      renderDeptTreeTable(selectedPath);
    };
    treeWrap.addEventListener('click', treeWrap._deptTreeClick);

    var nodeToClick = deptCurrentPath
      ? treeWrap.querySelector('.tree-node[data-path="' + deptCurrentPath.replace(/"/g, '\\"') + '"]')
      : (treeWrap.querySelector('.tree-node.root') || treeWrap.querySelector('.tree-node'));
    if (nodeToClick) nodeToClick.click();

    if (searchBox && searchBox.dataset.deptSearchBound !== '1') {
      searchBox.dataset.deptSearchBound = '1';
      searchBox.addEventListener('input', function () {
        var k = normalizeText(searchBox.value);
        treeWrap.querySelectorAll('.tree-node-item').forEach(function (item) {
          var node = item.querySelector(':scope > .tree-node');
          var show = !k || normalizeText(node?.textContent || '').indexOf(k) >= 0;
          item.style.display = show ? '' : 'none';
        });
        if (k) {
          treeWrap.querySelectorAll('.tree-node-item').forEach(function (item) {
            if (item.style.display === 'none') return;
            var p = item.parentElement;
            while (p && p !== treeWrap) {
              if (p.classList.contains('tree-node-children')) {
                p.hidden = false;
                var parentItem = p.closest('.tree-node-item');
                var parentToggle = parentItem?.querySelector(':scope > .tree-node [data-action="toggle-dept-tree"]');
                if (parentToggle) parentToggle.classList.add('open');
              }
              p = p.parentElement;
            }
          });
        }
        if (selectedPath) {
          var selectedNode = Array.from(treeWrap.querySelectorAll('.tree-node')).find(function (n) {
            return (n.getAttribute('data-path') || '') === selectedPath;
          });
          if (selectedNode && selectedNode.closest('.tree-node-item')?.style.display === 'none') {
            treeWrap.querySelectorAll('.tree-node').forEach(function (n) { n.classList.remove('selected'); });
          }
        }
      });
    }

    var panel = document.querySelector('.dept-panel');
    if (panel && panel.dataset.deptSortBound !== '1') {
      panel.dataset.deptSortBound = '1';
      panel.addEventListener('click', function (e) {
        var editLink = e.target.closest('[data-action="edit-dept-sort"]');
        if (!editLink) return;
        e.preventDefault();
        var tr = editLink.closest('tr');
        var cell = editLink.closest('td');
        var valueEl = cell?.querySelector('[data-field="deptSortValue"]');
        var currentVal = (valueEl?.textContent || '1').trim();
        if (!cell) return;
        cell.dataset.sortOld = currentVal;
        cell.innerHTML = deptSortEditHtml(currentVal);
        var input = cell.querySelector('[data-field="deptSortInput"]');
        if (input) {
          input.focus();
          input.select();
        }
      });

      panel.addEventListener('click', function (e) {
        var saveBtn = e.target.closest('[data-action="save-dept-sort"]');
        if (!saveBtn) return;
        e.preventDefault();
        var cell = saveBtn.closest('td');
        var tr = saveBtn.closest('tr');
        var input = cell?.querySelector('[data-field="deptSortInput"]');
        var n = parseInt(String(input?.value || '').trim(), 10);
        if (!Number.isFinite(n) || n <= 0) {
          toast('排序需为正整数');
          return;
        }
        if (!tr) return;
        var meta = getDeptRowMetaFromTr(tr) || {};
        meta.sort = n;
        var path = meta.path || deptCurrentPath || '';
        if (path) deptSortOverrides[path] = n;
        renderDeptTreeTable(deptTableRootPath);
        persistPageState();
      });

      panel.addEventListener('click', function (e) {
        var rowToggle = e.target.closest('[data-action="toggle-dept-row"]');
        if (!rowToggle) return;
        e.preventDefault();
        var tr = rowToggle.closest('tr');
        var path = tr?.getAttribute('data-dept-path');
        if (!path) return;
        deptTableExpanded[path] = !isDeptRowExpanded(path, path === deptTableRootPath);
        renderDeptTreeTable(deptTableRootPath);
      });

      panel.addEventListener('click', function (e) {
        var cancelBtn = e.target.closest('[data-action="cancel-dept-sort"]');
        if (!cancelBtn) return;
        e.preventDefault();
        var cell = cancelBtn.closest('td');
        var tr = cancelBtn.closest('tr');
        if (!tr) return;
        var oldVal = parseInt(cell?.dataset.sortOld || '1', 10) || 1;
        var meta = getDeptRowMetaFromTr(tr) || {};
        meta.sort = oldVal;
        renderDeptTreeTable(deptTableRootPath);
      });

      panel.addEventListener('keydown', function (e) {
        var input = e.target.closest('[data-field="deptSortInput"]');
        if (!input) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          input.closest('td')?.querySelector('[data-action="save-dept-sort"]')?.click();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          input.closest('td')?.querySelector('[data-action="cancel-dept-sort"]')?.click();
        }
      });
    }
  }

  function initDeptSearch() {
    if (currentPage() !== 'deptMain') return;
    initDeptTreeBinding();
    var deptFooter = document.querySelector('.dept-panel .my-footer');
    if (deptFooter) deptFooter.style.display = 'none';
    var tableSearch = document.querySelector('.dept-panel input[placeholder="请输入部门名称"]');
    if (tableSearch) {
      tableSearch.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          tableSearch.closest('.pro_table')?.querySelector('[data-action="search"]')?.click();
        }
      });
    }
  }

  function getFeedbackName(el) {
    var card = el.closest('.feedback-card');
    return card?.querySelector('.fb-val.name')?.textContent?.trim() || '';
  }

  function getFeedbackCount(el) {
    var card = el.closest('.feedback-card');
    var text = card?.querySelector('.fb-val.count')?.textContent?.trim() || '';
    return text.replace(/\s*>.*$/, '').trim();
  }

  function noticeDetailHtml(item) {
    return '<table class="notice-detail-table"><tbody>' +
      '<tr><th>通知类型</th><td>' + (item.getAttribute('data-notice-type-label') || '通知公告') + '</td></tr>' +
      '<tr><th>发布时间</th><td>' + (item.getAttribute('data-notice-time') || '') + '</td></tr>' +
      '<tr><th>通知内容</th><td>' + (item.getAttribute('data-notice-content') || '') + '</td></tr>' +
      '</tbody></table>';
  }

  function filterCockpitNotices(panel) {
    if (!panel) return;
    var orgTab = panel.querySelector('.notice-tab.active');
    var typeTab = panel.querySelector('.notice-subtab.active');
    var levelTab = panel.querySelector('.notice-tab-ref.active');
    var org = orgTab?.getAttribute('data-notice-org') || 'group';
    var type = typeTab?.getAttribute('data-notice-type') || 'announce';
    var level = levelTab?.getAttribute('data-notice-level');
    var items = panel.querySelectorAll('.notice-list .notice-item, .dash-notice-list .dash-notice-item');
    var visible = 0;
    items.forEach(function (item) {
      var show;
      if (level) {
        var itemLevel = item.getAttribute('data-notice-level');
        show = itemLevel === level;
      } else {
        show = item.getAttribute('data-notice-org') === org && item.getAttribute('data-notice-type') === type;
      }
      item.hidden = !show;
      if (show) visible += 1;
    });
    var more = panel.querySelector('.notice-more');
    if (more) {
      var seed = window.COCKPIT_SEED || {};
      var total = (seed.announcements || []).length;
      more.textContent = '全部通知（' + total + '）';
    }
    var list = panel.querySelector('.notice-list, .dash-notice-list');
    var empty = panel.querySelector('.notice-empty');
    if (!empty && list) {
      empty = document.createElement('div');
      empty.className = 'notice-empty empty-state';
      empty.innerHTML = '<div class="empty-icon"></div>暂无数据';
      list.appendChild(empty);
    }
    if (empty) empty.hidden = visible > 0;
  }

  function initCockpit() {
    if (currentPage() !== 'cockpit') return;

    window.CockpitUI = {
      openTableModal: function (title, columns, rows) {
        openModal(title, cockpitTableModalHtml(title, columns, rows), '', null, {
          hideFooter: true,
          size: 'wide',
          silentOk: true,
        });
      },
    };

    document.querySelectorAll('.notice-panel-ref, .notice-panel').forEach(function (panel) {
      filterCockpitNotices(panel);
    });

    document.querySelectorAll('.dash-notice-item[data-notice-id], .notice-item[data-notice-title]').forEach(function (item) {
      item.style.cursor = 'pointer';
      item.addEventListener('click', function () {
        var seed = window.COCKPIT_SEED || {};
        var id = item.getAttribute('data-notice-id');
        var notice = id
          ? (seed.announcements || []).find(function (a) { return String(a.id) === String(id); })
          : null;
        openModal(
          notice?.title || item.getAttribute('data-notice-title') || '通知详情',
          noticeDetailHtml(item),
          '',
          null,
          { hideFooter: true, size: 'wide', silentOk: true }
        );
      });
    });

    var searchInput = document.getElementById('cockpitSearchInput');
    if (searchInput) {
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleAction('cockpit-search', searchInput);
        }
      });
    }
  }

  function initTaskReturn() {
    if (currentPage() !== 'task') return;
    if (new URLSearchParams(window.location.search).get('showReturn') !== 'true') return;
    var main = document.querySelector('.layout-content');
    if (!main || main.querySelector('.cockpit-return-bar')) return;
    var bar = document.createElement('div');
    bar.className = 'cockpit-return-bar';
    bar.innerHTML = '<a href="cockpit.html" class="cockpit-return-link">← 返回业务驾驶舱</a>';
    main.insertBefore(bar, main.firstChild);
  }
  function initSystemTip() {
    var tip = document.getElementById('systemTip');
    if (!tip) return;
    tip.style.display = 'none';
    tip.setAttribute('hidden', '');
    return;
    function hideTip() {
      tip.style.display = 'none';
      tip.setAttribute('hidden', '');
    }
    if (localStorage.getItem('systemTipDismissed') === '1') {
      hideTip();
      return;
    }
    tip.addEventListener('click', function (e) {
      var btn = e.target.closest('.close, .system-tip-ft .btn');
      if (!btn) return;
      e.stopPropagation();
      if (btn.classList.contains('close') || btn.textContent.indexOf('不再') >= 0) {
        localStorage.setItem('systemTipDismissed', '1');
      }
      hideTip();
    });
  }

  function initMenu() {
    document.querySelectorAll('.ant-menu-submenu-title').forEach(function (title) {
      title.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        title.parentElement.classList.toggle('open');
      });
    });
  }

  function initTabs() {
    document.addEventListener('click', function (e) {
      var tab = e.target.closest('.todo-tab, .notice-tab, .notice-subtab, .notice-tab-ref, .page-tab');
      if (!tab) return;
      var group = tab.parentElement;
      var selector = tab.classList.contains('page-tab') ? '.page-tab'
        : tab.classList.contains('notice-subtab') ? '.notice-subtab'
        : tab.classList.contains('notice-tab-ref') ? '.notice-tab-ref'
        : tab.classList.contains('notice-tab') ? '.notice-tab' : '.todo-tab';
      group.querySelectorAll(selector).forEach(function (t) { t.classList.remove('active'); });
      tab.classList.add('active');

      var panelId = tab.getAttribute('data-panel');
      if (panelId) {
        var wrap = tab.closest('.dash-card-bd, .page-container, main') || document;
        wrap.querySelectorAll('[data-tab-panel]').forEach(function (p) {
          p.hidden = p.getAttribute('data-tab-panel') !== panelId;
        });
      }

      if (tab.classList.contains('notice-tab') || tab.classList.contains('notice-subtab') || tab.classList.contains('notice-tab-ref')) {
        var noticePanel = tab.closest('.notice-panel-ref, .notice-panel');
        if (noticePanel) filterCockpitNotices(noticePanel);
      }
    });
  }

  function initNavLinks() {
    document.querySelectorAll('[data-nav]').forEach(function (el) {
      if (el.getAttribute('href') && el.getAttribute('href') !== '#') return;
      el.addEventListener('click', function (e) {
        var nav = el.getAttribute('data-nav');
        if (nav) {
          e.preventDefault();
          go(nav);
        }
      });
    });

    document.querySelectorAll('.layout-header-action .user').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        toast('用户：唐燕（演示）');
      });
    });
  }

  function initSearchPanels() {
    document.querySelectorAll('.head-view-reset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var header = btn.closest('.header-view');
        var main = btn.closest('main');
        if (header) resetForm(header);
        resetSearchResults(main);
        toast('已重置查询条件');
      });
    });

    document.querySelectorAll('.head-view-sub').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (runHeaderSearch(btn)) toast('查询完成');
      });
    });

    document.querySelectorAll('.head-view-inp').forEach(function (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        var sub = inp.closest('.header-input-box')?.querySelector('.head-view-sub');
        if (sub) sub.click();
      });
    });

    document.querySelectorAll('.dash-search button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inp = btn.parentElement.querySelector('input');
        var q = inp ? inp.value.trim() : '';
        if (!q) {
          toast('请输入关键字进行查询');
          return;
        }
        sessionStorage.setItem('zdSearchKeyword', q);
        go('zdSearch');
      });
    });

    document.querySelectorAll('.dash-search input').forEach(function (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') inp.parentElement.querySelector('button')?.click();
      });
    });

    var kw = sessionStorage.getItem('zdSearchKeyword');
    if (kw && currentPage() === 'zdSearch') {
      var searchInp = document.querySelector('.head-view-inp');
      if (searchInp) {
        searchInp.value = kw;
        var sub = searchInp.closest('.header-input-box')?.querySelector('.head-view-sub');
        if (sub) setTimeout(function () { sub.click(); }, 0);
      }
      sessionStorage.removeItem('zdSearchKeyword');
    }
  }

  function initActions() {
    document.addEventListener('click', function (e) {
      var pickerOpenBtn = e.target.closest('.picker-open[data-action="pick-org"]');
      if (pickerOpenBtn) {
        var openInput = resolvePickerInputFromTrigger(pickerOpenBtn);
        if (openInput) {
          e.preventDefault();
          if (openPickerByKind(openInput)) return;
        }
      }

      var pickerInput = e.target.closest('.picker-input[data-picker-field]');
      if (pickerInput) {
        if (pickerInput.closest('.filter-item')?.classList.contains('is-scope-disabled')) return;
        e.preventDefault();
        if (openPickerByKind(pickerInput)) return;
        pickerTargetField = pickerInput.getAttribute('data-picker-field') || '';
        var trigger = pickerInput.parentElement?.querySelector('.picker-open[data-action="pick-org"]');
        handleAction('pick-org', trigger || pickerInput);
        return;
      }

      var detailFilePreviewBtn = e.target.closest('[data-action="detail-file-preview"]');
      if (detailFilePreviewBtn) {
        e.preventDefault();
        toast('预览：已开始处理（演示）');
        return;
      }

      var detailFileDownloadBtn = e.target.closest('[data-action="detail-file-download"]');
      if (detailFileDownloadBtn) {
        e.preventDefault();
        var fileName = detailFileDownloadBtn.closest('.detail-file-card')?.querySelector('.detail-file-name')?.textContent?.trim() || '上位制度文件';
        simulateFileDownload(fileName + '.pdf', fileName + '（演示）', 'application/pdf');
        toast('下载：已开始处理（演示）');
        return;
      }

      var regUpperLink = e.target.closest('.reg-upper-link[data-action="upper-preview"]');
      if (regUpperLink) {
        e.preventDefault();
        openRegDocumentPreview(regUpperLink, 'upper');
        return;
      }

      var regDocTitle = e.target.closest('[data-reg-list] .table-item-title');
      if (regDocTitle) {
        e.preventDefault();
        openRegDocumentPreview(regDocTitle, 'reg');
        return;
      }

      var el = e.target.closest('[data-action], .action-link, .active-btn, .div-bar[data-action]');
      if (!el) return;
      var action = el.getAttribute('data-action');
      if (!action) return;
      if (el.tagName === 'BUTTON' && el.type !== 'button') el.type = 'button';
      e.preventDefault();
      handleAction(action, el);
    });

    document.querySelectorAll('.dash-card-hd .more, .notice-more').forEach(function (el) {
      if (el.getAttribute('href') && el.getAttribute('href') !== '#') return;
      if (el.getAttribute('data-nav')) return;
      var t = el.textContent || '';
      if (t.indexOf('待办') >= 0) el.setAttribute('data-nav', 'task');
      else if (t.indexOf('征求') >= 0) el.setAttribute('data-nav', 'opinions');
      else if (t.indexOf('评价') >= 0) el.setAttribute('data-nav', 'feedback');
      else if (t.indexOf('通知') >= 0) el.setAttribute('data-nav', 'myNotice');
    });

    document.querySelectorAll('.notice-item:not([data-notice-title])').forEach(function (el) {
      el.style.cursor = 'pointer';
      el.addEventListener('click', function () { handleAction('detail', el); });
    });

    document.querySelectorAll('.fb-val.count[data-action]').forEach(function (el) {
      el.style.cursor = 'pointer';
    });

    document.querySelectorAll('.btn-qa:not([href])').forEach(function (btn) {
      btn.addEventListener('click', function () {
        go('questionsAnswers');
      });
    });
  }

  function findRegIdsForInstitution(title, docNo) {
    var ids = [];
    if (!Array.isArray(window.REG_SEARCH_DATA)) return ids;
    var strip = window.ComparisonAI ? ComparisonAI.stripBookTitle : function (t) { return String(t || '').trim(); };
    var t = strip(title);
    var n = String(docNo || '').trim();
    window.REG_SEARCH_DATA.forEach(function (r) {
      if (t && strip(r.title) === t && ids.indexOf(r.id) < 0) ids.push(r.id);
      else if (n && r.no === n && ids.indexOf(r.id) < 0) ids.push(r.id);
    });
    return ids;
  }

  function invalidateComparisonAnalysisByInstitution(title, docNo) {
    if (!window.ComparisonAI) return;
    findRegIdsForInstitution(title, docNo).forEach(function (id) {
      ComparisonAI.invalidateAnalysisForReg(id);
    });
    var state = ComparisonAI.loadComparisonAnalysisState();
    if (!state) return;
    var strip = ComparisonAI.stripBookTitle;
    var t = strip(title);
    if (t && strip(state.rightTitle) === t) ComparisonAI.clearComparisonAnalysisState();
  }

  function invalidateComparisonAnalysisByUpperTitle(upperTitle) {
    if (!window.ComparisonAI || !upperTitle) return;
    var strip = ComparisonAI.stripBookTitle;
    var target = strip(upperTitle);
    if (Array.isArray(window.REG_SEARCH_DATA)) {
      window.REG_SEARCH_DATA.forEach(function (r) {
        var uppers = parseBookTitles(r.upper);
        var hit = uppers.some(function (u) { return strip(u) === target; });
        if (hit) ComparisonAI.invalidateAnalysisForReg(r.id);
      });
    }
    var state = ComparisonAI.loadComparisonAnalysisState();
    if (state && strip(state.leftTitle) === target) ComparisonAI.clearComparisonAnalysisState();
  }

  function initComparisonAnalyzing() {
    if (currentPage() !== 'comparisonAnalyzing') return;
    var root = document.querySelector('[data-comparison-analyzing-root]');
    if (!root || !window.ComparisonAI) return;

    var params = new URLSearchParams(window.location.search);
    var regId = params.get('regId') || '';
    var raw = sessionStorage.getItem('comparison_prefill');
    var data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch (err) { data = null; }

    if (!data && regId && Array.isArray(window.REG_SEARCH_DATA)) {
      var item = window.REG_SEARCH_DATA.find(function (r) { return r.id === regId; });
      if (item) {
        var uppers = parseBookTitles(item.upper);
        if (uppers.length) {
          data = {
            regId: item.id,
            rightTitle: item.title,
            leftTitle: uppers[0],
            rightDocNo: item.no,
            rightDate: item.date,
            rightStatus: item.status,
            dept: item.dept,
            leftDocNo: '中油企〔2020〕15号',
            leftIssuer: '中国石油天然气集团有限公司',
            leftDate: '2020-06-01',
            leftFileExt: 'pdf',
            rightFileExt: 'docx',
            leftFileName: regDocFileName(uppers[0], 'pdf'),
            rightFileName: regDocFileName(item.title, 'docx'),
            leftFileUrl: '../assets/demo/comparison/parent.pdf',
            rightFileUrl: '../assets/demo/comparison/branch.docx',
          };
        }
      }
    }

    if (!data) {
      window.location.replace('zdSearch.html');
      return;
    }

    ensureComparisonReturnUrl();
    var panelData = ComparisonAI.normalizeContext(data);
    if (!panelData.regId && regId) panelData.regId = regId;

    var pairEl = root.querySelector('[data-analyzing-pair]');
    if (pairEl) {
      pairEl.innerHTML =
        '<div class="comparison-analyzing-pair-row is-parent"><span class="tag">上位制度</span><strong>' +
        escapeHtml(panelData.leftTitle) + '</strong></div>' +
        '<div class="comparison-analyzing-pair-row is-branch"><span class="tag">分公司制度</span><strong>' +
        escapeHtml(panelData.rightTitle) + '</strong></div>';
    }

    var progressEl = root.querySelector('[data-comparison-analyzing-progress]');
    var cancelFn = null;

    cancelFn = ComparisonAI.runHeadlessAnalysis({
      panelData: panelData,
      progressEl: progressEl,
      onComplete: function () {
        var q = panelData.regId ? '?regId=' + encodeURIComponent(panelData.regId) : '';
        window.location.replace('comparison.html' + q);
      },
      onCancel: function () {
        ComparisonAI.clearComparisonAnalysisState();
        window.location.href = getComparisonReturnUrl();
      },
    });

    root.addEventListener('click', function (e) {
      var cancelBtn = e.target.closest('[data-action="comparison-analyzing-cancel"]');
      if (!cancelBtn) return;
      e.preventDefault();
      if (cancelFn) cancelFn();
    });
  }

  function initComparison() {
    if (currentPage() !== 'comparison') return;
    var params = new URLSearchParams(window.location.search);
    var regId = params.get('regId');
    var prefill = sessionStorage.getItem('comparison_prefill');
    if (!regId && !prefill) {
      window.location.replace('zdSearch.html');
      return;
    }
    ensureComparisonReturnUrl();
    var root = document.querySelector('[data-comparison-root]');
    if (!root || !window.ComparisonAI) return;

    var workspace = root.querySelector('[data-comparison-workspace]');
    var progressEl = root.querySelector('[data-comparison-progress]');
    var resultEl = root.querySelector('[data-comparison-result]');
    var resultBodyEl = root.querySelector('[data-comparison-result-body]');
    var analyzeBtn = root.querySelector('[data-action="comparison-analyze"]');
    var exportBtn = root.querySelector('[data-action="comparison-export"]');
    var cancelAnalysis = null;
    var panelData = null;
    var isAnalyzed = false;

    function syncComparisonUi() {
      ComparisonAI.syncAnalyzeButton(root, analyzeBtn, { analyzed: isAnalyzed });
      ComparisonAI.syncExportButton(root, exportBtn, { analyzed: isAnalyzed });
    }

    function getComparisonRegId() {
      return regId || (panelData && panelData.regId) || '';
    }

    function tryRestoreComparisonAnalysis() {
      var state = ComparisonAI.loadComparisonAnalysisState();
      if (!state || !state.analyzed) {
        ComparisonAI.updateComparisonStatus(root, 'idle', '尚未分析');
        syncComparisonUi();
        return;
      }
      if (!ComparisonAI.shouldRestoreComparisonAnalysis(state, panelData)) {
        ComparisonAI.clearComparisonAnalysisState();
        ComparisonAI.updateComparisonStatus(root, 'stale', '制度文件已变更，请重新分析');
        isAnalyzed = false;
        syncComparisonUi();
        return;
      }
      ComparisonAI.restoreAnalysisResults({
        root: root,
        resultEl: resultEl,
        resultBodyEl: resultBodyEl,
        panelData: panelData,
      });
      isAnalyzed = true;
      ComparisonAI.updateComparisonStatus(root, 'done', '已恢复上次分析结果');
      syncComparisonUi();
    }

    function loadPanelData() {
      var raw = sessionStorage.getItem('comparison_prefill');
      var data = null;
      try { data = raw ? JSON.parse(raw) : null; } catch (err) { data = null; }
      if (!data && Array.isArray(window.REG_SEARCH_DATA)) {
        var params = new URLSearchParams(window.location.search);
        var regId = params.get('regId');
        if (regId) {
          var item = window.REG_SEARCH_DATA.find(function (r) { return r.id === regId; });
          if (item) {
            var uppers = parseBookTitles(item.upper);
            if (uppers.length) {
              data = {
                regId: item.id,
                rightTitle: item.title,
                leftTitle: uppers[0],
                rightDocNo: item.no,
                rightDate: item.date,
                rightStatus: item.status,
                dept: item.dept,
                leftDocNo: '中油企〔2020〕15号',
                leftIssuer: '中国石油天然气集团有限公司',
                leftDate: '2020-06-01',
                leftFileExt: 'pdf',
                rightFileExt: 'docx',
                leftFileName: regDocFileName(uppers[0], 'pdf'),
                rightFileName: regDocFileName(item.title, 'docx'),
                leftFileUrl: '../assets/demo/comparison/parent.pdf',
                rightFileUrl: '../assets/demo/comparison/branch.docx',
              };
            }
          }
        }
      }
      if (!data) data = ComparisonAI.DEFAULT_CONTEXT;
      if (!data.regId) data.regId = getComparisonRegId();
      panelData = ComparisonAI.normalizeContext(data);
      ComparisonAI.applyDocumentPanels(root, panelData, { analyzed: false });
      syncComparisonUi();
      return panelData;
    }

    root._onPreviewLoadChange = function () {
      syncComparisonUi();
    };

    function startComparisonAnalysis() {
      if (!panelData) panelData = loadPanelData();
      if (!ComparisonAI.arePreviewsReady(root)) {
        toast(ComparisonAI.hasPreviewError(root)
          ? '制度原件加载失败，无法发起分析'
          : '制度原件加载中，请稍候');
        return;
      }
      function run() {
        if (cancelAnalysis) cancelAnalysis();
        if (isAnalyzed) {
          ComparisonAI.clearAnalysisResults({
            root: root,
            resultEl: resultEl,
            resultBodyEl: resultBodyEl,
            panelData: panelData,
          });
          isAnalyzed = false;
          syncComparisonUi();
        }
        cancelAnalysis = ComparisonAI.runAnalysis({
          root: root,
          progressEl: progressEl,
          resultEl: resultEl,
          resultBodyEl: resultBodyEl,
          analyzeBtn: analyzeBtn,
          workspace: workspace,
          panelData: panelData,
          onComplete: function () {
            isAnalyzed = true;
            ComparisonAI.saveComparisonAnalysisState(panelData);
            syncComparisonUi();
            toast('AI 智能对比分析完成');
          },
          onCancel: function () {
            toast('已取消分析');
          },
        });
      }
      if (isAnalyzed) {
        openActionPopconfirm(analyzeBtn, '将清除当前分析结果并重新比对，是否继续？', run);
        return;
      }
      run();
    }

    root.addEventListener('click', function (e) {
      var backBtn = e.target.closest('[data-action="comparison-back"]');
      if (backBtn) {
        e.preventDefault();
        e.stopPropagation();
        window.location.href = getComparisonReturnUrl();
        return;
      }
      var dlBtn = e.target.closest('[data-action="comparison-download-file"]');
      if (dlBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (!panelData) panelData = loadPanelData();
        var side = dlBtn.getAttribute('data-side');
        var fileName = side === 'left' ? panelData.leftFileName : panelData.rightFileName;
        var mime = (side === 'left' ? panelData.leftFileExt : panelData.rightFileExt) === 'pdf'
          ? 'application/pdf' : 'application/msword';
        simulateFileDownload(fileName, '制度文件原件', mime);
        return;
      }
      var exportBtnClick = e.target.closest('[data-action="comparison-export"]');
      if (exportBtnClick) {
        e.preventDefault();
        e.stopPropagation();
        if (!isAnalyzed) {
          toast('请先完成智能对比分析');
          return;
        }
        if (!panelData) panelData = loadPanelData();
        ComparisonAI.exportAnalysisReport(panelData);
        toast('差异对比报告已开始下载');
        return;
      }
      var btn = e.target.closest('[data-action="comparison-analyze"]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      startComparisonAnalysis();
    });

    loadPanelData();
    tryRestoreComparisonAnalysis();
  }

  function initQuestionsAnswers() {
    if (currentPage() !== 'questionsAnswers') return;
    var messages = document.getElementById('qaMessages');
    var input = document.querySelector('.qa-input');
    var sendBtn = document.querySelector('[data-action="qa-send"]');
    var quickBtns = document.querySelectorAll('[data-action="qa-quick"]');
    if (!messages || !input) return;

    function appendMsg(role, text) {
      var div = document.createElement('div');
      div.className = 'qa-msg qa-msg-' + role;
      div.textContent = text;
      messages.appendChild(div);
      messages.scrollTop = messages.scrollHeight;
    }

    function streamReply(text) {
      var div = document.createElement('div');
      div.className = 'qa-msg qa-msg-bot qa-msg-streaming';
      messages.appendChild(div);
      var i = 0;
      var timer = setInterval(function () {
        div.textContent = text.slice(0, i++);
        messages.scrollTop = messages.scrollHeight;
        if (i > text.length) {
          clearInterval(timer);
          div.classList.remove('qa-msg-streaming');
        }
      }, 24);
    }

    function send() {
      var q = input.value.trim();
      if (!q) { toast('请输入问题'); return; }
      appendMsg('user', q);
      input.value = '';
      setTimeout(function () {
        streamReply('根据制度知识库检索，与您的问题「' + q + '」相关的制度包括：《财务管理办法》《差旅费报销细则》等。以上为静态演示回复，正式环境将对接知识问答 API 流式返回。');
      }, 350);
    }

    if (sendBtn) sendBtn.addEventListener('click', send);
    quickBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = btn.getAttribute('data-question') || '';
        input.value = q;
        send();
      });
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    });
  }

  function initCheckAllLegacyModal() {
    document.querySelectorAll('.btn-qa:not([href])').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openModal('制度知识问答', '<div class="detail-list"><p>请输入您要咨询的制度问题：</p></div>' + formFields([
          { label: '问题', type: 'textarea', placeholder: '例如：差旅费报销标准是什么？' },
        ]), '<button type="button" class="btn">取消</button><button type="button" class="btn btn-primary app-modal-ok">提问</button>');
      });
    });
  }

  function initCheckAll_unused() {
    document.querySelectorAll('.head-view').forEach(function (root) {
      if (root.closest('[data-reg-list]')) return;
      var master = root.querySelector('#checkAll, .head-view-left input[type="checkbox"], .left input[type="checkbox"]');
      var countEl = root.querySelector('.selected-count, .keys-span');
      if (!master) return;
      var rows = root.closest('.content-view')?.querySelectorAll('.reg-row .chk input[type="checkbox"]') || [];
      function updateCount() {
        var n = Array.from(rows).filter(function (c) { return c.checked; }).length;
        if (countEl) countEl.textContent = '已选 ' + n;
        master.checked = n > 0 && n === rows.length;
        master.indeterminate = n > 0 && n < rows.length;
      }
      master.addEventListener('change', function () {
        rows.forEach(function (cb) { cb.checked = master.checked; });
        updateCount();
      });
      rows.forEach(function (cb) { cb.addEventListener('change', updateCount); });
    });
  }

  function initTableCheckAll() {
    document.querySelectorAll('.data-table').forEach(function (table) {
      if (table.dataset.checkAllBound) return;
      table.dataset.checkAllBound = '1';
      var scope = table.closest('.pro_table, .content-view, main') || document;
      var master = table.querySelector('thead .col-check input[type="checkbox"]');

      function syncToolbar() {
        updateMaintainToolbarState(scope);
      }

      if (master) {
        master.addEventListener('change', function () {
          table.querySelectorAll('tbody .col-check input[type="checkbox"]').forEach(function (cb) {
            cb.checked = master.checked;
          });
          master.indeterminate = false;
          syncToolbar();
        });
      }

      table.addEventListener('change', function (e) {
        if (!e.target.matches('tbody .col-check input[type="checkbox"]')) return;
        if (master) {
          var rows = table.querySelectorAll('tbody .col-check input[type="checkbox"]');
          var checked = Array.from(rows).filter(function (cb) { return cb.checked; }).length;
          master.checked = checked > 0 && checked === rows.length;
          master.indeterminate = checked > 0 && checked < rows.length;
        }
        syncToolbar();
      });
      syncToolbar();
    });
  }

  function initPagination() {
    document.querySelectorAll('.my-footer').forEach(function (footer) {
      if (footer.dataset.paginationBound) return;
      footer.dataset.paginationBound = '1';

      var scope = footer.closest('.pro_table, .content-view, main');
      var table = scope?.querySelector('.data-table');
      var regRows = getRegRows(scope || footer.closest('main'));
      if (table) ensurePageMeta(footer, table);
      else if (regRows.length) ensurePageMeta(footer, null, regRows);

      footer.addEventListener('click', function (e) {
        var prevBtn = e.target.closest('[data-action="page-prev"]');
        var nextBtn = e.target.closest('[data-action="page-next"]');
        var num = e.target.closest('.page-num');
        if (prevBtn) {
          e.preventDefault();
          if (prevBtn.closest('.ant-pagination-prev')?.classList.contains('is-disabled')) return;
          var p = parseInt(footer.getAttribute('data-page') || '1', 10);
          footer.setAttribute('data-page', String(Math.max(1, p - 1)));
          applyFooterPagination(footer);
          return;
        }
        if (nextBtn) {
          e.preventDefault();
          if (nextBtn.closest('.ant-pagination-next')?.classList.contains('is-disabled')) return;
          var p2 = parseInt(footer.getAttribute('data-page') || '1', 10);
          var pageSize = parseInt(footer.getAttribute('data-page-size') || '30', 10);
          var candidateCount = footer.closest('[data-reg-list]') && isRegDataListMode()
            ? (regDataStore.isFiltered ? regDataStore.filtered.length : parseInt(footer.getAttribute('data-display-total') || String(regDataStore.all.length), 10))
            : (table ? getListCandidates(footer, table, []).length : getRegRows(scope || footer.closest('main')).length);
          var paginationTotal = getFooterPaginationTotal(footer, candidateCount);
          var totalPages = Math.max(1, Math.ceil(paginationTotal / pageSize));
          footer.setAttribute('data-page', String(Math.min(totalPages, p2 + 1)));
          applyFooterPagination(footer);
          return;
        }
        if (num) {
          footer.setAttribute('data-page', String(parseInt(num.getAttribute('data-page') || '1', 10)));
          applyFooterPagination(footer);
        }
      });

      footer.addEventListener('change', function (e) {
        if (!e.target.matches('.page-size')) return;
        footer.setAttribute('data-page-size', String(parseInt(e.target.value, 10)));
        footer.setAttribute('data-page', '1');
        applyFooterPagination(footer);
      });

      footer.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || !e.target.matches('.page-jump')) return;
        e.preventDefault();
        var pageSize = parseInt(footer.getAttribute('data-page-size') || '30', 10);
        var candidateCount = footer.closest('[data-reg-list]') && isRegDataListMode()
          ? (regDataStore.isFiltered ? regDataStore.filtered.length : parseInt(footer.getAttribute('data-display-total') || String(regDataStore.all.length), 10))
          : (table ? getListCandidates(footer, table, []).length : getRegRows(scope || footer.closest('main')).length);
        var paginationTotal = getFooterPaginationTotal(footer, candidateCount);
        var totalPages = Math.max(1, Math.ceil(paginationTotal / pageSize));
        var p = Math.min(totalPages, Math.max(1, parseInt(e.target.value, 10) || 1));
        footer.setAttribute('data-page', String(p));
        applyFooterPagination(footer);
      });

      applyFooterPagination(footer);
    });
  }

  function initTree() {
    // deptMain 的组织树交互由 initDeptTreeBinding 统一处理
    if (currentPage() !== 'deptMain') return;
  }

  var CAPABILITY_PLATE_ORDER = ['战略管理', '核心业务', '管理支持', '党建业务'];
  var CAP_EDIT_ICON = '<svg viewBox="64 64 896 896" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M257.7 752c2 0 4-.2 6-.5L431.9 722c2-.4 3.9-1.3 5.3-2.8l423.9-423.9a9.96 9.96 0 000-14.1L694.9 114.9c-1.9-1.9-4.4-2.9-7.1-2.9s-5.2 1-7.1 2.9L256.8 538.8c-1.5 1.5-2.4 3.3-2.8 5.3l-29.5 168.2a33.5 33.5 0 009.4 29.8c6.6 6.4 14.9 9.9 23.8 9.9z"/></svg>';
  var CAP_ADD_ICON = '<svg viewBox="64 64 896 896" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M482 152h60q8 0 8 8v704q0 8-8 8h-60q-8 0-8-8V160q0-8 8-8z"/><path d="M176 474h672q8 0 8 8v60q0 8-8 8H160q-8 0-8-8v-60q0-8 8-8z"/></svg>';
  var capabilityTreeState = null;

  function buildCapabilityNodes() {
    var byPlate = (typeof window !== 'undefined' && window.BIZ_RESOURCE_BY_PLATE) ? window.BIZ_RESOURCE_BY_PLATE : {};
    var nodes = [];
    function walk(children, level, parentId, plate) {
      (children || []).forEach(function (child) {
        var id = 'n:' + plate + ':' + child.title;
        var hasChildren = !!(child.children && child.children.length);
        nodes.push({
          id: id,
          title: child.title,
          level: level,
          parentId: parentId,
          hasChildren: hasChildren,
          plate: plate,
        });
        if (hasChildren) walk(child.children, level + 1, id, plate);
      });
    }
    CAPABILITY_PLATE_ORDER.forEach(function (plate) {
      var plateId = 'p:' + plate;
      var children = byPlate[plate] || [];
      nodes.push({
        id: plateId,
        title: plate,
        level: 0,
        parentId: null,
        hasChildren: children.length > 0,
        plate: plate,
      });
      walk(children, 1, plateId, plate);
    });
    return nodes;
  }

  function getCapabilityPosition(node) {
    if (node.position) return node.position;
    if (node.plate === '党建业务' && node.level === 0) return '制度';
    return '制度、流程';
  }

  function addCapabilityTreeNode(parentTr, name, meta) {
    var table = document.querySelector('[data-capability-tree]');
    if (!table) return;
    if (!capabilityTreeState) {
      capabilityTreeState = {
        nodes: buildCapabilityNodes(),
        expanded: { 'p:战略管理': true },
        keyword: '',
        status: '有效',
      };
    }
    meta = meta || {};
    if (!parentTr) {
      var plateId = 'p:' + name;
      if (capabilityTreeState.nodes.some(function (n) { return n.id === plateId; })) {
        plateId = 'p:' + name + ':' + Date.now();
      }
      capabilityTreeState.nodes.push({
        id: plateId,
        title: name,
        level: 0,
        parentId: null,
        hasChildren: false,
        plate: name,
        position: meta.position || '制度、流程',
        enabled: meta.enabled !== false,
      });
    } else {
      var parentId = parentTr.getAttribute('data-cap-id');
      if (!parentId) return;
      var parentNode = capabilityTreeState.nodes.find(function (n) { return n.id === parentId; });
      if (!parentNode) return;
      var childId = 'n:' + parentNode.plate + ':' + name;
      if (capabilityTreeState.nodes.some(function (n) { return n.id === childId; })) {
        childId = childId + ':' + Date.now();
      }
      capabilityTreeState.nodes.push({
        id: childId,
        title: name,
        level: parentNode.level + 1,
        parentId: parentId,
        hasChildren: false,
        plate: parentNode.plate,
        enabled: true,
      });
      parentNode.hasChildren = true;
      capabilityTreeState.expanded[parentId] = true;
    }
    renderCapabilityTable(table, capabilityTreeState);
    persistPageState();
  }

  function capabilitySwitchHtml(checked) {
    return '<button type="button" class="cap-switch' + (checked ? ' is-checked' : '') + '" role="switch" aria-checked="' + (checked ? 'true' : 'false') + '"><span class="cap-switch-handle"></span></button>';
  }

  function capabilityOpsHtml() {
    return '<span class="cap-ops">' +
      '<a href="#" class="cap-action" data-action="edit">' + CAP_EDIT_ICON + '<span>修改</span></a>' +
      '<a href="#" class="cap-action" data-action="add-child">' + CAP_ADD_ICON + '<span>新增</span></a>' +
      '</span>';
  }

  function capabilityNameCell(node, expanded) {
    var indent = node.level * 15;
    var toggle = node.hasChildren
      ? '<button type="button" class="cap-expand' + (expanded ? ' open' : ' collapsed') + '" data-cap-toggle aria-label="' + (expanded ? '关闭行' : '展开行') + '"></button>'
      : '<span class="cap-expand-spacer" aria-hidden="true"></span>';
    return '<div class="cap-name-wrap">' +
      '<span class="cap-indent" style="padding-left:' + indent + 'px"></span>' +
      toggle +
      '<span class="cap-name-text" title="' + escapeAttr(node.title) + '">' + node.title + '</span>' +
      '</div>';
  }

  function capabilityNodeVisible(node, nodes, nodesById, expanded, keyword) {
    if (!keyword) {
      if (!node.parentId) return true;
      var parent = nodesById[node.parentId];
      while (parent) {
        if (!expanded[parent.id]) return false;
        parent = parent.parentId ? nodesById[parent.parentId] : null;
      }
      return true;
    }
    return nodes.some(function (match) {
      if (match.title.indexOf(keyword) < 0) return false;
      var cur = match;
      while (cur) {
        if (cur.id === node.id) return true;
        cur = cur.parentId ? nodesById[cur.parentId] : null;
      }
      return false;
    });
  }

  function renderCapabilityTable(table, state) {
    if (!table || !state) return;
    var tbody = table.querySelector('tbody');
    if (!tbody) return;
    var keyword = normalizeText(state.keyword || '');
    var status = state.status || '有效';
    var nodes = state.nodes || [];
    var nodesById = {};
    nodes.forEach(function (n) { nodesById[n.id] = n; });
    if (keyword) {
      nodes.forEach(function (node) {
        if (!node.hasChildren) return;
        var hasMatch = nodes.some(function (other) {
          if (other.title.indexOf(keyword) < 0) return false;
          var cur = other;
          while (cur) {
            if (cur.id === node.id) return true;
            cur = cur.parentId ? nodesById[cur.parentId] : null;
          }
          return false;
        });
        if (hasMatch) state.expanded[node.id] = true;
      });
    }
    var rows = nodes.filter(function (node) {
      if (status !== '有效') return false;
      return capabilityNodeVisible(node, nodes, nodesById, state.expanded, keyword);
    });
    tbody.innerHTML = rows.map(function (node) {
      var expanded = !!state.expanded[node.id];
      var enabled = node.enabled !== false;
      return '<tr data-cap-id="' + escapeAttr(node.id) + '" data-enabled="' + (enabled ? '1' : '0') + '">' +
        '<td class="col-check"><input type="checkbox"></td>' +
        '<td class="col-name">' + capabilityNameCell(node, expanded) + '</td>' +
        '<td class="col-status"><span class="cap-status-valid">有效</span></td>' +
        '<td class="col-switch">' + capabilitySwitchHtml(enabled) + '</td>' +
        '<td class="col-position">' + getCapabilityPosition(node) + '</td>' +
        '<td class="col-ops">' + capabilityOpsHtml() + '</td>' +
        '</tr>';
    }).join('');
  }

  function initCapabilityTable() {
    if (currentPage() !== 'capability') return;
    var table = document.querySelector('[data-capability-tree]');
    if (!table) return;
    var proTable = table.closest('.pro_table');
    if (!capabilityTreeState) {
      capabilityTreeState = {
        nodes: buildCapabilityNodes(),
        expanded: { 'p:战略管理': true },
        keyword: '',
        status: '有效',
      };
    }
    renderCapabilityTable(table, capabilityTreeState);

    if (table.dataset.capabilityBound) return;
    table.dataset.capabilityBound = '1';

    if (proTable) {
      var nameInput = proTable.querySelector('.cap-filter-name');
      var statusSelect = proTable.querySelector('.cap-filter-status');
      proTable.addEventListener('click', function (e) {
        var actionEl = e.target.closest('[data-action]');
        if (!actionEl) return;
        var action = actionEl.getAttribute('data-action');
        if (action === 'search') {
          capabilityTreeState.keyword = nameInput ? nameInput.value.trim() : '';
          capabilityTreeState.status = statusSelect ? statusSelect.value : '有效';
          renderCapabilityTable(table, capabilityTreeState);
        }
        if (action === 'reset') {
          if (nameInput) nameInput.value = '';
          if (statusSelect) statusSelect.value = '有效';
          capabilityTreeState.keyword = '';
          capabilityTreeState.status = '有效';
          capabilityTreeState.expanded = { 'p:战略管理': true };
          renderCapabilityTable(table, capabilityTreeState);
        }
        if (action === 'back') {
          e.preventDefault();
          window.location.href = 'institutional.html';
        }
      });
    }

    table.addEventListener('click', function (e) {
      var toggle = e.target.closest('[data-cap-toggle]');
      if (toggle) {
        e.preventDefault();
        e.stopPropagation();
        var tr = toggle.closest('tr');
        var id = tr && tr.getAttribute('data-cap-id');
        if (!id) return;
        capabilityTreeState.expanded[id] = !capabilityTreeState.expanded[id];
        renderCapabilityTable(table, capabilityTreeState);
        return;
      }
      var sw = e.target.closest('.cap-switch');
      if (sw) {
        e.preventDefault();
        e.stopPropagation();
        var on = sw.classList.toggle('is-checked');
        sw.setAttribute('aria-checked', on ? 'true' : 'false');
        var row = sw.closest('tr');
        if (row) row.setAttribute('data-enabled', on ? '1' : '0');
      }
    });
  }

  function isPlaceholderOption(opt) {
    if (!opt) return true;
    return /请选择/.test(opt.textContent || '');
  }

  function shouldPortalDropdown(wrap) {
    return !!(wrap && wrap.closest('.app-modal'));
  }

  function positionPortalDropdown(panel, anchorEl, options) {
    options = options || {};
    if (!panel || !anchorEl) return;
    var rect = anchorEl.getBoundingClientRect();
    var gap = options.gap || 4;
    var maxHeight = options.maxHeight || 280;
    var spaceBelow = window.innerHeight - rect.bottom - gap;
    var spaceAbove = rect.top - gap;
    var openUp = spaceBelow < 140 && spaceAbove > spaceBelow;
    panel.style.position = 'fixed';
    panel.style.left = rect.left + 'px';
    panel.style.width = Math.max(rect.width, options.minWidth || 0) + 'px';
    panel.style.right = 'auto';
    panel.style.zIndex = String(options.zIndex || 3200);
    if (openUp) {
      panel.style.top = 'auto';
      panel.style.bottom = (window.innerHeight - rect.top + gap) + 'px';
      panel.style.maxHeight = Math.min(maxHeight, spaceAbove) + 'px';
    } else {
      panel.style.bottom = 'auto';
      panel.style.top = (rect.bottom + gap) + 'px';
      panel.style.maxHeight = Math.min(maxHeight, spaceBelow) + 'px';
    }
  }

  function portalDropdownPanel(panel, anchorEl, wrap, options) {
    if (!panel || !anchorEl) return;
    panel._portalWrap = wrap || null;
    if (!panel.classList.contains('is-portal-dropdown')) {
      document.body.appendChild(panel);
      panel.classList.add('is-portal-dropdown');
    }
    positionPortalDropdown(panel, anchorEl, options);
  }

  function repositionOpenPortalDropdowns() {
    document.querySelectorAll('.is-portal-dropdown:not([hidden]):not(.is-closed)').forEach(function (panel) {
      var wrap = panel._portalWrap;
      if (!wrap) return;
      var anchor = wrap.querySelector('.custom-select-trigger') || wrap.querySelector('.biz-tree-select-control');
      if (!anchor) return;
      var maxHeight = panel.classList.contains('biz-tree-select-dropdown') ? 320 : 280;
      positionPortalDropdown(panel, anchor, { maxHeight: maxHeight });
    });
  }

  function bindPortalDropdownReposition() {
    if (window._portalDropdownRepositionBound) return;
    window._portalDropdownRepositionBound = true;
    window.addEventListener('scroll', repositionOpenPortalDropdowns, true);
    window.addEventListener('resize', repositionOpenPortalDropdowns);
  }

  function updateDropdownScrollLock() {
    var anyOpen = !!document.querySelector('.biz-tree-select.open, .custom-select.open');
    document.body.classList.toggle('is-portal-dropdown-open', anyOpen);
    var modal = document.getElementById('appModal');
    if (modal) modal.classList.toggle('is-portal-dropdown-open', anyOpen && !modal.hidden);
  }

  function closeAllCustomSelectDropdowns() {
    document.querySelectorAll('.custom-select-dropdown').forEach(function (dropdown) {
      dropdown.hidden = true;
      if (dropdown._portalWrap) dropdown._portalWrap.classList.remove('open');
    });
    document.querySelectorAll('.custom-select').forEach(function (el) {
      el.classList.remove('open');
    });
    updateDropdownScrollLock();
  }

  function syncSelectValueClass(select) {
    var opt = select.options[select.selectedIndex];
    var placeholder = isPlaceholderOption(opt);
    select.classList.toggle('has-value', !placeholder);
    var wrap = select.closest('.custom-select');
    if (wrap) wrap.classList.toggle('has-value', !placeholder);
  }

  function enhanceCustomSelect(select, extraClass) {
    if (!select || select.dataset.customized === '1') return;
    select.dataset.customized = '1';

    var wrap = document.createElement('div');
    wrap.className = 'custom-select';
    if (select.classList.contains('filter-select')) wrap.classList.add('is-filter');
    if (select.classList.contains('head-view-sel')) wrap.classList.add('is-head-view-sel');
    if (extraClass) wrap.classList.add(extraClass);
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    select.classList.add('custom-select-native');

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'custom-select-trigger';

    var panel = document.createElement('div');
    panel.className = 'custom-select-dropdown';
    panel.hidden = true;

    function buildOptions() {
      panel.innerHTML = '';
      Array.from(select.options).forEach(function (opt, index) {
        var item = document.createElement('div');
        item.className = 'custom-select-option';
        item.dataset.index = String(index);
        item.textContent = opt.textContent;
        if (index === select.selectedIndex) item.classList.add('selected');
        if (isPlaceholderOption(opt)) item.classList.add('is-placeholder');
        item.addEventListener('click', function (e) {
          e.stopPropagation();
          select.selectedIndex = index;
          syncSelectValueClass(select);
          refreshCustomSelectUI(select);
          panel.hidden = true;
          wrap.classList.remove('open');
          select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        panel.appendChild(item);
      });
    }

    function updateTrigger() {
      var opt = select.options[select.selectedIndex];
      trigger.textContent = opt ? opt.textContent : '';
      var placeholder = isPlaceholderOption(opt);
      trigger.classList.toggle('is-placeholder', placeholder);
      panel.querySelectorAll('.custom-select-option').forEach(function (item) {
        item.classList.toggle('selected', parseInt(item.dataset.index, 10) === select.selectedIndex);
      });
    }

    trigger.addEventListener('click', function (e) {
      if (trigger.disabled) return;
      e.stopPropagation();
      var open = panel.hidden;
      closeAllCustomSelectDropdowns();
      if (open) {
        if (shouldPortalDropdown(wrap)) {
          portalDropdownPanel(panel, trigger, wrap, { maxHeight: 256, zIndex: 3200 });
        }
        panel.hidden = false;
        wrap.classList.add('open');
        updateDropdownScrollLock();
      }
    });

    panel.addEventListener('click', function (e) {
      e.stopPropagation();
    });

    select.addEventListener('change', function () {
      syncSelectValueClass(select);
      refreshCustomSelectUI(select);
      updateTrigger();
    });

    wrap.appendChild(trigger);
    wrap.appendChild(panel);
    wrap._customSelectPanel = panel;
    bindPortalDropdownReposition();
    buildOptions();
    syncSelectValueClass(select);
    updateTrigger();
  }

  function initCustomSelects() {
    document.querySelectorAll(
      '.header-view .filter-select, .header-view .head-view-sel, ' +
      '.pro_table .title .form-select, .pro_table .tool .form-select, ' +
      '.form-page .form-select, .dept-panel .form-select, .modal-body .form-select'
    ).forEach(function (select) {
      enhanceCustomSelect(select);
    });

    document.addEventListener('click', function () {
      closeAllCustomSelectDropdowns();
      closeBizResourceTreeDropdowns();
      document.querySelectorAll('.cap-pos-dropdown').forEach(function (panel) {
        panel.hidden = true;
        var control = panel.closest('[data-cap-pos-select]')?.querySelector('.cap-pos-control');
        if (control) control.setAttribute('aria-expanded', 'false');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSystemTip();
    initMenu();
    initTabs();
    restorePageState();
    initNavLinks();
    initSearchPanels();
    initScopeCheckboxes();
    initActions();
    initCockpit();
    initTaskReturn();
    initRowClicks();
    initDeptSearch();
    initVirtualTables();
    initRegDataList();
    initTableCheckAll();
    initPagination();
    initTree();
    initCapabilityTable();
    initCustomSelects();
    initQuestionsAnswers();
    initComparisonAnalyzing();
    initComparison();
    initFlowAnalysisPublish();
    initMyNoticePage();
    if (window.DateRangePicker) DateRangePicker.init();
  });
})();
