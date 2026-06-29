(function () {
  'use strict';

  if (document.body.dataset.page !== 'cockpit') return;

  var CHART_DATA = {
    company: {
      categories: ['办公室', '发展计划部', '财务部', '人力资源部', '生产运行部', '质量健康部', '科技信息部', '企管法规部', '审计部', '纪委办公室', '党委宣传部', '群团工作部', '开发管理部', '技术研究部', '工程技术部', '基建工程部', '营销部', '物资设备部', '市场开发部', '计划财务部', '造价中心', '综合部'],
      data: [40, 17, 56, 25, 50, 15, 25, 12, 22, 10, 20, 62, 10, 18, 17, 8, 15, 10, 5, 2, 5, 2],
    },
    unit: {
      categories: ['某某公司A...', '某某公司B...', '某某公司C...', '某某公司D...', '某某公司E...', '某某公司F...', '某某公司G', '某某公司H', '某某公司I...', '某某公司J...', '某某公司K', '某某公司L...', '某某公司M', '某某公司N...', '某某公司O...', '某某公司P', '某某公司Q', '某某公司R', '某某公司S', '某某公司T...', '某某公司U', '某某公司V...', '某某公司W...', '某某公司X', '某某公司Y...', '某某公司Z', '某某公司AA...', '某某公司AB', '某某公司AC...', '某某公司AD...', '某某公司AE...'],
      data: [19, 11, 7, 18, 10, 11, 10, 15, 7, 9, 4, 7, 6, 6, 1, 5, 12, 5, 5, 7, 7, 4, 4, 20, 4, 4, 3, 10, 3, 3, 2],
    },
    subsidiary: {
      categories: ['子公司A...', '子公司B...', '子公司C...', '子公司D...', '子公司E...', '子公司F...', '子公司G...', '子公司H...', '子公司I...', '子公司J...', '子公司K...'],
      data: [0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0],
    },
  };

  var UNIT_DRILL_DOWN = {
    '某某公司A...': { name: '某某公司A', depts: ['销售部', '行政事务', '生产运行部', '开发科技管理部', '信息科技安全', '质量健康安全', '规划计划部', '财务部', '企管法规', '金融部', '人力资源部', '党群工作部', '纪委办公室', '基层单位A', '基层单位B', '基层单位C', '特定', '外协', '办公室', '联合单位', '分公司D', '基建工程部', '物资设备部', '直属单位', '基层单位D'], data: [0, 0, 1, 5, 0, 1, 1, 1, 0, 1, 7, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1] },
    '某某公司B...': { name: '某某公司B', depts: ['办公室', '安全环保', '生产运行', '开发技术', '财务部', '人力资源', '党群工作', '纪检监察'], data: [1, 2, 1, 3, 1, 1, 1, 1] },
    '某某公司C...': { name: '某某公司C', depts: ['办公室', '安全环保', '生产运行', '开发技术', '财务部', '人力资源', '党群工作'], data: [1, 1, 1, 2, 1, 0, 1] },
    '某某公司D...': { name: '某某公司D', depts: ['办公室', '安全环保', '生产运行', '开发技术', '财务部', '人力资源', '党群工作', '基建工程'], data: [2, 3, 2, 4, 2, 2, 1, 2] },
    '某某公司E...': { name: '某某公司E', depts: ['办公室', '安全环保', '生产运行', '开发技术', '财务部', '人力资源', '党群工作'], data: [1, 2, 1, 2, 1, 2, 1] },
    '某某公司F...': { name: '某某公司F', depts: ['办公室', '安全环保', '生产运行', '开发技术', '财务部', '人力资源', '党群工作', '纪检监察'], data: [1, 2, 1, 3, 1, 1, 1, 1] },
    '某某公司G': { name: '某某公司G', depts: ['办公室', '安全环保', '生产调度', '技术管理', '财务部', '人力资源', '党群工作'], data: [1, 2, 2, 2, 1, 1, 1] },
    '某某公司H': { name: '某某公司H', depts: ['办公室', '安全环保', '生产运行', '技术质量', '财务部', '人力资源', '党群工作', '设备管理'], data: [2, 3, 2, 3, 2, 1, 1, 1] },
    '某某公司X': { name: '某某公司X', depts: ['办公室', '采购管理', '仓储配送', '质量检验', '财务部', '人力资源', '党群工作', '信息中心', '计划合同', '基层单位'], data: [2, 4, 3, 2, 2, 2, 1, 1, 2, 1] },
  };

  var DONUT_DRILL_DATA = {
    '行政制度': { categories: ['办公室', '发展计划部', '财务部', '人力资源部', '生产运行部', '质量健康部', '科技信息部', '企管法规部', '审计部', '纪委办公室', '党委宣传部', '群团工作部', '开发管理部', '技术研究部', '工程技术部', '基建工程部', '营销部', '物资设备部', '市场开发部', '计划财务部', '造价中心', '综合部'], data: [40, 17, 24, 56, 25, 50, 15, 25, 12, 22, 15, 10, 60, 30, 10, 20, 15, 8, 15, 5, 5, 2] },
    '党建制度': { categories: ['办公室', '党委组织部', '党委宣传部', '纪委办公室', '群团工作部', '人力资源部'], data: [15, 30, 25, 20, 17, 10] },
    '一般': { categories: ['办公室', '发展计划部', '财务部', '人力资源部', '质量健康部', '科技信息部', '企管法规部', '开发管理部', '工程技术部', '基建工程部'], data: [20, 10, 15, 30, 25, 8, 12, 35, 8, 10] },
    '重要': { categories: ['办公室', '财务部', '人力资源部', '质量健康部', '科技信息部', '开发管理部', '基建工程部', '营销部'], data: [12, 8, 15, 18, 6, 20, 10, 5] },
    '重大': { categories: ['质量健康部', '开发管理部', '生产运行部', '科技信息部', '基建工程部'], data: [15, 20, 12, 8, 6] },
    '战略管理': { categories: ['发展计划部', '开发管理部', '科技信息部', '企管法规部', '办公室'], data: [30, 35, 25, 18, 12] },
    '核心业务': { categories: ['开发管理部', '生产运行部', '工程技术部', '基建工程部', '物资设备部', '营销部', '技术研究部'], data: [45, 30, 20, 25, 15, 20, 25] },
    '管理支持': { categories: ['办公室', '财务部', '人力资源部', '审计部', '企管法规部', '科技信息部'], data: [25, 20, 30, 12, 15, 8] },
    '党建业务': { categories: ['党委组织部', '党委宣传部', '纪委办公室', '群团工作部', '办公室'], data: [15, 12, 10, 12, 8] },
  };

  var PROCESS_DRILL_DATA = {
    '一般': { categories: ['办公室', '发展计划部', '财务部', '人力资源部', '生产运行部', '质量健康部', '科技信息部', '企管法规部', '开发管理部', '工程技术部', '基建工程部', '营销部', '物资设备部'], data: [35, 15, 20, 45, 22, 40, 12, 20, 50, 8, 18, 12, 6] },
    '重要': { categories: ['办公室', '质量健康部', '开发管理部', '生产运行部', '科技信息部', '基建工程部', '财务部', '人力资源部'], data: [5, 10, 12, 3, 3, 2, 4, 10] },
  };

  var REG_COLUMNS = ['制度名称', '制度文号', '制度分类', '上位制度', '业务流程', '业务板块', '制度性质', '归口单位', '归口部门', '公开类型', '发布时间', '状态'];
  var RULE_COLUMNS = ['细则名称', '细则文号', '归口单位', '归口部门', '制度分类', '隶属制度', '流程名称', '公开类型', '发布时间', '状态'];

  var charts = {};
  var currentChartType = 'company';
  var isDrilledDown = false;
  var drilledUnit = '';
  var donutDrillChart = null;
  var processDrillChart = null;

  function kpiKey(type) {
    if (type === 'branch') return 'company';
    if (type === 'corp') return 'subsidiary';
    return type;
  }

  function barOption(categories, data, color) {
    return {
      color: [color || '#5ab1ef'],
      tooltip: {
        trigger: 'axis',
        formatter: function (params) {
          var p = params[0];
          return '数量<br/>' + p.marker + ' ' + p.name + '　' + p.value;
        },
      },
      grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: { fontSize: 9, rotate: 45, interval: 0, color: '#98A4BF' },
        axisLine: { lineStyle: { color: '#E9EEF5' } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        name: '数量',
        nameTextStyle: { color: '#98A4BF', fontSize: 10 },
        minInterval: 1,
        axisLabel: { color: '#98A4BF', fontSize: 10 },
        splitLine: { lineStyle: { color: '#E9EEF5' } },
        axisLine: { show: false },
      },
      series: [{
        name: '数量',
        type: 'bar',
        data: data,
        barWidth: '50%',
        itemStyle: { borderRadius: [2, 2, 0, 0] },
      }],
    };
  }

  function donutTooltip() {
    return {
      trigger: 'item',
      formatter: function (params) {
        return '<div style="font-size:12px;"><b>' + params.seriesName + '</b><br/>' +
          params.marker + ' ' + params.name + '：' + params.value + '件<br/>占比：' + params.percent + '%</div>';
      },
    };
  }

  function donutOption(title, subtext, seriesName, data) {
    return {
      tooltip: donutTooltip(),
      title: {
        text: title,
        subtext: subtext,
        left: 'center',
        top: '35%',
        textStyle: { fontSize: 16, fontWeight: 'bold', color: '#1F283B' },
        subtextStyle: { fontSize: 10, color: '#999' },
      },
      legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 10 } },
      color: ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1'],
      series: [{
        name: seriesName,
        type: 'pie',
        radius: ['45%', '65%'],
        center: ['50%', '45%'],
        label: { show: false },
        data: data,
      }],
    };
  }

  function setActiveKpi(type) {
    currentChartType = type;
    document.querySelectorAll('.stats-item[data-kpi]').forEach(function (el) {
      var active = el.getAttribute('data-kpi') === type;
      el.classList.toggle('stats-item--active', active);
      var icon = el.querySelector('.stats-item-icon');
      if (icon) icon.hidden = !active;
    });
  }

  function renderBarChart(type) {
    var key = kpiKey(type);
    var d = CHART_DATA[key];
    if (!d || !charts.bar) return;
    charts.bar.setOption(barOption(d.categories, d.data, '#5ab1ef'), true);
  }

  function switchBarChart(type) {
    setActiveKpi(type);
    isDrilledDown = false;
    drilledUnit = '';
    var backBtn = document.getElementById('barDrillBackBtn');
    if (backBtn) backBtn.hidden = true;
    renderBarChart(type);
  }

  function drillBack() {
    isDrilledDown = false;
    drilledUnit = '';
    var backBtn = document.getElementById('barDrillBackBtn');
    if (backBtn) backBtn.hidden = true;
    renderBarChart('unit');
    setActiveKpi('unit');
  }

  function donutDrillBack() {
    var container = document.getElementById('donutChartsContainer');
    var drillEl = document.getElementById('cockpitDonutDrill');
    var backBtn = document.getElementById('donutDrillBackBtn');
    if (container) container.hidden = false;
    if (drillEl) drillEl.hidden = true;
    if (backBtn) backBtn.hidden = true;
  }

  function processDrillBack() {
    var container = document.getElementById('processChartsContainer');
    var drillEl = document.getElementById('cockpitProcessDrill');
    var backBtn = document.getElementById('processDrillBackBtn');
    if (container) container.hidden = false;
    if (drillEl) drillEl.hidden = true;
    if (backBtn) backBtn.hidden = true;
  }

  function randomCode(prefix) {
    return prefix + '-' + Math.random().toString(36).substr(2, 4).toUpperCase();
  }

  function getRegRows(deptName) {
    return [
      { name: deptName + '管理办法', code: randomCode('ZD') + '-2024-001', category: '行政制度', parent: '—', flow: '审批流程', sector: '管理支持', nature: '行政制度', unit: '某某集团', dept: deptName, openType: '内部公开', date: '2024-01-10', status: '有效' },
      { name: deptName + '工作规定', code: randomCode('ZD') + '-2024-002', category: '行政制度', parent: '—', flow: '办理流程', sector: '核心业务', nature: '行政制度', unit: '某某集团', dept: deptName, openType: '内部公开', date: '2023-12-05', status: '有效' },
    ];
  }

  function getRuleRows(deptName, unitName) {
    return [
      { name: deptName + '工作细则', code: randomCode('XZ') + '-001', unit: unitName, dept: deptName, category: '行政制度', parent: deptName + '管理办法', flow: '日常办理流程', openType: '内部公开', date: '2024-01-08', status: '有效' },
      { name: deptName + '操作规程', code: randomCode('XZ') + '-002', unit: unitName, dept: deptName, category: '行政制度', parent: deptName + '管理办法', flow: '操作审批流程', openType: '内部公开', date: '2023-12-20', status: '有效' },
      { name: deptName + '考核细则', code: randomCode('XZ') + '-003', unit: unitName, dept: deptName, category: '行政制度', parent: deptName + '工作规定', flow: '考核流程', openType: '内部公开', date: '2023-11-15', status: '有效' },
    ];
  }

  function openListModal(title, columns, rows, rowMapper) {
    if (!window.CockpitUI || !window.CockpitUI.openTableModal) return;
    window.CockpitUI.openTableModal(title, columns, rows.map(rowMapper));
  }

  function showRegulationList(deptName) {
    var rows = getRegRows(deptName);
    openListModal(deptName + ' - 制度列表', REG_COLUMNS, rows, function (item) {
      return [item.name, item.code, item.category, item.parent, item.flow, item.sector, item.nature, item.unit, item.dept, item.openType, item.date, item.status];
    });
  }

  function showDetailRules(deptName, unitName) {
    var rows = getRuleRows(deptName, unitName);
    openListModal('细则维护', RULE_COLUMNS, rows, function (item) {
      return [item.name, item.code, item.unit, item.dept, item.category, item.parent, item.flow, item.openType, item.date, item.status];
    });
  }

  function showRegulationMaintenance(deptName) {
    var rows = getRegRows(deptName);
    rows.push({
      name: deptName + '实施细则',
      code: randomCode('ZD') + '-2024-003',
      category: '行政制度',
      parent: deptName + '管理办法',
      flow: '执行流程',
      sector: '管理支持',
      nature: '行政制度',
      unit: '某某集团',
      dept: deptName,
      openType: '内部公开',
      date: '2023-11-20',
      status: '有效',
    });
    openListModal('制度维护', REG_COLUMNS, rows, function (item) {
      return [item.name, item.code, item.category, item.parent, item.flow, item.sector, item.nature, item.unit, item.dept, item.openType, item.date, item.status];
    });
  }

  function handleBarClick(params) {
    if (params.componentType !== 'series') return;

    if (currentChartType === 'unit' && !isDrilledDown) {
      var unitKey = params.name;
      var drillData = UNIT_DRILL_DOWN[unitKey];
      isDrilledDown = true;
      drilledUnit = drillData ? drillData.name : unitKey;
      var backBtn = document.getElementById('barDrillBackBtn');
      if (backBtn) backBtn.hidden = false;

      var depts;
      var data;
      if (drillData) {
        depts = drillData.depts;
        data = drillData.data;
      } else {
        depts = ['办公室', '安全环保', '生产运行', '技术管理', '财务部', '人力资源', '党群工作'];
        data = depts.map(function () { return Math.floor(Math.random() * 5); });
      }
      charts.bar.setOption(barOption(depts, data, '#36cbcb'), true);
    } else if (currentChartType === 'unit' && isDrilledDown) {
      showDetailRules(params.name, drilledUnit);
    } else {
      showRegulationList(params.name);
    }
  }

  function donutDrill(categoryName) {
    var d = DONUT_DRILL_DATA[categoryName];
    if (!d) return;

    var container = document.getElementById('donutChartsContainer');
    var drillEl = document.getElementById('cockpitDonutDrill');
    var backBtn = document.getElementById('donutDrillBackBtn');
    if (container) container.hidden = true;
    if (drillEl) drillEl.hidden = false;
    if (backBtn) backBtn.hidden = false;

    if (!donutDrillChart) {
      donutDrillChart = echarts.init(drillEl);
    }
    donutDrillChart.setOption(barOption(d.categories, d.data, '#5ab1ef'), true);
    donutDrillChart.off('click');
    donutDrillChart.on('click', function (p) {
      if (p.componentType === 'series') showRegulationMaintenance(p.name);
    });
  }

  function showProcessDrill(categories, data) {
    var container = document.getElementById('processChartsContainer');
    var drillEl = document.getElementById('cockpitProcessDrill');
    var backBtn = document.getElementById('processDrillBackBtn');
    if (container) container.hidden = true;
    if (drillEl) drillEl.hidden = false;
    if (backBtn) backBtn.hidden = false;

    if (!processDrillChart) {
      processDrillChart = echarts.init(drillEl);
    }
    processDrillChart.setOption(barOption(categories, data, '#5ab1ef'), true);
  }

  function initCharts() {
    charts.bar = echarts.init(document.getElementById('cockpitBarChart'));
    charts.donut1 = echarts.init(document.getElementById('cockpitDonut1'));
    charts.donut2 = echarts.init(document.getElementById('cockpitDonut2'));
    charts.donut3 = echarts.init(document.getElementById('cockpitDonut3'));
    charts.flowBar = echarts.init(document.getElementById('cockpitFlowBar'));
    charts.flowPie = echarts.init(document.getElementById('cockpitFlowPie'));

    switchBarChart('company');

    charts.donut1.setOption(donutOption('467', '总数', '制度性质', [
      { value: 350, name: '行政制度', itemStyle: { color: '#1890ff' } },
      { value: 117, name: '党建制度', itemStyle: { color: '#52c41a' } },
    ]));
    charts.donut2.setOption(donutOption('391', '总数', '重要程度', [
      { value: 210, name: '一般', itemStyle: { color: '#1890ff' } },
      { value: 120, name: '重要', itemStyle: { color: '#faad14' } },
      { value: 61, name: '重大', itemStyle: { color: '#f5222d' } },
    ]));
    charts.donut3.setOption(donutOption('467', '总数', '业务分类', [
      { value: 120, name: '战略管理', itemStyle: { color: '#1890ff' } },
      { value: 180, name: '核心业务', itemStyle: { color: '#52c41a' } },
      { value: 110, name: '管理支持', itemStyle: { color: '#faad14' } },
      { value: 57, name: '党建业务', itemStyle: { color: '#722ed1' } },
    ]));

    charts.flowBar.setOption(barOption(['分公司', '所属单位', '控参股企业'], [2100, 950, 257], '#5ab1ef'));
    charts.flowPie.setOption({
      tooltip: {
        trigger: 'item',
        formatter: function (params) {
          return '<div style="font-size:12px;"><b>流程重要程度</b><br/>' + params.marker + ' ' + params.name + '：' + params.value + '个<br/>占比：' + params.percent + '%</div>';
        },
      },
      title: {
        text: '3307',
        subtext: '总数',
        left: 'center',
        top: '35%',
        textStyle: { fontSize: 16, fontWeight: 'bold', color: '#1F283B' },
        subtextStyle: { fontSize: 10, color: '#999' },
      },
      legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 10 } },
      color: ['#1890ff', '#faad14'],
      series: [{
        name: '流程重要程度',
        type: 'pie',
        radius: ['45%', '65%'],
        center: ['50%', '45%'],
        label: { show: false },
        data: [
          { value: 2850, name: '一般' },
          { value: 457, name: '重要' },
        ],
      }],
    });

    charts.bar.on('click', handleBarClick);
    charts.donut1.on('click', function (p) { if (p.name) donutDrill(p.name); });
    charts.donut2.on('click', function (p) { if (p.name) donutDrill(p.name); });
    charts.donut3.on('click', function (p) { if (p.name) donutDrill(p.name); });

    charts.flowBar.on('click', function (params) {
      if (params.componentType !== 'series') return;
      var drillData;
      if (params.name === '分公司') drillData = CHART_DATA.company;
      else if (params.name === '所属单位') drillData = CHART_DATA.unit;
      else drillData = CHART_DATA.subsidiary;
      showProcessDrill(drillData.categories, drillData.data);
    });

    charts.flowPie.on('click', function (params) {
      if (params.componentType !== 'series') return;
      var d = PROCESS_DRILL_DATA[params.name];
      if (d) showProcessDrill(d.categories, d.data);
    });

    document.querySelectorAll('.stats-item[data-kpi]').forEach(function (el) {
      function activate() {
        switchBarChart(el.getAttribute('data-kpi'));
      }
      el.addEventListener('click', activate);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });

    document.getElementById('barDrillBackBtn')?.addEventListener('click', drillBack);
    document.getElementById('donutDrillBackBtn')?.addEventListener('click', donutDrillBack);
    document.getElementById('processDrillBackBtn')?.addEventListener('click', processDrillBack);

    window.addEventListener('resize', function () {
      Object.keys(charts).forEach(function (k) { charts[k]?.resize(); });
      donutDrillChart?.resize();
      processDrillChart?.resize();
    });
  }

  function boot() {
    if (!window.echarts) {
      setTimeout(boot, 40);
      return;
    }
    initCharts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
