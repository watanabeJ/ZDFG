(function () {
  'use strict';

  var ANALYZE_STEPS = [
    '正在解析 PDF/Word 文档并提取条款…',
    '正在建立条款语义映射…',
    '正在比对差异点…',
    '正在识别合规风险…',
    '正在生成分析报告…',
  ];

  var DEMO_LEFT_FILE = '../assets/demo/comparison/parent.pdf';
  var DEMO_RIGHT_FILE = '../assets/demo/comparison/branch.docx';

  /** 演示差异数据用（正文区已改为原件预览，不再渲染分条排版） */
  var PARENT_DOCUMENT = [
    {
      title: '第一章 总则',
      articles: [
        { num: '第一条', text: '为规范管理创新工作，建立健全管理创新长效机制，根据集团公司有关规定，制定本办法。' },
        { num: '第二条', text: '本办法适用于集团公司总部各部门、各企事业单位管理创新活动的组织、申报、评审、推广和奖励等工作。' },
      ],
    },
    {
      title: '第二章 管理职责',
      articles: [
        { num: '第三条', text: '各单位应建立<strong>全流程</strong>管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。' },
        { num: '第四条', text: '归口管理部门负责制度体系建设、监督检查和业务指导，对执行偏差及时纠偏。' },
        { num: '第五条', text: '所属单位应指定制度管理专岗，负责本单位制度的宣贯、执行和台账维护。' },
      ],
    },
    {
      title: '第三章 运行与评估',
      articles: [
        { num: '第六条', text: '制度发布后应在 15 个工作日内完成宣贯培训，并留存培训记录备查。' },
        { num: '第七条', text: '制度执行单位应<strong>每年至少开展一次</strong>有效性评估，形成书面报告并报归口部门备案。' },
        { num: '第八条', text: '评估发现的问题应建立整改台账，明确整改措施、责任人和完成时限。' },
      ],
    },
    {
      title: '第四章 审批与备案',
      articles: [
        { num: '第九条', text: '一般制度由归口部门审核、分管领导审批后发布；重要制度应提交总经理办公会审议。' },
        { num: '第十条', text: '试行制度试行期限一般不超过 3 年，期满应评估修订或转为正式制度。' },
        { num: '第十一条', text: '制度废止应说明废止原因，并同步清理相关配套文件和流程引用。' },
        { num: '第十二条', text: '重大制度修订应报<strong>集团公司</strong>备案后方可发布实施。' },
      ],
    },
    {
      title: '第五章 附则',
      articles: [
        { num: '第十三条', text: '本办法由集团公司企管法规部负责解释。' },
        { num: '第十四条', text: '本办法自发布之日起施行，原相关规定同时废止。' },
      ],
    },
  ];

  /** 分析前：分公司制度原文（条次、章节可能与上位制度不一致） */
  var BRANCH_DOCUMENT = [
    {
      title: '第一章 总则',
      articles: [
        { num: '第一条', text: '为规范管理创新相关工作，根据集团公司有关规定和分公司实际，制定本办法。' },
        { num: '第二条', text: '本办法所称管理创新，是指分公司各部门、所属单位在管理制度、流程机制等方面开展的改进与创新活动。' },
        { num: '第三条', text: '本办法适用于分公司各部门、所属单位管理创新活动的组织、申报、评审、推广和奖励等工作。' },
      ],
    },
    {
      title: '第二章 管理职责',
      articles: [
        { num: '第四条', text: '各单位应建立管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。' },
        { num: '第五条', text: '归口管理部门负责制度体系建设、监督检查和业务指导；所属单位应指定制度管理专岗，负责宣贯、执行和台账维护。' },
      ],
    },
    {
      title: '第三章 运行与评估',
      articles: [
        { num: '第六条', text: '制度发布后应在 15 个工作日内完成宣贯培训，并留存培训记录备查。' },
        { num: '第七条', text: '制度执行单位应<strong>每两年开展一次</strong>有效性评估，形成书面报告并报归口部门备案。' },
        { num: '第八条', text: '评估发现的问题应建立整改台账，明确整改措施、责任人和完成时限。' },
      ],
    },
    {
      title: '第四章 审批与备案',
      articles: [
        { num: '第九条', text: '一般制度由归口部门审核、分管领导审批后发布；重要制度应提交总经理办公会审议。' },
        { num: '第十条', text: '制度废止应说明废止原因，并同步清理相关配套文件和流程引用。' },
        { num: '第十一条', text: '重大制度修订应报<strong>分公司</strong>备案后方可发布实施。' },
      ],
    },
    {
      title: '第五章 附则',
      articles: [
        { num: '第十二条', text: '本办法由分公司企管法规部负责解释。' },
        { num: '第十三条', text: '本办法自发布之日起施行，原相关规定同时废止。' },
        { num: '第十四条', text: '分公司所属单位可根据本办法制定实施细则，报分公司企管法规部备案。' },
      ],
    },
  ];

  /**
   * 分析后：AI 语义匹配结果，左右条款数量可以不一致。
   * parent / branch 均为数组，支持 1:N、N:1、N:M；空数组表示该侧无对应条款。
   */
  var COMPARISON_SECTIONS = [
    {
      title: '第一章 总则',
      blocks: [
        {
          id: 'map-1',
          mapLabel: '1 对 2',
          parent: [
            {
              id: 'p-1',
              num: '第一条',
              text: '为规范管理创新工作，建立健全管理创新长效机制，根据集团公司有关规定，制定本办法。',
            },
          ],
          branch: [
            {
              id: 'b-1',
              num: '第一条',
              text: '为规范管理创新相关工作，根据集团公司有关规定和分公司实际，制定本办法。',
            },
            {
              id: 'b-2',
              num: '第二条',
              text: '本办法所称管理创新，是指分公司各部门、所属单位在管理制度、流程机制等方面开展的改进与创新活动。',
            },
          ],
        },
        {
          id: 'map-2',
          mapLabel: '1 对 1',
          parent: [
            {
              id: 'p-2',
              num: '第二条',
              text: '本办法适用于集团公司总部各部门、各企事业单位管理创新活动的组织、申报、评审、推广和奖励等工作。',
            },
          ],
          branch: [
            {
              id: 'b-3',
              num: '第三条',
              text: '本办法适用于分公司各部门、所属单位管理创新活动的组织、申报、评审、推广和奖励等工作。',
            },
          ],
        },
      ],
    },
    {
      title: '第二章 管理职责',
      blocks: [
        {
          id: 'map-3',
          mapLabel: '1 对 1',
          diff: 'medium',
          parent: [
            {
              id: 'p-3',
              num: '第三条',
              text: '各单位应建立<strong>全流程</strong>管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。',
              diffHtml: '各单位应建立<span class="diff-del">全流程</span>管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。',
            },
          ],
          branch: [
            {
              id: 'b-4',
              num: '第四条',
              text: '各单位应建立管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。',
              diffHtml: '各单位应建立管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。',
            },
          ],
        },
        {
          id: 'map-4',
          mapLabel: '2 对 1',
          parent: [
            {
              id: 'p-4',
              num: '第四条',
              text: '归口管理部门负责制度体系建设、监督检查和业务指导，对执行偏差及时纠偏。',
            },
            {
              id: 'p-5',
              num: '第五条',
              text: '所属单位应指定制度管理专岗，负责本单位制度的宣贯、执行和台账维护。',
            },
          ],
          branch: [
            {
              id: 'b-5',
              num: '第五条',
              text: '归口管理部门负责制度体系建设、监督检查和业务指导；所属单位应指定制度管理专岗，负责宣贯、执行和台账维护。',
            },
          ],
        },
      ],
    },
    {
      title: '第三章 运行与评估',
      blocks: [
        {
          id: 'map-5',
          mapLabel: '1 对 1',
          parent: [
            {
              id: 'p-6',
              num: '第六条',
              text: '制度发布后应在 15 个工作日内完成宣贯培训，并留存培训记录备查。',
            },
          ],
          branch: [
            {
              id: 'b-6',
              num: '第六条',
              text: '制度发布后应在 15 个工作日内完成宣贯培训，并留存培训记录备查。',
            },
          ],
        },
        {
          id: 'map-6',
          mapLabel: '1 对 1',
          diff: 'high',
          parent: [
            {
              id: 'p-7',
              num: '第七条',
              text: '制度执行单位应<strong>每年至少开展一次</strong>有效性评估，形成书面报告并报归口部门备案。',
              diffHtml: '制度执行单位应<span class="diff-mod">每年至少开展一次</span>有效性评估，形成书面报告并报归口部门备案。',
            },
          ],
          branch: [
            {
              id: 'b-7',
              num: '第七条',
              text: '制度执行单位应<strong>每两年开展一次</strong>有效性评估，形成书面报告并报归口部门备案。',
              diffHtml: '制度执行单位应<span class="diff-mod">每两年开展一次</span>有效性评估，形成书面报告并报归口部门备案。',
            },
          ],
        },
        {
          id: 'map-7',
          mapLabel: '1 对 1',
          parent: [
            {
              id: 'p-8',
              num: '第八条',
              text: '评估发现的问题应建立整改台账，明确整改措施、责任人和完成时限。',
            },
          ],
          branch: [
            {
              id: 'b-8',
              num: '第八条',
              text: '评估发现的问题应建立整改台账，明确整改措施、责任人和完成时限。',
            },
          ],
        },
      ],
    },
    {
      title: '第四章 审批与备案',
      blocks: [
        {
          id: 'map-8',
          mapLabel: '3 对 2',
          parent: [
            {
              id: 'p-9',
              num: '第九条',
              text: '一般制度由归口部门审核、分管领导审批后发布；重要制度应提交总经理办公会审议。',
            },
            {
              id: 'p-10',
              num: '第十条',
              text: '试行制度试行期限一般不超过 3 年，期满应评估修订或转为正式制度。',
            },
            {
              id: 'p-11',
              num: '第十一条',
              text: '制度废止应说明废止原因，并同步清理相关配套文件和流程引用。',
            },
          ],
          branch: [
            {
              id: 'b-9',
              num: '第九条',
              text: '一般制度由归口部门审核、分管领导审批后发布；重要制度应提交总经理办公会审议。',
            },
            {
              id: 'b-10',
              num: '第十条',
              text: '制度废止应说明废止原因，并同步清理相关配套文件和流程引用。',
            },
          ],
        },
        {
          id: 'map-9',
          mapLabel: '1 对 1',
          diff: 'low',
          parent: [
            {
              id: 'p-12',
              num: '第十二条',
              text: '重大制度修订应报<strong>集团公司</strong>备案后方可发布实施。',
              diffHtml: '重大制度修订应报<span class="diff-mod">集团公司</span>备案后方可发布实施。',
            },
          ],
          branch: [
            {
              id: 'b-11',
              num: '第十一条',
              text: '重大制度修订应报<strong>分公司</strong>备案后方可发布实施。',
              diffHtml: '重大制度修订应报<span class="diff-mod">分公司</span>备案后方可发布实施。',
            },
          ],
        },
      ],
    },
    {
      title: '第五章 附则',
      blocks: [
        {
          id: 'map-10',
          mapLabel: '1 对 1',
          parent: [
            {
              id: 'p-13',
              num: '第十三条',
              text: '本办法由集团公司企管法规部负责解释。',
            },
          ],
          branch: [
            {
              id: 'b-12',
              num: '第十二条',
              text: '本办法由分公司企管法规部负责解释。',
            },
          ],
        },
        {
          id: 'map-11',
          mapLabel: '1 对 1',
          parent: [
            {
              id: 'p-14',
              num: '第十四条',
              text: '本办法自发布之日起施行，原相关规定同时废止。',
            },
          ],
          branch: [
            {
              id: 'b-13',
              num: '第十三条',
              text: '本办法自发布之日起施行，原相关规定同时废止。',
            },
          ],
        },
      ],
    },
    {
      title: '未映射条款',
      blocks: [
        {
          id: 'map-orphan-branch',
          mapLabel: '仅分公司',
          parent: [],
          branch: [
            {
              id: 'b-14',
              num: '第十四条',
              text: '分公司所属单位可根据本办法制定实施细则，报分公司企管法规部备案。',
            },
          ],
        },
      ],
    },
  ];

  var DEMO_DIFFS = [
    {
      mapId: 'map-3',
      clauseName: '管理职责',
      parentArticles: ['第三条'],
      branchArticles: ['第四条'],
      mapType: '1 对 1',
      diffPoint: '缺少「全流程」表述',
      parent: '各单位应建立<span class="diff-em">全流程</span>管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。',
      branch: '各单位应建立管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。',
      level: 'medium',
      levelLabel: '中等',
      suggestion: '建议补充「全流程」表述，与上位制度保持一致。',
    },
    {
      mapId: 'map-6',
      clauseName: '评估频次',
      parentArticles: ['第七条'],
      branchArticles: ['第七条'],
      mapType: '1 对 1',
      diffPoint: '评估周期由「每年」变为「每两年」',
      parent: '制度执行单位应<span class="diff-mod">每年至少开展一次</span>有效性评估，形成书面报告并报归口部门备案。',
      branch: '制度执行单位应<span class="diff-mod">每两年开展一次</span>有效性评估，形成书面报告并报归口部门备案。',
      level: 'high',
      levelLabel: '严重',
      suggestion: '评估频次低于上位制度要求，需修订为每年至少一次。',
    },
    {
      mapId: 'map-8',
      clauseName: '试行制度条款缺失',
      parentArticles: ['第十条'],
      branchArticles: ['第十条'],
      mapType: '3 对 2',
      diffPoint: '分公司制度缺少上位「试行制度」专门条款',
      parent: '试行制度试行期限一般不超过 <span class="diff-em">3 年</span>，期满应评估修订或转为正式制度。',
      branch: '（对应位置缺失；分公司第十条直接规定制度废止事项，未单独设置试行制度条款。）',
      level: 'high',
      levelLabel: '严重',
      suggestion: '建议对照上位制度补设试行制度专条，或在上位授权范围内在总则/附则中明确试行规则。',
    },
    {
      mapId: 'map-4',
      clauseName: '职责条款合并',
      parentArticles: ['第四条', '第五条'],
      branchArticles: ['第五条'],
      mapType: '2 对 1',
      diffPoint: '上位两条职责在分公司合并为一条',
      parent: '第四条：归口管理部门负责制度体系建设、监督检查和业务指导，对执行偏差及时纠偏。<br>第五条：所属单位应指定制度管理专岗，负责本单位制度的宣贯、执行和台账维护。',
      branch: '归口管理部门负责制度体系建设、监督检查和业务指导；所属单位应指定制度管理专岗，负责宣贯、执行和台账维护。',
      level: 'medium',
      levelLabel: '中等',
      suggestion: '合并表述未改变实质义务，但条次与上位不一致；建议在修订说明中标注映射关系，便于后续对标检查。',
    },
    {
      mapId: 'map-orphan-branch',
      clauseName: '分公司独有实施细则条款',
      parentArticles: [],
      branchArticles: ['第十四条'],
      mapType: '仅分公司',
      diffPoint: '上位制度无对应条款',
      parent: '（上位制度无对应条款）',
      branch: '分公司所属单位可根据本办法制定实施细则，报分公司企管法规部备案。',
      level: 'medium',
      levelLabel: '中等',
      suggestion: '需确认该授权是否在上位制度允许范围内；如属越权增设，应删除或报上级审批后保留。',
    },
    {
      mapId: 'map-1',
      clauseName: '总则立法目的',
      parentArticles: ['第一条'],
      branchArticles: ['第一条', '第二条'],
      mapType: '1 对 2',
      diffPoint: '分公司将立法目的与管理创新定义拆分为两条',
      parent: '为规范管理创新工作，建立健全管理创新长效机制，根据集团公司有关规定，制定本办法。',
      branch: '第一条：为规范管理创新相关工作，根据集团公司有关规定和分公司实际，制定本办法。<br>第二条：本办法所称管理创新，是指……改进与创新活动。',
      level: 'low',
      levelLabel: '轻微',
      suggestion: '条次拆分不影响实质合规，建议在制度对照表中保留 1 对 2 映射，便于审查人员追溯。',
    },
    {
      mapId: 'map-2',
      clauseName: '适用范围条次',
      parentArticles: ['第二条'],
      branchArticles: ['第三条'],
      mapType: '1 对 1',
      diffPoint: '适用范围条款条次不一致',
      parent: '本办法适用于集团公司总部各部门、各企事业单位管理创新活动的组织、申报、评审、推广和奖励等工作。',
      branch: '本办法适用于分公司各部门、所属单位管理创新活动的组织、申报、评审、推广和奖励等工作。',
      level: 'low',
      levelLabel: '轻微',
      suggestion: '主体由「总部各部门、企事业单位」调整为「分公司各部门、所属单位」，符合下放场景；条次差异可接受。',
    },
    {
      mapId: 'map-9',
      clauseName: '备案要求',
      parentArticles: ['第十二条'],
      branchArticles: ['第十一条'],
      mapType: '1 对 1',
      diffPoint: '备案机关由「集团公司」变为「分公司」',
      parent: '重大制度修订应报<span class="diff-mod">集团公司</span>备案后方可发布实施。',
      branch: '重大制度修订应报<span class="diff-mod">分公司</span>备案后方可发布实施。',
      level: 'low',
      levelLabel: '轻微',
      suggestion: '备案层级与上位制度不一致，建议核对审批权限。',
    },
    {
      mapId: 'map-10',
      clauseName: '解释机关',
      parentArticles: ['第十三条'],
      branchArticles: ['第十二条'],
      mapType: '1 对 1',
      diffPoint: '解释机关由集团公司调整为分公司',
      parent: '本办法由<span class="diff-mod">集团公司企管法规部</span>负责解释。',
      branch: '本办法由<span class="diff-mod">分公司企管法规部</span>负责解释。',
      level: 'low',
      levelLabel: '轻微',
      suggestion: '解释主体随制度发布主体调整，属正常下放；建议在附则中注明与上位制度解释权限的衔接关系。',
    },
    {
      mapId: 'map-11',
      clauseName: '施行日期条款',
      parentArticles: ['第十四条'],
      branchArticles: ['第十三条'],
      mapType: '1 对 1',
      diffPoint: '施行条款条次不一致，正文基本一致',
      parent: '本办法自发布之日起施行，原相关规定同时废止。',
      branch: '本办法自发布之日起施行，原相关规定同时废止。',
      level: 'low',
      levelLabel: '轻微',
      suggestion: '正文一致，仅条次错位；修订时建议统一条次编号规则，减少对照成本。',
    },
  ];

  var DEMO_REPORT = {
    overallConclusion: '经 AI 智能比对，两份制度在条款结构上并非一一对应：分公司对总则条款进行了拆分与合并，部分章节条次与上位制度不一致。共识别 10 处差异，其中严重 2 处、中等 3 处、轻微 5 处。整体合规水平基本可控，但存在若干与上位制度硬性要求不一致的条款，需优先整改。',
    keyRisks: '评估频次由「每年至少一次」降为「每两年一次」，低于上位制度强制性要求；分公司制度缺少上位「试行制度」专门条款，可能导致试行期限与转化规则执行无据；存在 1 对 N、N 对 1 及仅单侧存在的条款映射，对照核查与审计追溯难度增加；另有仅存在于分公司制度中的实施细则授权条款，需确认是否超出上位授权范围。',
    optimizationSuggestions: '建议按严重等级排序逐项修订，优先恢复评估频次与试行制度专条；在制度对照表中完整保留 1 对 N、N 对 1 映射关系；对分公司新增授权条款开展合规性确认，并补充「全流程」等上位关键表述；条次仅错位、正文一致的条款可统一编号规则，降低后续对照成本。',
  };

  function renderReportDimensionHtml(title, text) {
    return '<div class="comparison-report-dimension">' +
      '<div class="comparison-report-dimension-title">' + escapeHtml(title) + '</div>' +
      '<div class="comparison-report-dimension-text">' + escapeHtml(text) + '</div></div>';
  }

  function renderReportDimensionsHtml() {
    return '<div class="comparison-report-dimensions">' +
      renderReportDimensionHtml('整体结论', DEMO_REPORT.overallConclusion) +
      renderReportDimensionHtml('关键风险', DEMO_REPORT.keyRisks) +
      renderReportDimensionHtml('优化建议', DEMO_REPORT.optimizationSuggestions) +
      '</div>';
  }

  function renderSidebarReportTabsHtml(report) {
    report = report || DEMO_REPORT;
    var tabs = [
      { id: 'conclusion', label: '整体结论', text: report.overallConclusion },
      { id: 'risks', label: '关键风险', text: report.keyRisks },
      { id: 'suggestions', label: '优化建议', text: report.optimizationSuggestions },
    ];
    return '<div class="comparison-report-tabs" data-comparison-report-tabs>' +
      '<div class="comparison-report-tabs-nav" role="tablist" aria-label="分析报告维度">' +
      tabs.map(function (t, i) {
        return '<button type="button" class="comparison-report-tab' + (i === 0 ? ' is-active' : '') + '" role="tab" data-action="comparison-report-tab" data-report-tab="' + t.id + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" aria-controls="comparison-report-panel-' + t.id + '">' + escapeHtml(t.label) + '</button>';
      }).join('') +
      '</div>' +
      '<div class="comparison-report-tabs-panels">' +
      tabs.map(function (t, i) {
        return '<div class="comparison-report-tab-panel' + (i === 0 ? ' is-active' : '') + '" role="tabpanel" id="comparison-report-panel-' + t.id + '" data-report-panel="' + t.id + '"' + (i === 0 ? '' : ' hidden') + '>' +
          '<div class="comparison-report-tab-text">' + escapeHtml(t.text) + '</div></div>';
      }).join('') +
      '</div></div>';
  }

  function switchReportTab(root, tabId) {
    if (!root || !tabId) return;
    var wrap = root.querySelector('[data-comparison-report-tabs]');
    if (!wrap) return;
    wrap.querySelectorAll('[data-action="comparison-report-tab"]').forEach(function (btn) {
      var active = btn.getAttribute('data-report-tab') === tabId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    wrap.querySelectorAll('[data-report-panel]').forEach(function (panel) {
      var active = panel.getAttribute('data-report-panel') === tabId;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  }

  function renderReportExportDimensionsHtml() {
    return '<h3 style="font-size:12pt;margin:16px 0 6px">整体结论</h3>' +
      '<div class="summary">' + escapeHtml(DEMO_REPORT.overallConclusion) + '</div>' +
      '<h3 style="font-size:12pt;margin:16px 0 6px">关键风险</h3>' +
      '<div class="summary">' + escapeHtml(DEMO_REPORT.keyRisks) + '</div>' +
      '<h3 style="font-size:12pt;margin:16px 0 6px">优化建议</h3>' +
      '<div class="summary">' + escapeHtml(DEMO_REPORT.optimizationSuggestions) + '</div>';
  }

  function stripBookTitle(title) {
    return String(title || '').replace(/^[《〈](.+)[》〉]$/, '$1').trim() || String(title || '').trim();
  }

  function normalizeFileExt(ext) {
    var e = String(ext || 'pdf').toLowerCase().replace(/^\./, '');
    if (e === 'doc' || e === 'docx') return e;
    return 'pdf';
  }

  function buildFileName(title, ext) {
    var base = stripBookTitle(title) || '制度文件';
    return base + '.' + normalizeFileExt(ext);
  }

  function fileBadgeLabel(ext) {
    var e = normalizeFileExt(ext);
    return e === 'doc' || e === 'docx' ? 'WORD' : 'PDF';
  }

  var DEFAULT_CONTEXT = {
    leftTitle: '《中国石油天然气集团有限公司管理创新管理办法（暂行）》',
    rightTitle: '《西南油气田分公司管理创新实施细则》',
    leftDocNo: '中油企〔2020〕15号',
    rightDocNo: '西南油〔2023〕28号',
    leftIssuer: '中国石油天然气集团有限公司',
    rightIssuer: '西南油气田分公司 · 企管法规部',
    leftDate: '2020-06-01',
    rightDate: '2023-09-15',
    leftStatus: '【有效】',
    rightStatus: '【有效】',
    leftFileExt: 'pdf',
    rightFileExt: 'docx',
    leftFileName: '中国石油天然气集团有限公司管理创新管理办法（暂行）.pdf',
    rightFileName: '西南油气田分公司管理创新实施细则.docx',
    leftFileUrl: DEMO_LEFT_FILE,
    rightFileUrl: DEMO_RIGHT_FILE,
  };

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  function plainExportText(s) {
    return String(s || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .trim();
  }

  function formatExportStamp() {
    var d = new Date();
    function pad(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes());
  }

  function buildComparisonExportHtml(ctx) {
    ctx = normalizeContext(ctx || {});
    var high = DEMO_DIFFS.filter(function (d) { return d.level === 'high'; }).length;
    var medium = DEMO_DIFFS.filter(function (d) { return d.level === 'medium'; }).length;
    var low = DEMO_DIFFS.filter(function (d) { return d.level === 'low'; }).length;
    var rows = DEMO_DIFFS.map(function (d, i) {
      var mapLabel = (d.mapType || '') + '：上位 ' + (d.parentArticles || []).join('、') + ' ↔ 分公司 ' + (d.branchArticles || []).join('、');
      return '<tr>' +
        '<td style="text-align:center">' + (i + 1) + '</td>' +
        '<td>' + escapeHtml(d.clauseName || '') + '</td>' +
        '<td>' + escapeHtml(mapLabel) + '</td>' +
        '<td>' + escapeHtml(d.diffPoint || '') + '</td>' +
        '<td>' + escapeHtml(plainExportText(d.parent)) + '</td>' +
        '<td>' + escapeHtml(plainExportText(d.branch)) + '</td>' +
        '<td style="text-align:center">' + escapeHtml(d.levelLabel || '') + '</td>' +
        '<td>' + escapeHtml(d.suggestion || '') + '</td>' +
        '</tr>';
    }).join('');

    return '<!DOCTYPE html><html><head><meta charset="utf-8">' +
      '<title>制度差异对比报告</title>' +
      '<style>body{font-family:"Microsoft YaHei",SimSun,sans-serif;font-size:12pt;line-height:1.6;color:#222;margin:24px}' +
      'h1{font-size:18pt;text-align:center;margin:0 0 8px}h2{font-size:13pt;margin:20px 0 8px;border-left:4px solid #1677ff;padding-left:8px}' +
      '.meta{font-size:10.5pt;color:#555;margin:4px 0}.stats{margin:12px 0}.stats span{margin-right:16px}' +
      'table{border-collapse:collapse;width:100%;font-size:10.5pt}th,td{border:1px solid #bbb;padding:6px 8px;vertical-align:top}' +
      'th{background:#f5f5f5;text-align:left}.summary{background:#fafafa;border:1px solid #e8e8e8;padding:12px;border-radius:4px}' +
      '.foot{font-size:10pt;color:#888;margin-top:24px;text-align:right}</style></head><body>' +
      '<h1>制度差异对比报告</h1>' +
      '<p class="meta" style="text-align:center">导出时间：' + escapeHtml(formatExportStamp()) + '</p>' +
      '<h2>对比制度</h2>' +
      '<p class="meta"><strong>上位制度：</strong>' + escapeHtml(ctx.leftTitle || '') + '</p>' +
      '<p class="meta">' + escapeHtml(formatMetaLine(ctx, 'parent')) + '</p>' +
      '<p class="meta"><strong>分公司制度：</strong>' + escapeHtml(ctx.rightTitle || '') + '</p>' +
      '<p class="meta">' + escapeHtml(formatMetaLine(ctx, 'branch')) + '</p>' +
      '<h2>差异统计</h2>' +
      '<p class="stats"><span>严重 ' + high + ' 处</span><span>中等 ' + medium + ' 处</span><span>轻微 ' + low + ' 处</span><span>共 ' + DEMO_DIFFS.length + ' 处</span></p>' +
      '<h2>分析报告</h2>' +
      renderReportExportDimensionsHtml() +
      '<h2>差异清单</h2>' +
      '<table><thead><tr>' +
      '<th style="width:36px">序号</th><th style="width:88px">差异条款</th><th style="width:120px">映射关系</th><th style="width:100px">差异要点</th>' +
      '<th>上位制度规定</th><th>分公司现状</th><th style="width:56px">等级</th><th style="width:140px">修订建议</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="foot">本报告由 AI 智能比对分析生成（演示）</p></body></html>';
  }

  function getComparisonExportFilename(ctx) {
    ctx = normalizeContext(ctx || {});
    var title = stripBookTitle(ctx.rightTitle) || '制度差异对比';
    return '制度差异对比报告_' + title + '_' + formatExportStamp() + '.doc';
  }

  function downloadExportDocument(filename, html) {
    var blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function exportAnalysisReport(ctx) {
    ctx = normalizeContext(ctx || {});
    downloadExportDocument(getComparisonExportFilename(ctx), buildComparisonExportHtml(ctx));
  }

  function formatMetaLine(ctx, role) {
    var isParent = role === 'parent';
    var docNo = isParent ? ctx.leftDocNo : ctx.rightDocNo;
    var issuer = isParent ? ctx.leftIssuer : ctx.rightIssuer;
    var date = isParent ? ctx.leftDate : ctx.rightDate;
    var status = isParent ? ctx.leftStatus : ctx.rightStatus;
    var parts = [];
    if (docNo) parts.push('制度文号 ' + docNo);
    if (issuer) parts.push('发布机关 ' + issuer);
    if (date) parts.push('发布时间 ' + date);
    if (status) parts.push(status);
    return parts.join('　|　');
  }

  function renderPreviewArticleCell(article, side) {
    if (!article) {
      return '<div class="comparison-pair-empty is-' + side + '">本侧暂无该条次</div>';
    }
    return '<div class="comparison-article-cell is-preview">' +
      '<div class="comparison-art-num">' + escapeHtml(article.num) + '</div>' +
      '<div class="comparison-art-text">' + article.text + '</div></div>';
  }

  function renderPreviewPairRow(leftArticle, rightArticle) {
    return '<div class="comparison-pair-card is-preview">' +
      '<div class="comparison-pair-col is-parent">' + renderPreviewArticleCell(leftArticle, 'parent') + '</div>' +
      '<div class="comparison-pair-gap" aria-hidden="true"></div>' +
      '<div class="comparison-pair-col is-branch">' + renderPreviewArticleCell(rightArticle, 'branch') + '</div></div>';
  }

  function renderPreviewBody() {
    return PARENT_DOCUMENT.map(function (chapter, chapterIndex) {
      var branchChapter = BRANCH_DOCUMENT[chapterIndex];
      var leftArticles = chapter.articles;
      var rightArticles = branchChapter ? branchChapter.articles : [];
      var rowCount = Math.max(leftArticles.length, rightArticles.length);
      var rows = '';
      for (var i = 0; i < rowCount; i++) {
        rows += renderPreviewPairRow(leftArticles[i] || null, rightArticles[i] || null);
      }
      return '<div class="comparison-chapter-block">' +
        '<div class="comparison-chapter-bar">' + escapeHtml(chapter.title) + '</div>' + rows + '</div>';
    }).join('');
  }

  function diffTag(block, highlightDiff) {
    if (!highlightDiff || !block.diff) return '';
    var label = block.diff === 'high' ? '严重差异' : block.diff === 'medium' ? '中等差异' : '轻微差异';
    return ' <span class="comparison-highlight-tag is-' + block.diff + '">' + label + '</span>';
  }

  function renderClauseItem(clause, highlightDiff, block, showDiffTag) {
    var numHtml = escapeHtml(clause.num) + (showDiffTag ? diffTag(block, highlightDiff) : '');
    var highlightClass = highlightDiff && block.diff ? ' is-highlight-' + block.diff : '';
    var bodyHtml = highlightDiff && clause.diffHtml ? clause.diffHtml : clause.text;
    return '<div class="comparison-article-cell' + highlightClass + '" data-clause-id="' + clause.id + '">' +
      '<div class="comparison-art-num">' + numHtml + '</div>' +
      '<div class="comparison-art-text">' + bodyHtml + '</div></div>';
  }

  function renderClauseStack(clauses, side, block, highlightDiff) {
    if (!clauses.length) {
      var emptyLabel = side === 'parent' ? '上位制度无对应条款' : '分公司制度无对应条款';
      return '<div class="comparison-clause-empty">' + emptyLabel + '</div>';
    }
    return '<div class="comparison-clause-stack">' + clauses.map(function (clause, index) {
      var item = renderClauseItem(clause, highlightDiff, block, highlightDiff && side === 'parent' && index === 0);
      if (index < clauses.length - 1) {
        return item + '<div class="comparison-clause-divider" aria-hidden="true"></div>';
      }
      return item;
    }).join('') + '</div>';
  }

  function renderMidMarker(block, highlightDiff) {
    var parts = [];
    if (block.mapLabel) {
      parts.push('<span class="comparison-map-badge">' + escapeHtml(block.mapLabel) + '</span>');
    }
    if (highlightDiff && block.diff) {
      var label = block.diff === 'high' ? '严重' : block.diff === 'medium' ? '中等' : '轻微';
      parts.push('<span class="comparison-sync-mark is-' + block.diff + '" title="' + label + '差异">' + label + '</span>');
    }
    return parts.join('');
  }

  function renderMapBlock(block, highlightDiff) {
    var rowClass = 'comparison-pair-card is-mapped';
    if (highlightDiff && block.diff) rowClass += ' has-diff is-' + block.diff;
    if (!block.parent.length || !block.branch.length) rowClass += ' is-partial-map';
    return '<div class="' + rowClass + '" data-map-id="' + block.id + '" id="cmp-map-' + block.id + '">' +
      '<div class="comparison-pair-col is-parent">' + renderClauseStack(block.parent, 'parent', block, highlightDiff) + '</div>' +
      '<div class="comparison-pair-mid">' + renderMidMarker(block, highlightDiff) + '</div>' +
      '<div class="comparison-pair-col is-branch">' + renderClauseStack(block.branch, 'branch', block, highlightDiff) + '</div></div>';
  }

  function renderMappedBody(options) {
    options = options || {};
    var highlightDiff = !!options.highlightDiff;
    return COMPARISON_SECTIONS.map(function (section) {
      var blocks = section.blocks.map(function (block) {
        return renderMapBlock(block, highlightDiff);
      }).join('');
      var sectionClass = section.title === '未映射条款' ? ' comparison-chapter-block is-unmapped' : ' comparison-chapter-block';
      return '<div class="' + sectionClass.trim() + '">' +
        '<div class="comparison-chapter-bar">' + escapeHtml(section.title) + '</div>' + blocks + '</div>';
    }).join('');
  }

  function renderFileChipHtml(fileName, fileExt, side) {
    var ext = normalizeFileExt(fileExt);
    var badgeClass = ext === 'doc' || ext === 'docx' ? 'is-word' : 'is-pdf';
    return '<span class="comparison-file-badge ' + badgeClass + '">' + fileBadgeLabel(ext) + '</span>' +
      '<span class="comparison-file-name" title="' + escapeHtml(fileName) + '">' + escapeHtml(fileName) + '</span>' +
      '<button type="button" class="comparison-file-dl" data-action="comparison-download-file" data-side="' + side + '" title="下载原件">下载</button>';
  }

  function resolvePreviewFileSrc(fileUrl) {
    if (!fileUrl) return '';
    if (fileUrl.indexOf('blob:') === 0 || fileUrl.indexOf('http') === 0) return fileUrl;
    if (fileUrl.indexOf('../assets/') === 0) return fileUrl.slice('../assets/'.length);
    return fileUrl;
  }

  function base64ToBlob(b64, mime) {
    var bin = atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  function fetchAsBlob(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error('fetch failed');
      return res.blob();
    });
  }

  function tryFetchBlob(urls) {
    var index = 0;
    function next() {
      if (index >= urls.length) return Promise.reject(new Error('all fetch failed'));
      return fetchAsBlob(urls[index++]).catch(next);
    }
    return next();
  }

  var pdfRenderTokens = {};
  var pdfResizeBound = {};
  var pdfDocCache = {};
  var activeArticleHighlight = { left: '', right: '' };

  function loadPdfBlob(ctx, side) {
    var buffer = side === 'left' ? ctx._leftFileBuffer : ctx._rightFileBuffer;
    if (buffer) {
      return Promise.resolve(new Blob([buffer], { type: 'application/pdf' }));
    }

    var blobUrl = side === 'left' ? ctx._leftBlobUrl : ctx._rightBlobUrl;
    if (blobUrl) return fetchAsBlob(blobUrl);

    if (side === 'left' && window.COMPARISON_DEMO_BLOBS && window.COMPARISON_DEMO_BLOBS.parentPdf) {
      return Promise.resolve(base64ToBlob(window.COMPARISON_DEMO_BLOBS.parentPdf, 'application/pdf'));
    }

    var fileUrl = side === 'left'
      ? (ctx.leftFileUrl || DEMO_LEFT_FILE)
      : (ctx.rightFileUrl || DEMO_RIGHT_FILE);
    var rel = resolvePreviewFileSrc(fileUrl);
    var urls = [fileUrl, rel, '../assets/' + rel, 'assets/' + rel].filter(function (u, i, arr) {
      return u && u.indexOf('blob:') !== 0 && arr.indexOf(u) === i;
    });
    return tryFetchBlob(urls);
  }

  function ensurePdfJsReady() {
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = '../assets/vendor/pdf.worker.min.js';
      return Promise.resolve(window.pdfjsLib);
    }
    return Promise.reject(new Error('pdfjs missing'));
  }

  function hidePreviewLayers(root, side) {
    var pdfView = root.querySelector('[data-comparison-pdf-view="' + side + '"]');
    var docxView = root.querySelector('[data-comparison-docx-view="' + side + '"]');
    if (pdfView) pdfView.hidden = true;
    if (docxView) docxView.hidden = true;
  }

  function computePdfPageScale(baseViewport, scrollEl) {
    var width = Math.max((scrollEl && scrollEl.clientWidth) || 320, 200);
    return width / baseViewport.width;
  }

  function findArticleItemRange(items, articleNum) {
    var needle = normalizeArticleNeedle(articleNum);
    if (!needle || !items || !items.length) return null;

    var articleRe = articleStartPattern();
    var startIdx = -1;

    for (var i = 0; i < items.length; i++) {
      var compact = String(items[i].str || '').replace(/\s/g, '');
      if (!compact) continue;
      if (compact.indexOf(needle) === 0) {
        startIdx = i;
        break;
      }
      var head = compact.match(articleRe);
      if (head && head[0] === needle) {
        startIdx = i;
        break;
      }
    }

    if (startIdx === -1) {
      for (var j = 0; j < items.length; j++) {
        var chunk = String(items[j].str || '').replace(/\s/g, '');
        if (findNeedleIndex(chunk, needle) !== -1) {
          startIdx = j;
          break;
        }
      }
    }

    if (startIdx === -1) return null;

    var endIdx = items.length - 1;
    for (var k = startIdx + 1; k < items.length; k++) {
      var next = String(items[k].str || '').replace(/\s/g, '');
      if (!next) continue;
      if (isChapterHeadingText(next)) {
        endIdx = k - 1;
        break;
      }
      var nextHead = next.match(articleRe);
      if (nextHead && nextHead[0] !== needle) {
        endIdx = k - 1;
        break;
      }
    }

    return trimArticleItemRange(items, { startIdx: startIdx, endIdx: endIdx });
  }

  function isBlankPdfItem(item) {
    return !String(item && item.str || '').replace(/\s/g, '');
  }

  function trimArticleItemRange(items, range) {
    if (!range || !items) return range;
    var startIdx = range.startIdx;
    var endIdx = range.endIdx;
    while (endIdx > startIdx && (isBlankPdfItem(items[endIdx]) || isChapterHeadingItem(items[endIdx]))) {
      endIdx--;
    }
    return { startIdx: startIdx, endIdx: endIdx };
  }

  function renderPdfPages(pdf, container, scrollEl, side, token) {
    if (!container || !pdf) return Promise.resolve();
    container.innerHTML = '';
    var chain = Promise.resolve();
    for (var pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      (function (num) {
        chain = chain.then(function () {
          if (pdfRenderTokens[side] !== token) return;
          return pdf.getPage(num).then(function (page) {
            var baseVp = page.getViewport({ scale: 1 });
            var scale = computePdfPageScale(baseVp, scrollEl);
            var vp = page.getViewport({ scale: scale });
            var wrap = document.createElement('div');
            wrap.className = 'comparison-pdf-page-wrap';
            wrap.setAttribute('data-pdf-page', String(num));
            wrap.setAttribute('data-pdf-scale', String(scale));
            var canvas = document.createElement('canvas');
            canvas.className = 'comparison-pdf-page';
            canvas.width = vp.width;
            canvas.height = vp.height;
            canvas.style.width = '100%';
            canvas.style.height = 'auto';
            wrap.appendChild(canvas);
            container.appendChild(wrap);
            return page.render({
              canvasContext: canvas.getContext('2d'),
              viewport: vp,
            }).promise.then(function () {
              wrap._pdfViewport = vp;
              wrap._pdfPage = page;
            });
          });
        });
      })(pageNum);
    }
    return chain;
  }

  function bindPdfResize(root, side, ctx) {
    if (pdfResizeBound[side]) return;
    var scrollEl = root.querySelector('[data-comparison-pdf-view="' + side + '"] .comparison-pdf-scroll');
    if (!scrollEl || typeof ResizeObserver === 'undefined') return;
    pdfResizeBound[side] = true;
    var timer = null;
    var observer = new ResizeObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var pdf = pdfDocCache[side];
        var container = root.querySelector('[data-comparison-pdf-container="' + side + '"]');
        if (!pdf || !container) return;
        var token = (pdfRenderTokens[side] || 0) + 1;
        pdfRenderTokens[side] = token;
        renderPdfPages(pdf, container, scrollEl, side, token).then(function () {
          if (isAnnotationScheme(root)) {
            maybeRefreshFileAnnotations(root);
          } else if (activeArticleHighlight[side]) {
            locateInPdfPreview(root, side, activeArticleHighlight[side]);
          }
        });
      }, 120);
    });
    observer.observe(scrollEl);
  }

  var ANALYZE_LABEL_START = '开始智能对比分析';
  var ANALYZE_LABEL_REDO = '重新分析';

  function resetPreviewLoadState(root) {
    root._previewLoadState = { left: 'loading', right: 'loading' };
  }

  function setPreviewLoadState(root, side, state) {
    if (!root) return;
    if (!root._previewLoadState) resetPreviewLoadState(root);
    root._previewLoadState[side] = state;
    if (typeof root._onPreviewLoadChange === 'function') {
      root._onPreviewLoadChange(root._previewLoadState);
    }
  }

  function arePreviewsReady(root) {
    var s = root && root._previewLoadState;
    return !!(s && s.left === 'ok' && s.right === 'ok');
  }

  function hasPreviewError(root) {
    var s = root && root._previewLoadState;
    return !!(s && (s.left === 'error' || s.right === 'error'));
  }

  function updateComparisonStatus(root, status, text) {
    if (!root) return;
    var el = root.querySelector('[data-comparison-status]');
    if (!el) return;
    el.textContent = text || '';
    el.setAttribute('data-status', status || 'idle');
  }

  function syncExportButton(root, btn, opts) {
    opts = opts || {};
    if (!btn) return;
    var show = !!opts.analyzed && !opts.analyzing;
    btn.hidden = !show;
    btn.disabled = !show;
  }

  function syncAnalyzeButton(root, btn, opts) {
    opts = opts || {};
    if (!btn) return;
    var analyzed = !!opts.analyzed;
    var analyzing = !!opts.analyzing;
    if (analyzing) {
      btn.disabled = true;
      btn.classList.add('is-analyzing');
      btn.textContent = '分析中…';
      return;
    }
    btn.classList.remove('is-analyzing');
    btn.textContent = analyzed ? ANALYZE_LABEL_REDO : ANALYZE_LABEL_START;
    btn.setAttribute('data-comparison-analyzed', analyzed ? '1' : '0');
    if (hasPreviewError(root)) {
      btn.disabled = true;
      btn.title = '制度原件加载失败，请下载原件查看或稍后重试';
    } else if (!arePreviewsReady(root)) {
      btn.disabled = true;
      btn.title = '制度原件加载中…';
    } else {
      btn.disabled = false;
      btn.title = '';
    }
  }

  function clearAnalysisResults(opts) {
    var root = opts.root;
    var resultEl = opts.resultEl;
    var resultBodyEl = opts.resultBodyEl;
    clearComparisonAnalysisState();
    if (resultEl) resultEl.classList.add('is-hidden');
    if (resultBodyEl) resultBodyEl.innerHTML = '';
    teardownComparisonUx(root);
    var workspace = root.querySelector('[data-comparison-workspace]');
    if (workspace) workspace.classList.remove('is-ai-scanning');
    var syncViewEl = root.querySelector('[data-comparison-sync-view]');
    if (syncViewEl) syncViewEl.classList.remove('is-analyzed');
    clearFileAnnotations(root);
    updateComparisonStatus(root, 'idle', '尚未分析');
  }

  function renderPdfPreview(root, side, ctx) {
    var pdfView = root.querySelector('[data-comparison-pdf-view="' + side + '"]');
    var container = root.querySelector('[data-comparison-pdf-container="' + side + '"]');
    var scrollEl = pdfView && pdfView.querySelector('.comparison-pdf-scroll');
    var loading = pdfView && pdfView.querySelector('[data-comparison-pdf-loading]');
    var docxView = root.querySelector('[data-comparison-docx-view="' + side + '"]');

    setPreviewLoadState(root, side, 'loading');
    hidePreviewLayers(root, side);
    if (docxView) docxView.hidden = true;
    if (pdfView) pdfView.hidden = false;
    if (container) container.innerHTML = '';
    if (loading) {
      loading.hidden = false;
      loading.classList.remove('is-error');
      loading.textContent = '正在加载 PDF 文档…';
    }

    var token = (pdfRenderTokens[side] || 0) + 1;
    pdfRenderTokens[side] = token;
    delete pdfDocCache[side];

    return ensurePdfJsReady().then(function () {
      return loadPdfBlob(ctx, side);
    }).then(function (blob) {
      return blob.arrayBuffer();
    }).then(function (data) {
      if (pdfRenderTokens[side] !== token) return null;
      return window.pdfjsLib.getDocument({ data: data }).promise;
    }).then(function (pdf) {
      if (!pdf || pdfRenderTokens[side] !== token) return;
      pdfDocCache[side] = pdf;
      if (loading) loading.hidden = true;
      bindPdfResize(root, side, ctx);
      setPreviewLoadState(root, side, 'ok');
      return renderPdfPages(pdf, container, scrollEl, side, token).then(function () {
        if (isAnnotationScheme(root)) {
          maybeRefreshFileAnnotations(root);
        } else if (activeArticleHighlight[side]) {
          locateInPdfPreview(root, side, activeArticleHighlight[side]);
        }
      });
    }).catch(function () {
      if (pdfRenderTokens[side] !== token) return;
      setPreviewLoadState(root, side, 'error');
      if (loading) {
        loading.hidden = false;
        loading.classList.add('is-error');
        loading.textContent = 'PDF 文档预览失败，请尝试重新上传或下载原件查看';
      }
    });
  }

  function loadWordBlob(ctx, side) {
    var buffer = side === 'left' ? ctx._leftFileBuffer : ctx._rightFileBuffer;
    if (buffer) {
      return Promise.resolve(new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      }));
    }

    var blobUrl = side === 'left' ? ctx._leftBlobUrl : ctx._rightBlobUrl;
    if (blobUrl) return fetchAsBlob(blobUrl);

    if (side === 'right' && window.COMPARISON_DEMO_BLOBS && window.COMPARISON_DEMO_BLOBS.branchDocx) {
      return Promise.resolve(base64ToBlob(
        window.COMPARISON_DEMO_BLOBS.branchDocx,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ));
    }

    var fileUrl = side === 'left'
      ? (ctx.leftFileUrl || DEMO_LEFT_FILE)
      : (ctx.rightFileUrl || DEMO_RIGHT_FILE);
    var rel = resolvePreviewFileSrc(fileUrl);
    var urls = [fileUrl, rel, '../assets/' + rel, 'assets/' + rel].filter(function (u, i, arr) {
      return u && u.indexOf('blob:') !== 0 && arr.indexOf(u) === i;
    });
    return tryFetchBlob(urls);
  }

  function ensureDocxPreviewReady() {
    if (!window.JSZip) return Promise.reject(new Error('JSZip missing'));
    if (!window.docx || typeof window.docx.renderAsync !== 'function') {
      return Promise.reject(new Error('docx-preview missing'));
    }
    return Promise.resolve();
  }

  function previewCacheKey(ctx, side) {
    var ext = side === 'left' ? ctx.leftFileExt : ctx.rightFileExt;
    var url = side === 'left' ? (ctx.leftFileUrl || '') : (ctx.rightFileUrl || '');
    var blob = side === 'left' ? (ctx._leftBlobUrl || '') : (ctx._rightBlobUrl || '');
    var buf = side === 'left' ? (ctx._leftFileBuffer ? 'buf' : '') : (ctx._rightFileBuffer ? 'buf' : '');
    var name = side === 'left' ? ctx.leftFileName : ctx.rightFileName;
    return side + '|' + ext + '|' + url + '|' + blob + '|' + buf + '|' + name;
  }

  function renderWordPreview(root, side, ctx) {
    var pdfView = root.querySelector('[data-comparison-pdf-view="' + side + '"]');
    var docxView = root.querySelector('[data-comparison-docx-view="' + side + '"]');
    var container = root.querySelector('[data-comparison-docx-container="' + side + '"]');
    var loading = docxView && docxView.querySelector('[data-comparison-docx-loading]');

    setPreviewLoadState(root, side, 'loading');
    if (pdfView) pdfView.hidden = true;
    if (docxView) docxView.hidden = false;
    if (container) container.innerHTML = '';
    if (loading) {
      loading.hidden = false;
      loading.classList.remove('is-error');
      loading.textContent = '正在加载 Word 文档…';
    }

    return ensureDocxPreviewReady().then(function () {
      return loadWordBlob(ctx, side);
    }).then(function (blob) {
      if (!container) throw new Error('docx container missing');
      if (loading) loading.hidden = true;
      return window.docx.renderAsync(blob, container, null, {
        className: 'docx',
        inWrapper: true,
        ignoreWidth: true,
        ignoreHeight: false,
        renderHeaders: false,
        renderFooters: false,
        renderFootnotes: false,
        renderEndnotes: false,
        breakPages: true,
      }).then(function () {
        container.querySelectorAll('header.docx, footer.docx').forEach(function (el) {
          if (!String(el.textContent || '').replace(/\s/g, '')) el.remove();
        });
        container.querySelectorAll('section.docx').forEach(function (section) {
          if (!String(section.textContent || '').replace(/\s/g, '')) section.remove();
        });
        var wrapper = container.querySelector('.docx-wrapper');
        if (wrapper) {
          wrapper.style.width = '100%';
          wrapper.style.maxWidth = '100%';
        }
        container.querySelectorAll('section.docx').forEach(function (section) {
          section.style.width = '100%';
          section.style.maxWidth = '100%';
          section.style.margin = '0';
        });
        container.querySelectorAll('section.docx > article').forEach(function (article) {
          article.style.width = '100%';
          article.style.maxWidth = 'none';
        });
        setPreviewLoadState(root, side, 'ok');
        maybeRefreshFileAnnotations(root);
      });
    }).catch(function (err) {
      setPreviewLoadState(root, side, 'error');
      if (loading) {
        loading.hidden = false;
        loading.classList.add('is-error');
        loading.textContent = 'Word 文档预览失败，请尝试重新上传或下载原件查看';
      }
    });
  }

  function updateFilePreviewFrames(root, ctx) {
    if (!root || !ctx) return;
    ['left', 'right'].forEach(function (side) {
      var ext = normalizeFileExt(side === 'left' ? ctx.leftFileExt : ctx.rightFileExt);
      var pane = root.querySelector('[data-comparison-preview-pane="' + side + '"]');
      var cacheKey = previewCacheKey(ctx, side);

      if (ext === 'pdf') {
        if (pane && pane.getAttribute('data-pdf-cache') === cacheKey) {
          setPreviewLoadState(root, side, 'ok');
          return;
        }
        if (pane) {
          pane.setAttribute('data-pdf-cache', cacheKey);
          pane.removeAttribute('data-docx-cache');
        }
        renderPdfPreview(root, side, ctx);
        return;
      }

      if (pane) pane.removeAttribute('data-pdf-cache');
      if (pane && pane.getAttribute('data-docx-cache') === cacheKey) {
        setPreviewLoadState(root, side, 'ok');
        return;
      }
      if (pane) pane.setAttribute('data-docx-cache', cacheKey);
      renderWordPreview(root, side, ctx);
    });
  }

  function normalizeContext(data) {
    data = data || {};
    var leftTitle = data.leftTitle || DEFAULT_CONTEXT.leftTitle;
    var rightTitle = data.rightTitle || DEFAULT_CONTEXT.rightTitle;
    var leftFileExt = normalizeFileExt(data.leftFileExt || DEFAULT_CONTEXT.leftFileExt);
    var rightFileExt = normalizeFileExt(data.rightFileExt || DEFAULT_CONTEXT.rightFileExt);
    return {
      leftTitle: leftTitle,
      rightTitle: rightTitle,
      leftDocNo: data.leftDocNo || DEFAULT_CONTEXT.leftDocNo,
      rightDocNo: data.rightDocNo || DEFAULT_CONTEXT.rightDocNo,
      leftIssuer: data.leftIssuer || DEFAULT_CONTEXT.leftIssuer,
      rightIssuer: data.rightIssuer || (data.dept ? '西南油气田分公司 · ' + data.dept : DEFAULT_CONTEXT.rightIssuer),
      leftDate: data.leftDate || DEFAULT_CONTEXT.leftDate,
      rightDate: data.rightDate || DEFAULT_CONTEXT.rightDate,
      leftStatus: data.leftStatus || '【有效】',
      rightStatus: data.rightStatus || data.status || '【有效】',
      leftFileExt: leftFileExt,
      rightFileExt: rightFileExt,
      leftFileName: data.leftFileName || buildFileName(leftTitle, leftFileExt),
      rightFileName: data.rightFileName || buildFileName(rightTitle, rightFileExt),
      leftFileUrl: data.leftFileUrl || null,
      rightFileUrl: data.rightFileUrl || null,
      _leftBlobUrl: data._leftBlobUrl || null,
      _rightBlobUrl: data._rightBlobUrl || null,
      _leftFileBuffer: data._leftFileBuffer || null,
      _rightFileBuffer: data._rightFileBuffer || null,
      regId: data.regId || '',
    };
  }

  function showAnalysisResults(opts) {
    var root = opts.root;
    var resultEl = opts.resultEl;
    var resultBodyEl = opts.resultBodyEl;
    var panelData = opts.panelData;
    var scroll = opts.scroll !== false;

    applyDocumentPanels(root, panelData, { analyzed: true, highlightDiff: true });
    initComparisonUx(root);
    if (root._uxScheme === 2) {
      if (resultEl) resultEl.classList.add('is-hidden');
      if (resultBodyEl) resultBodyEl.innerHTML = '';
      bindComparisonUI(root);
      focusDefaultSidebarDiff(root);
    } else {
      if (resultEl) resultEl.classList.remove('is-hidden');
      if (resultBodyEl) {
        resultBodyEl.innerHTML = renderResultHtml();
        bindComparisonUI(root);
      }
      if (scroll && resultEl && !isUxSchemeActive(root)) {
        resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
    updateComparisonStatus(root, 'done', '分析完成，可查看右侧差异清单');
  }

  function applyDocumentPanels(root, data, options) {
    if (!root) return null;
    options = options || {};
    var ctx = normalizeContext(data);
    var leftTitleEl = root.querySelector('[data-comparison-left-title]');
    var rightTitleEl = root.querySelector('[data-comparison-right-title]');
    var leftFileEl = root.querySelector('[data-comparison-left-file]');
    var rightFileEl = root.querySelector('[data-comparison-right-file]');
    var leftMetaEl = root.querySelector('[data-comparison-left-meta]');
    var rightMetaEl = root.querySelector('[data-comparison-right-meta]');
    var syncViewEl = root.querySelector('[data-comparison-sync-view]');
    var analyzed = !!options.analyzed;

    if (leftTitleEl) leftTitleEl.textContent = ctx.leftTitle;
    if (rightTitleEl) rightTitleEl.textContent = ctx.rightTitle;
    if (leftFileEl) leftFileEl.innerHTML = renderFileChipHtml(ctx.leftFileName, ctx.leftFileExt, 'left');
    if (rightFileEl) rightFileEl.innerHTML = renderFileChipHtml(ctx.rightFileName, ctx.rightFileExt, 'right');
    if (leftMetaEl) leftMetaEl.textContent = formatMetaLine(ctx, 'parent');
    if (rightMetaEl) rightMetaEl.textContent = formatMetaLine(ctx, 'branch');
    if (syncViewEl) syncViewEl.classList.toggle('is-analyzed', analyzed);
    root._comparisonCtx = ctx;
    resetPreviewLoadState(root);
    updateFilePreviewFrames(root, ctx);
    bindComparisonUI(root);
    return ctx;
  }

  function bindComparisonUI(root) {
    if (!root) return;
    bindResultInteraction(root);
  }

  function getDiffByMapId(mapId) {
    for (var i = 0; i < DEMO_DIFFS.length; i++) {
      if (DEMO_DIFFS[i].mapId === mapId) return DEMO_DIFFS[i];
    }
    return null;
  }

  function previewSideRole(side) {
    return side === 'left' ? 'parent' : 'branch';
  }

  function clearPreviewHighlights(root, side) {
    if (!root) return;
    if (!side) {
      clearPreviewHighlights(root, 'left');
      clearPreviewHighlights(root, 'right');
      return;
    }
    if (root._uxScheme === 5) return;
    var container = root.querySelector('[data-comparison-docx-container="' + side + '"]');
    if (container) {
      var layer = container.querySelector('.comparison-docx-highlight-layer');
      if (layer) layer.innerHTML = '';
    }
    root.querySelectorAll('[data-comparison-pdf-view="' + side + '"] .comparison-pdf-article-highlight').forEach(function (el) {
      el.remove();
    });
  }

  var ANNOTATION_INDEX_LABELS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];

  function isAnnotationScheme(root) {
    return !!(root && root._uxScheme === 5);
  }

  function clearFileAnnotations(root, side) {
    if (!root) return;
    if (!side) {
      clearFileAnnotations(root, 'left');
      clearFileAnnotations(root, 'right');
      return;
    }
    root.querySelectorAll('[data-comparison-pdf-view="' + side + '"] .comparison-file-annotation').forEach(function (el) {
      el.remove();
    });
    var container = root.querySelector('[data-comparison-docx-container="' + side + '"]');
    if (container) {
      var layer = container.querySelector('.comparison-docx-annotation-layer');
      if (layer) layer.innerHTML = '';
    }
  }

  function ensureDocxAnnotationLayer(container) {
    if (!container) return null;
    var layer = container.querySelector('.comparison-docx-annotation-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'comparison-docx-annotation-layer';
      layer.setAttribute('aria-hidden', 'true');
      container.appendChild(layer);
    }
    return layer;
  }

  function buildAnnotationMark(side, bounds, diff, index) {
    var mark = document.createElement('div');
    mark.className = 'comparison-file-annotation is-' + previewSideRole(side) + ' is-level-' + diff.level;
    mark.setAttribute('data-annotation-map-id', diff.mapId);
    mark.setAttribute('role', 'button');
    mark.setAttribute('tabindex', '0');
    mark.setAttribute('title', diff.clauseName + ' · ' + diff.levelLabel);
    mark.style.top = bounds.top + 'px';
    mark.style.left = bounds.left + 'px';
    mark.style.width = bounds.width + 'px';
    mark.style.height = bounds.height + 'px';
    var badge = document.createElement('span');
    badge.className = 'comparison-file-annotation-badge';
    badge.textContent = (ANNOTATION_INDEX_LABELS[index] || String(index + 1)) + ' ' + diff.levelLabel;
    mark.appendChild(badge);
    return mark;
  }

  function paintDocxFileAnnotation(root, side, articleNum, diff, index) {
    var container = root.querySelector('[data-comparison-docx-container="' + side + '"]');
    var layer = ensureDocxAnnotationLayer(container);
    var hit = findDocxArticleNode(container, articleNum);
    if (!layer || !hit || !container) return false;

    var scrollEl = container.closest('.comparison-docx-scroll') || container.parentElement;
    var top = scrollEl ? getNodeContentTop(hit, scrollEl) : getOffsetInContainer(hit, container);
    var bounds = {
      top: top,
      left: 8,
      width: Math.max(container.clientWidth - 16, hit.offsetWidth || 0),
      height: Math.max(hit.offsetHeight || 0, hit.getBoundingClientRect().height, 32),
    };
    layer.appendChild(buildAnnotationMark(side, bounds, diff, index));
    return true;
  }

  function paintPdfFileAnnotation(root, side, articleNum, diff, index) {
    var pdf = pdfDocCache[side];
    if (!pdf || !window.pdfjsLib) return Promise.resolve(false);

    return searchArticleInPdf(pdf, articleNum).then(function (found) {
      if (!found) return false;
      var container = root.querySelector('[data-comparison-pdf-container="' + side + '"]');
      var wraps = container ? container.querySelectorAll('.comparison-pdf-page-wrap') : [];
      var wrap = wraps[found.pageNum - 1];
      var canvas = wrap ? wrap.querySelector('.comparison-pdf-page') : null;
      if (!wrap || !canvas) return false;

      return findArticleRegionOnPage(found.page, canvas, wrap._pdfViewport, articleNum).then(function (bounds) {
        if (!bounds) {
          bounds = { top: 0, left: 8, width: canvas.clientWidth - 16, height: 48 };
        }
        wrap.appendChild(buildAnnotationMark(side, bounds, diff, index));
        return true;
      });
    }).catch(function () {
      return false;
    });
  }

  function paintSingleFileAnnotation(root, side, articleNum, diff, index) {
    if (!articleNum) return Promise.resolve(false);
    if (isPdfPreviewSide(root, side)) {
      return paintPdfFileAnnotation(root, side, articleNum, diff, index);
    }
    return Promise.resolve(paintDocxFileAnnotation(root, side, articleNum, diff, index));
  }

  function paintAllFileAnnotations(root) {
    if (!isAnnotationScheme(root)) return Promise.resolve();
    clearFileAnnotations(root);
    var jobs = DEMO_DIFFS.map(function (diff, index) {
      var chain = Promise.resolve();
      if (diff.parentArticles && diff.parentArticles[0]) {
        chain = chain.then(function () {
          return paintSingleFileAnnotation(root, 'left', diff.parentArticles[0], diff, index);
        });
      }
      if (diff.branchArticles && diff.branchArticles[0]) {
        chain = chain.then(function () {
          return paintSingleFileAnnotation(root, 'right', diff.branchArticles[0], diff, index);
        });
      }
      return chain;
    });
    return Promise.all(jobs).then(function () {
      var idx = typeof root._uxDiffIndex === 'number' ? root._uxDiffIndex : 0;
      var diff = DEMO_DIFFS[idx];
      if (diff) setActiveFileAnnotation(root, diff.mapId, false);
    });
  }

  function maybeRefreshFileAnnotations(root) {
    if (!isAnnotationScheme(root)) return;
    paintAllFileAnnotations(root);
  }

  function scrollToAnnotationMark(root, side, mapId) {
    var scrollEl = getPreviewScrollEl(root, side);
    if (!scrollEl || !mapId) return;
    var mark = root.querySelector(
      '[data-comparison-pdf-view="' + side + '"] [data-annotation-map-id="' + mapId + '"],' +
      '[data-comparison-docx-container="' + side + '"] [data-annotation-map-id="' + mapId + '"]'
    );
    if (!mark) return;

    var markTop;
    if (isPdfPreviewSide(root, side)) {
      var wrap = mark.closest('.comparison-pdf-page-wrap');
      markTop = getNodeContentTop(wrap, scrollEl) + (parseFloat(mark.style.top) || 0);
    } else {
      markTop = parseFloat(mark.style.top) || getNodeContentTop(mark, scrollEl);
    }
    scrollEl.scrollTop = Math.max(0, markTop - 64);
  }

  function setActiveFileAnnotation(root, mapId, scrollTo) {
    if (!root) return;
    root.querySelectorAll('.comparison-file-annotation').forEach(function (el) {
      var active = !!mapId && el.getAttribute('data-annotation-map-id') === mapId;
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-dimmed', !!mapId && !active);
    });
    if (scrollTo !== false && mapId) {
      scrollToAnnotationMark(root, 'left', mapId);
      scrollToAnnotationMark(root, 'right', mapId);
    }
  }

  function focusFileAnnotation(root, mapId) {
    if (!root || !mapId) return;
    setActiveTableLocate(root, mapId);
    setActiveFileAnnotation(root, mapId, true);
  }

  function normalizeArticleNeedle(articleNum) {
    return String(articleNum || '').replace(/\s/g, '');
  }

  function findNeedleIndex(compactText, needle) {
    if (!compactText || !needle) return -1;
    var from = 0;
    while (from < compactText.length) {
      var idx = compactText.indexOf(needle, from);
      if (idx === -1) return -1;
      if (idx === 0 || !/[一二三四五六七八九十百零〇\d]/.test(compactText.charAt(idx - 1))) return idx;
      from = idx + 1;
    }
    return -1;
  }

  function findDocxArticleNode(container, articleNum) {
    var needle = normalizeArticleNeedle(articleNum);
    if (!container || !needle) return null;

    var nodes = container.querySelectorAll('p.docx, section.docx p, article p');
    if (!nodes.length) nodes = container.querySelectorAll('p');

    var best = null;
    var bestScore = -1;
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var text = (node.textContent || '').replace(/\s/g, '');
      if (!text) continue;
      var score = -1;
      if (text.indexOf(needle) === 0) score = 100;
      else if (findNeedleIndex(text, needle) !== -1) score = 20;
      if (score > bestScore) {
        bestScore = score;
        best = node;
      }
    }
    return best;
  }

  function getOffsetInContainer(node, container) {
    if (!node || !container) return 0;
    var nodeRect = node.getBoundingClientRect();
    var containerRect = container.getBoundingClientRect();
    return nodeRect.top - containerRect.top;
  }

  function getScrollTopForNode(node, scrollEl, offset) {
    if (!node || !scrollEl) return 0;
    var nodeRect = node.getBoundingClientRect();
    var scrollRect = scrollEl.getBoundingClientRect();
    return scrollEl.scrollTop + nodeRect.top - scrollRect.top - (offset || 0);
  }

  function ensureDocxHighlightLayer(container) {
    if (!container) return null;
    var layer = container.querySelector('.comparison-docx-highlight-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'comparison-docx-highlight-layer';
      layer.setAttribute('aria-hidden', 'true');
      container.appendChild(layer);
    }
    return layer;
  }

  function getPreviewScrollEl(root, side) {
    if (isPdfPreviewSide(root, side)) {
      return root.querySelector('[data-comparison-pdf-view="' + side + '"] .comparison-pdf-scroll');
    }
    return root.querySelector('[data-comparison-docx-view="' + side + '"] .comparison-docx-scroll');
  }

  var locateTimer = null;
  var locateSeq = 0;

  function bringPreviewIntoView(root, callback, options) {
    options = options || {};
    if (!options.skipPageScroll) {
      var workspace = root.querySelector('[data-comparison-workspace]');
      if (workspace) {
        workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    window.clearTimeout(locateTimer);
    var seq = ++locateSeq;
    var delay = options.skipPageScroll ? 60 : 380;
    locateTimer = window.setTimeout(function () {
      if (seq !== locateSeq) return;
      if (typeof callback === 'function') callback();
    }, delay);
  }

  function scrollPreviewTo(root, side, top) {
    var scrollEl = getPreviewScrollEl(root, side);
    if (!scrollEl) return;
    var maxScroll = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
    scrollEl.scrollTop = Math.min(Math.max(0, top), maxScroll);
  }

  function articleStartPattern() {
    return /第[一二三四五六七八九十百零〇\d]+条/;
  }

  function chapterStartPattern() {
    return /第[一二三四五六七八九十百零〇\d]+章/;
  }

  function isChapterHeadingText(compact) {
    return !!(compact && chapterStartPattern().test(compact));
  }

  function isChapterHeadingItem(item) {
    var compact = String(item && item.str || '').replace(/\s/g, '');
    if (!compact) return false;
    if (isChapterHeadingText(compact)) return true;
    return compact === '附' || compact === '则';
  }

  function computePdfItemRect(item, viewport, canvas) {
    var util = window.pdfjsLib && window.pdfjsLib.Util;
    var scaleX = canvas.clientWidth / canvas.width;
    var scaleY = canvas.clientHeight / canvas.height;
    if (util && viewport && item.transform) {
      var tx = util.transform(viewport.transform, item.transform);
      var fontH = Math.hypot(tx[2], tx[3]) || item.height || 12;
      return {
        left: tx[4] * scaleX,
        top: (tx[5] - fontH) * scaleY,
        width: Math.max((item.width || fontH) * scaleX, 24),
        height: Math.max(fontH * scaleY, 16),
      };
    }
    var t = item.transform || [1, 0, 0, 1, 0, 0];
    var fontH = Math.max(Math.abs(t[0] || 0), Math.abs(t[3] || 0), item.height || 12);
    var w = item.width || fontH * String(item.str || '').length * 0.6;
    var yBottom = t[5];
    var top = (viewport.height - yBottom - fontH) * scaleY;
    return {
      left: t[4] * scaleX,
      top: top,
      width: Math.max(w * scaleX, 24),
      height: Math.max(fontH * scaleY, 16),
    };
  }

  function findArticleRegionOnPage(page, canvas, viewport, articleNum) {
    var needle = normalizeArticleNeedle(articleNum);
    if (!needle) return Promise.resolve(null);

    return page.getTextContent().then(function (tc) {
      var items = tc.items || [];
      var range = findArticleItemRange(items, needle);
      if (!range) return null;

      var vp = viewport || page.getViewport({ scale: 1 });
      var minTop = Infinity;
      var maxBottom = -Infinity;
      var hasContent = false;
      for (var k = range.startIdx; k <= range.endIdx; k++) {
        if (isBlankPdfItem(items[k])) continue;
        var rect = computePdfItemRect(items[k], vp, canvas);
        minTop = Math.min(minTop, rect.top);
        maxBottom = Math.max(maxBottom, rect.top + rect.height);
        hasContent = true;
      }
      if (!hasContent || !isFinite(minTop) || !isFinite(maxBottom)) return null;

      var padY = 4;
      return {
        top: Math.max(0, minTop - padY),
        left: 8,
        width: Math.max(canvas.clientWidth - 16, 24),
        height: Math.max(18, maxBottom - minTop + padY * 2),
        startIdx: range.startIdx,
      };
    });
  }

  function searchArticleInPdf(pdf, articleNum) {
    var needle = normalizeArticleNeedle(articleNum);
    if (!pdf || !needle) return Promise.resolve(null);

    function searchPage(pageNum) {
      if (pageNum > pdf.numPages) return Promise.resolve(null);
      return pdf.getPage(pageNum).then(function (page) {
        return page.getTextContent().then(function (tc) {
          var range = findArticleItemRange(tc.items || [], needle);
          if (!range) return searchPage(pageNum + 1);
          return {
            pageNum: pageNum,
            page: page,
            startIdx: range.startIdx,
          };
        });
      });
    }

    return searchPage(1);
  }

  function scrollPdfToBounds(scrollEl, wrap, bounds) {
    if (!scrollEl || !wrap || !bounds) return;
    var highlightTop = getNodeContentTop(wrap, scrollEl) + bounds.top;
    var highlightHeight = Math.max(bounds.height || 0, 32);
    var viewH = scrollEl.clientHeight;
    var maxScroll = Math.max(0, scrollEl.scrollHeight - viewH);
    var padding = Math.min(56, Math.max(32, viewH * 0.1));
    var ideal = highlightTop - padding;

    if (ideal <= maxScroll) {
      scrollEl.scrollTop = Math.max(0, ideal);
      return;
    }

    var anchor = highlightTop + highlightHeight * 0.35 - viewH * 0.28;
    scrollEl.scrollTop = Math.min(maxScroll, Math.max(0, anchor));
  }

  function normalizeArticleNums(articleNums) {
    if (!articleNums) return [];
    if (typeof articleNums === 'string') {
      if (articleNums.indexOf('|') >= 0) {
        return articleNums.split('|').filter(function (num) { return !!normalizeArticleNeedle(num); });
      }
      return normalizeArticleNeedle(articleNums) ? [articleNums] : [];
    }
    if (!Array.isArray(articleNums)) return [];
    return articleNums.filter(function (num) { return !!normalizeArticleNeedle(num); });
  }

  function applyPdfArticleHighlight(root, side, canvas, bounds, options) {
    options = options || {};
    var wrap = canvas.closest('.comparison-pdf-page-wrap');
    if (!wrap) return;
    if (!options.append) {
      wrap.querySelectorAll('.comparison-pdf-article-highlight').forEach(function (el) { el.remove(); });
    }

    var mark = document.createElement('div');
    mark.className = 'comparison-pdf-article-highlight is-' + previewSideRole(side);
    mark.setAttribute('data-article-highlight', side);
    if (options.articleNum) mark.setAttribute('data-article', options.articleNum);
    mark.style.top = bounds.top + 'px';
    mark.style.left = bounds.left + 'px';
    mark.style.width = bounds.width + 'px';
    mark.style.height = bounds.height + 'px';
    wrap.appendChild(mark);
  }

  function applyDocxArticleHighlight(container, targetNode, side) {
    var layer = ensureDocxHighlightLayer(container);
    if (!layer || !targetNode || !container) return;

    var scrollEl = container.closest('.comparison-docx-scroll') || container.parentElement;
    var top = scrollEl ? getNodeContentTop(targetNode, scrollEl) : getOffsetInContainer(targetNode, container);
    var left = 8;
    var width = Math.max(container.clientWidth - 16, targetNode.offsetWidth || 0);
    var height = Math.max(targetNode.offsetHeight || 0, targetNode.getBoundingClientRect().height, 32);

    var mark = document.createElement('div');
    mark.className = 'comparison-docx-article-highlight is-' + previewSideRole(side);
    mark.style.top = top + 'px';
    mark.style.left = left + 'px';
    mark.style.width = width + 'px';
    mark.style.height = height + 'px';
    layer.appendChild(mark);
  }

  function paintDocxHighlights(root, side, articleNums) {
    var nums = normalizeArticleNums(articleNums);
    var container = root.querySelector('[data-comparison-docx-container="' + side + '"]');
    if (!container || !nums.length) return false;

    clearPreviewHighlights(root, side);
    var painted = 0;
    nums.forEach(function (articleNum) {
      var hit = findDocxArticleNode(container, articleNum);
      if (hit) {
        applyDocxArticleHighlight(container, hit, side);
        painted++;
      }
    });
    return painted > 0;
  }

  function paintDocxHighlight(root, side, articleNum) {
    return paintDocxHighlights(root, side, articleNum ? [articleNum] : []);
  }

  function setActiveTableLocate(root, mapId, articleNum, side) {
    root.querySelectorAll('.comparison-diff-row-link.is-locate-active, .comparison-ux-sidebar-diff.is-locate-active').forEach(function (el) {
      el.classList.remove('is-locate-active');
    });
    root.querySelectorAll('.comparison-map-tag.is-locate-active').forEach(function (el) {
      el.classList.remove('is-locate-active');
    });
    if (mapId) {
      root.querySelectorAll('[data-diff-map-id="' + mapId + '"]').forEach(function (row) {
        row.classList.add('is-locate-active');
      });
      if (!articleNum) {
        var diff = getDiffByMapId(mapId);
        if (diff) {
          diff.parentArticles.forEach(function (num) {
            root.querySelectorAll('.comparison-map-tag.is-parent[data-article="' + num + '"]').forEach(function (el) {
              el.classList.add('is-locate-active');
            });
          });
          diff.branchArticles.forEach(function (num) {
            root.querySelectorAll('.comparison-map-tag.is-branch[data-article="' + num + '"]').forEach(function (el) {
              el.classList.add('is-locate-active');
            });
          });
        }
      }
    }
    if (articleNum && side) {
      var selector = '.comparison-map-tag[data-locate-side="' + side + '"][data-article="' + articleNum + '"]';
      root.querySelectorAll(selector).forEach(function (el) {
        el.classList.add('is-locate-active');
      });
    }
  }

  function locateInPdfPreview(root, side, articleNums) {
    var nums = normalizeArticleNums(articleNums);
    var pdf = pdfDocCache[side];
    if (!nums.length || !pdf || !window.pdfjsLib) return Promise.resolve(false);

    activeArticleHighlight[side] = nums.join('|');
    clearPreviewHighlights(root, side);

    var scrollEl = root.querySelector('[data-comparison-pdf-view="' + side + '"] .comparison-pdf-scroll');
    var container = root.querySelector('[data-comparison-pdf-container="' + side + '"]');
    var wraps = container ? container.querySelectorAll('.comparison-pdf-page-wrap') : [];
    var firstScroll = null;

    var jobs = nums.map(function (articleNum, index) {
      return searchArticleInPdf(pdf, articleNum).then(function (found) {
        if (!found) return null;
        var wrap = wraps[found.pageNum - 1];
        var canvas = wrap ? wrap.querySelector('.comparison-pdf-page') : null;
        if (!scrollEl || !canvas) return null;

        return findArticleRegionOnPage(found.page, canvas, wrap._pdfViewport, articleNum).then(function (bounds) {
          if (!bounds) {
            bounds = { top: 0, left: 8, width: canvas.clientWidth - 16, height: 48 };
          }
          if (index === 0) firstScroll = { scrollEl: scrollEl, wrap: wrap, bounds: bounds };
          applyPdfArticleHighlight(root, side, canvas, bounds, { append: true, articleNum: articleNum });
          return true;
        });
      }).catch(function () {
        return null;
      });
    });

    return Promise.all(jobs).then(function (results) {
      if (firstScroll) {
        scrollPdfToBounds(firstScroll.scrollEl, firstScroll.wrap, firstScroll.bounds);
      }
      return results.some(Boolean);
    });
  }

  function locateInDocxPreview(root, side, articleNums) {
    var nums = normalizeArticleNums(articleNums);
    var container = root.querySelector('[data-comparison-docx-container="' + side + '"]');
    var scrollEl = root.querySelector('[data-comparison-docx-view="' + side + '"] .comparison-docx-scroll');
    if (!nums.length || !container || !scrollEl) return false;

    activeArticleHighlight[side] = nums.join('|');

    var firstHit = findDocxArticleNode(container, nums[0]);
    if (!firstHit) return false;

    var targetTop = getNodeContentTop(firstHit, scrollEl) - 56;
    scrollPreviewTo(root, side, targetTop);

    window.setTimeout(function () {
      paintDocxHighlights(root, side, nums);
    }, 80);
    return true;
  }

  function isPdfPreviewSide(root, side) {
    var pdfView = root.querySelector('[data-comparison-pdf-view="' + side + '"]');
    return !!(pdfView && !pdfView.hidden);
  }

  function getNodeContentTop(node, scrollEl) {
    if (!node || !scrollEl) return 0;
    var top = 0;
    var el = node;
    while (el && el !== scrollEl) {
      top += el.offsetTop || 0;
      el = el.parentElement;
    }
    return top;
  }

  function locateArticlesInPreview(root, side, articleNums) {
    var nums = normalizeArticleNums(articleNums);
    if (!root || !nums.length) return;
    if (isPdfPreviewSide(root, side)) {
      locateInPdfPreview(root, side, nums);
      return;
    }
    locateInDocxPreview(root, side, nums);
  }

  function getDiffIndexByMapId(mapId) {
    for (var i = 0; i < DEMO_DIFFS.length; i++) {
      if (DEMO_DIFFS[i].mapId === mapId) return i;
    }
    return -1;
  }

  function isUxSchemeActive(root) {
    return !!(root && root._uxScheme >= 1 && root._uxScheme <= 5);
  }

  function scrollResultRowIntoView(root, mapId) {
    if (!root || !mapId) return;
    var row = root.querySelector('.comparison-diff-table [data-diff-map-id="' + mapId + '"]');
    if (row && typeof row.scrollIntoView === 'function') {
      row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function scrollSidebarItemIntoView(root, mapId) {
    if (!root || !mapId) return;
    var scrollEl = root.querySelector('[data-comparison-sidebar-diffs-scroll]');
    var item = root.querySelector('[data-comparison-ux-sidebar-diffs] [data-diff-map-id="' + mapId + '"]');
    if (!item) return;
    if (scrollEl && scrollEl.contains(item) && typeof item.scrollIntoView === 'function') {
      item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    if (typeof item.scrollIntoView === 'function') {
      item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function scrollToMapBlock(root, mapId, options) {
    options = options || {};
    if (!root || !mapId) return;
    var diff = getDiffByMapId(mapId);
    setActiveTableLocate(root, mapId);

    if (!diff) return;
    var idx = getDiffIndexByMapId(mapId);
    if (idx >= 0) root._uxDiffIndex = idx;

    var skipPage = !!options.skipPageScroll || isUxSchemeActive(root);
    var locateFn = function () {
      if (root._uxScheme === 5) {
        focusFileAnnotation(root, mapId);
        scrollResultRowIntoView(root, mapId);
        updateUxChrome(root);
        return;
      }
      locateArticlesInPreview(root, 'left', diff.parentArticles);
      locateArticlesInPreview(root, 'right', diff.branchArticles);
      if (options.scrollResultRow !== false && (root._uxScheme === 3 || options.scrollResultRow)) {
        scrollResultRowIntoView(root, mapId);
      }
      if (root._uxScheme === 2) {
        if (mapId) setSidebarDiffExpanded(root, mapId);
        scrollSidebarItemIntoView(root, mapId);
      }
      updateUxChrome(root);
    };

    bringPreviewIntoView(root, locateFn, { skipPageScroll: skipPage });
  }

  function locateArticleInPreview(root, side, articleNum, mapId) {
    if (!root || !articleNum) return;
    setActiveTableLocate(root, mapId || '', articleNum, side);
    var skipPage = isUxSchemeActive(root);
    if (mapId) {
      var idx = getDiffIndexByMapId(mapId);
      if (idx >= 0) root._uxDiffIndex = idx;
    }
    bringPreviewIntoView(root, function () {
      if (root._uxScheme === 5 && mapId) {
        focusFileAnnotation(root, mapId);
        updateUxChrome(root);
        return;
      }
      locateArticlesInPreview(root, side, [articleNum]);
      updateUxChrome(root);
    }, { skipPageScroll: skipPage });
  }

  var UX_SCHEME_STORAGE_KEY = 'comparison_ux_scheme_v1';

  function renderSidebarSummaryHtml() {
    var high = DEMO_DIFFS.filter(function (d) { return d.level === 'high'; }).length;
    var medium = DEMO_DIFFS.filter(function (d) { return d.level === 'medium'; }).length;
    var low = DEMO_DIFFS.filter(function (d) { return d.level === 'low'; }).length;
    return '<div class="comparison-ux-sidebar-summary">' +
      '<div class="comparison-result-tip comparison-ux-sidebar-tip">' +
      '<img src="../assets/img/logo.svg" alt="" class="comparison-result-tip-icon"><span>AI 已完成智能比对分析</span></div>' +
      '<div class="comparison-stat-pills comparison-ux-sidebar-pills">' +
      '<span class="comparison-stat-pill is-high">严重 ' + high + '</span>' +
      '<span class="comparison-stat-pill is-medium">中等 ' + medium + '</span>' +
      '<span class="comparison-stat-pill is-low">轻微 ' + low + '</span>' +
      '<span class="comparison-stat-pill is-total">共 ' + DEMO_DIFFS.length + ' 处</span></div></div>';
  }

  function renderSidebarMapRelationCell(d) {
    var parentTags = d.parentArticles.map(function (num) {
      return '<button type="button" class="comparison-map-tag is-parent" data-action="comparison-locate-article" data-locate-side="left" data-article="' + escapeHtml(num) + '" title="定位到上位制度 ' + escapeHtml(num) + '">' + escapeHtml(num) + '</button>';
    }).join('');
    var branchTags = d.branchArticles.map(function (num) {
      return '<button type="button" class="comparison-map-tag is-branch" data-action="comparison-locate-article" data-locate-side="right" data-article="' + escapeHtml(num) + '" title="定位到分公司制度 ' + escapeHtml(num) + '">' + escapeHtml(num) + '</button>';
    }).join('');
    return '<div class="comparison-map-cell is-sidebar-inline">' +
      (d.mapType ? '<span class="comparison-map-type">' + escapeHtml(d.mapType) + '</span>' : '') +
      '<div class="comparison-map-inline">' +
      '<div class="comparison-map-row"><span class="comparison-map-side-label is-parent">上位</span><span class="comparison-map-tags">' + parentTags + '</span></div>' +
      '<span class="comparison-map-arrow" aria-hidden="true">↔</span>' +
      '<div class="comparison-map-row"><span class="comparison-map-side-label is-branch">分公司</span><span class="comparison-map-tags">' + branchTags + '</span></div>' +
      '</div></div>';
  }

  function renderSidebarDiffCardHtml(d, index, expanded) {
    var stateClass = expanded ? ' is-expanded' : ' is-collapsed';
    return '<article class="comparison-ux-sidebar-diff comparison-diff-row-' + d.level + stateClass + '" data-diff-map-id="' + d.mapId + '">' +
      '<button type="button" class="comparison-ux-sidebar-diff-hd" data-action="comparison-sidebar-toggle" data-diff-map-id="' + d.mapId + '" aria-expanded="' + (expanded ? 'true' : 'false') + '">' +
      '<span class="comparison-ux-sidebar-diff-index">' + (index + 1) + '</span>' +
      '<span class="comparison-ux-sidebar-diff-name">' + escapeHtml(d.clauseName) + '</span>' +
      '<span class="comparison-level is-' + d.level + '">' + escapeHtml(d.levelLabel) + '</span>' +
      '<span class="comparison-ux-sidebar-diff-chevron" aria-hidden="true"></span></button>' +
      '<div class="comparison-ux-sidebar-diff-bd">' +
      '<div class="comparison-ux-sidebar-diff-map">' + renderSidebarMapRelationCell(d) + '</div>' +
      '<div class="comparison-ux-sidebar-diff-block"><div class="comparison-ux-sidebar-diff-label">上位制度</div><div class="comparison-td-text">' + d.parent + '</div></div>' +
      '<div class="comparison-ux-sidebar-diff-block"><div class="comparison-ux-sidebar-diff-label">分公司现状</div><div class="comparison-td-text">' + d.branch + '</div></div>' +
      '<p class="comparison-ux-sidebar-diff-suggestion"><strong>修订建议：</strong>' + escapeHtml(d.suggestion) + '</p></div></article>';
  }

  function setSidebarDiffExpanded(root, mapId) {
    if (!root) return;
    root.querySelectorAll('.comparison-ux-sidebar-diff').forEach(function (card) {
      var active = !!mapId && card.getAttribute('data-diff-map-id') === mapId;
      card.classList.toggle('is-expanded', active);
      card.classList.toggle('is-collapsed', !active);
      var hd = card.querySelector('.comparison-ux-sidebar-diff-hd');
      if (hd) hd.setAttribute('aria-expanded', active ? 'true' : 'false');
    });
  }

  function toggleSidebarDiffCard(root, mapId) {
    if (!root || !mapId) return;
    var card = root.querySelector('.comparison-ux-sidebar-diff[data-diff-map-id="' + mapId + '"]');
    if (!card) return;
    var idx = getDiffIndexByMapId(mapId);
    if (idx >= 0) root._uxDiffIndex = idx;
    if (card.classList.contains('is-expanded')) {
      card.classList.remove('is-expanded');
      card.classList.add('is-collapsed');
      var hd = card.querySelector('.comparison-ux-sidebar-diff-hd');
      if (hd) hd.setAttribute('aria-expanded', 'false');
      return;
    }
    setSidebarDiffExpanded(root, mapId);
    scrollToMapBlock(root, mapId, { skipPageScroll: true });
    scrollSidebarItemIntoView(root, mapId);
  }

  function renderSidebarReportHtml() {
    return '<div class="comparison-ux-sidebar-report">' +
      '<div class="comparison-report-card">' +
      '<div class="comparison-report-block-title comparison-report-main-title">分析报告</div>' +
      renderSidebarReportTabsHtml() +
      '</div></div>';
  }

  function renderSidebarResultHtml(expandedIndex) {
    var openIdx = typeof expandedIndex === 'number' ? expandedIndex : -1;
    return '<div class="comparison-ux-sidebar-head">' +
      renderSidebarSummaryHtml() +
      renderSidebarReportHtml() +
      '</div>' +
      '<div class="comparison-ux-sidebar-diffs-scroll" data-comparison-sidebar-diffs-scroll>' +
      '<div class="comparison-ux-sidebar-diffs">' +
      DEMO_DIFFS.map(function (d, i) {
        return renderSidebarDiffCardHtml(d, i, i === openIdx);
      }).join('') +
      '</div></div>';
  }

  function syncResultPanelForScheme(root, schemeNum) {
    var resultEl = root.querySelector('[data-comparison-result]');
    var resultBodyEl = root.querySelector('[data-comparison-result-body]');
    var resultHd = root.querySelector('.comparison-result-hd');
    if (!resultEl || !resultBodyEl) return;
    if (schemeNum === 2) {
      resultEl.classList.add('is-hidden');
      resultEl.classList.remove('is-scheme2-report');
      resultBodyEl.innerHTML = '';
      root._scheme2ReportActive = false;
      return;
    }
    resultEl.classList.remove('is-scheme2-report');
    if (resultHd) resultHd.textContent = '差异分析结果';
    if (root._scheme2ReportActive && schemeNum !== 4 && !resultEl.classList.contains('is-hidden')) {
      resultBodyEl.innerHTML = renderResultHtml();
      bindComparisonUI(root);
    }
    root._scheme2ReportActive = false;
  }

  function populateSidebarResult(root, expandedIndex) {
    var listEl = root.querySelector('[data-comparison-ux-sidebar-list]');
    if (!listEl) return;
    var openIdx = 0;
    if (typeof expandedIndex === 'number' && expandedIndex >= 0) {
      openIdx = expandedIndex;
    } else if (typeof root._uxDiffIndex === 'number' && root._uxDiffIndex >= 0) {
      openIdx = root._uxDiffIndex;
    }
    root._uxDiffIndex = openIdx;
    listEl.innerHTML = renderSidebarResultHtml(openIdx);
  }

  function focusDefaultSidebarDiff(root) {
    if (!root || root._uxScheme !== 2 || !DEMO_DIFFS.length) return;
    var syncView = root.querySelector('[data-comparison-sync-view]');
    if (!syncView || !syncView.classList.contains('is-analyzed')) return;
    var idx = typeof root._uxDiffIndex === 'number' ? root._uxDiffIndex : 0;
    idx = Math.max(0, Math.min(DEMO_DIFFS.length - 1, idx));
    root._uxDiffIndex = idx;
    populateSidebarResult(root, idx);
    updateUxChrome(root);
    window.setTimeout(function () {
      scrollToMapBlock(root, DEMO_DIFFS[idx].mapId, { skipPageScroll: true });
    }, 120);
  }

  function getResultInteractionPanel(root, target) {
    if (!root || !target) return null;
    var body = root.querySelector('[data-comparison-result-body]');
    if (body && body.contains(target)) return body;
    if (root._uxScheme === 2) {
      var sidebar = root.querySelector('[data-comparison-ux-sidebar-list]');
      if (sidebar && sidebar.contains(target)) return sidebar;
    }
    return null;
  }

  function renderReviewCardContent(diff, index) {
    if (!diff) return '';
    return '<div class="comparison-review-card-hd">' +
      '<span class="comparison-review-card-index">' + (index + 1) + ' / ' + DEMO_DIFFS.length + '</span>' +
      '<span class="comparison-level is-' + diff.level + '">' + escapeHtml(diff.levelLabel) + '</span>' +
      '<span class="comparison-review-card-name">' + escapeHtml(diff.clauseName) + '</span></div>' +
      '<div class="comparison-review-card-grid">' +
      '<div class="comparison-review-card-col"><div class="comparison-review-card-label">上位制度</div><div class="comparison-review-card-text comparison-td-text">' + diff.parent + '</div></div>' +
      '<div class="comparison-review-card-col"><div class="comparison-review-card-label">分公司现状</div><div class="comparison-review-card-text comparison-td-text">' + diff.branch + '</div></div></div>' +
      '<p class="comparison-review-card-suggestion"><strong>修订建议：</strong>' + escapeHtml(diff.suggestion) + '</p>';
  }

  function updateUxChrome(root) {
    if (!root || !isUxSchemeActive(root)) return;
    var index = typeof root._uxDiffIndex === 'number' ? root._uxDiffIndex : 0;
    var total = DEMO_DIFFS.length;
    var diff = DEMO_DIFFS[index];
    var mapId = diff ? diff.mapId : '';

    root.querySelectorAll('.comparison-ux-scheme-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', Number(btn.getAttribute('data-ux-scheme')) === root._uxScheme);
    });

    var floatInfo = root.querySelector('[data-comparison-ux-float-nav-info]');
    if (floatInfo && diff) {
      floatInfo.innerHTML = '<span class="comparison-ux-float-nav-name">' + escapeHtml(diff.clauseName) + '</span>' +
        '<span class="comparison-ux-float-nav-count">' + (index + 1) + ' / ' + total + '</span>' +
        '<span class="comparison-level is-' + diff.level + '">' + escapeHtml(diff.levelLabel) + '</span>';
    }

    root.querySelectorAll('[data-action="comparison-diff-prev"]').forEach(function (btn) {
      btn.disabled = index <= 0;
    });
    root.querySelectorAll('[data-action="comparison-diff-next"]').forEach(function (btn) {
      btn.disabled = index >= total - 1;
    });

    root.querySelectorAll('.comparison-ux-sidebar-diff, .comparison-ux-sidebar-item').forEach(function (item) {
      item.classList.toggle('is-active', item.getAttribute('data-diff-map-id') === mapId);
    });

    if (root._uxScheme === 2 && mapId) {
      setSidebarDiffExpanded(root, mapId);
    }

    var reviewMeta = root.querySelector('[data-comparison-review-meta]');
    if (reviewMeta) reviewMeta.textContent = (index + 1) + ' / ' + total;

    var reviewCard = root.querySelector('[data-comparison-review-card]');
    if (reviewCard && root._uxScheme === 4) {
      reviewCard.innerHTML = renderReviewCardContent(diff, index);
    }
  }

  function navigateDiffByIndex(root, index) {
    if (!root || !DEMO_DIFFS.length) return;
    var i = Math.max(0, Math.min(DEMO_DIFFS.length - 1, index));
    root._uxDiffIndex = i;
    if (root._uxScheme === 4) {
      var cardEl = root.querySelector('[data-comparison-review-card]');
      if (cardEl) cardEl.innerHTML = renderReviewCardContent(DEMO_DIFFS[i], i);
    }
    scrollToMapBlock(root, DEMO_DIFFS[i].mapId, { skipPageScroll: true, scrollResultRow: root._uxScheme === 3 || root._uxScheme === 5 });
  }

  function navigateDiffStep(root, delta) {
    var current = typeof root._uxDiffIndex === 'number' ? root._uxDiffIndex : 0;
    navigateDiffByIndex(root, current + delta);
  }

  function applyUxScheme(root, schemeNum) {
    if (!root) return;
    schemeNum = Number(schemeNum) || 1;
    root._uxScheme = schemeNum;
    try { sessionStorage.setItem(UX_SCHEME_STORAGE_KEY, String(schemeNum)); } catch (err) { /* ignore */ }

    root.classList.remove('is-ux-scheme-1', 'is-ux-scheme-2', 'is-ux-scheme-3', 'is-ux-scheme-4', 'is-ux-scheme-5');
    root.classList.add('is-ux-scheme-' + schemeNum);

    var floatNav = root.querySelector('[data-comparison-ux-float-nav]');
    var sidebar = root.querySelector('[data-comparison-ux-sidebar]');
    var reviewShell = root.querySelector('[data-comparison-review-shell]');
    var annotateBar = root.querySelector('[data-comparison-ux-annotate-bar]');
    var resultEl = root.querySelector('[data-comparison-result]');

    if (schemeNum !== 5) clearFileAnnotations(root);
    if (floatNav) floatNav.classList.toggle('is-hidden', schemeNum !== 1);
    if (sidebar) sidebar.classList.toggle('is-hidden', schemeNum !== 2);
    var zoneSplitter = root.querySelector('[data-comparison-splitter="sidebar"]');
    if (zoneSplitter) zoneSplitter.classList.toggle('is-hidden', schemeNum !== 2);
    if (reviewShell) reviewShell.classList.toggle('is-hidden', schemeNum !== 4);
    if (annotateBar) annotateBar.classList.toggle('is-hidden', schemeNum !== 5);
    if (resultEl) resultEl.classList.toggle('is-hidden', schemeNum === 4 || schemeNum === 2);

    if (typeof root._uxDiffIndex !== 'number') root._uxDiffIndex = 0;
    if (schemeNum === 2) {
      populateSidebarResult(root, root._uxDiffIndex);
    }
    syncResultPanelForScheme(root, schemeNum);

    updateUxChrome(root);

    if (schemeNum === 4) {
      var cardEl = root.querySelector('[data-comparison-review-card]');
      if (cardEl) {
        cardEl.innerHTML = renderReviewCardContent(DEMO_DIFFS[root._uxDiffIndex], root._uxDiffIndex);
      }
      document.body.classList.add('is-comparison-review-mode');
      window.setTimeout(function () {
        navigateDiffByIndex(root, root._uxDiffIndex);
      }, 80);
    } else {
      document.body.classList.remove('is-comparison-review-mode');
    }

    if (schemeNum === 5) {
      paintAllFileAnnotations(root).then(function () {
        var diff = DEMO_DIFFS[root._uxDiffIndex || 0];
        if (diff) focusFileAnnotation(root, diff.mapId);
      });
    }
  }

  var UX_SCHEME_DEFAULT = 2;
  var COMPARISON_RESIZE_STORAGE_KEY = 'comparison_resize_v1';
  var COMPARISON_RESIZE_LIMITS = {
    sidebar: { min: 300, max: 560, default: 380 },
    previewLeft: { min: 28, max: 72, default: 50 },
  };

  function readComparisonResizeState() {
    try {
      var raw = sessionStorage.getItem(COMPARISON_RESIZE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (err) {
      return {};
    }
  }

  function writeComparisonResizeState(state) {
    try {
      sessionStorage.setItem(COMPARISON_RESIZE_STORAGE_KEY, JSON.stringify(state || {}));
    } catch (err) { /* ignore */ }
  }

  function applyComparisonResizeState(root, state) {
    if (!root) return;
    state = state || {};
    var sidebarW = state.sidebarWidth || COMPARISON_RESIZE_LIMITS.sidebar.default;
    var previewLeft = state.previewLeftPct || COMPARISON_RESIZE_LIMITS.previewLeft.default;
    sidebarW = Math.max(COMPARISON_RESIZE_LIMITS.sidebar.min, Math.min(COMPARISON_RESIZE_LIMITS.sidebar.max, sidebarW));
    previewLeft = Math.max(COMPARISON_RESIZE_LIMITS.previewLeft.min, Math.min(COMPARISON_RESIZE_LIMITS.previewLeft.max, previewLeft));
    root.style.setProperty('--cmp-sidebar-width', Math.round(sidebarW) + 'px');
    root.style.setProperty('--cmp-preview-left', previewLeft + '%');
    return { sidebarWidth: sidebarW, previewLeftPct: previewLeft };
  }

  function startComparisonSplitterDrag(splitter, onMove, onEnd) {
    if (!splitter) return;
    splitter.classList.add('is-dragging');
    document.body.classList.add('is-comparison-resizing');

    function onMouseMove(e) {
      e.preventDefault();
      onMove(e);
    }

    function onMouseUp(e) {
      splitter.classList.remove('is-dragging');
      document.body.classList.remove('is-comparison-resizing');
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      if (onEnd) onEnd(e);
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  function initComparisonResize(root) {
    if (!root || root._cmpResizeBound) return;
    root._cmpResizeBound = true;

    var resizeState = applyComparisonResizeState(root, readComparisonResizeState());

    var zoneSplitter = root.querySelector('[data-comparison-splitter="sidebar"]');
    if (zoneSplitter) {
      zoneSplitter.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        e.preventDefault();
        startComparisonSplitterDrag(zoneSplitter, function (ev) {
          var zone = root.querySelector('[data-comparison-preview-zone]');
          if (!zone) return;
          var rect = zone.getBoundingClientRect();
          var width = rect.right - ev.clientX - 8;
          resizeState.sidebarWidth = Math.round(Math.max(
            COMPARISON_RESIZE_LIMITS.sidebar.min,
            Math.min(COMPARISON_RESIZE_LIMITS.sidebar.max, width)
          ));
          applyComparisonResizeState(root, resizeState);
        }, function () {
          writeComparisonResizeState(resizeState);
        });
      });
    }

    var colSplitter = root.querySelector('[data-comparison-splitter="preview-columns"]');
    if (colSplitter) {
      colSplitter.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        e.preventDefault();
        startComparisonSplitterDrag(colSplitter, function (ev) {
          var preview = root.querySelector('.comparison-file-preview');
          if (!preview) return;
          var rect = preview.getBoundingClientRect();
          var pct = ((ev.clientX - rect.left) / rect.width) * 100;
          resizeState.previewLeftPct = Math.round(Math.max(
            COMPARISON_RESIZE_LIMITS.previewLeft.min,
            Math.min(COMPARISON_RESIZE_LIMITS.previewLeft.max, pct)
          ) * 10) / 10;
          applyComparisonResizeState(root, resizeState);
        }, function () {
          writeComparisonResizeState(resizeState);
        });
      });
    }
  }

  function initComparisonUx(root) {
    if (!root) return;
    if (typeof root._uxDiffIndex !== 'number') root._uxDiffIndex = 0;

    applyUxScheme(root, UX_SCHEME_DEFAULT);
    initComparisonResize(root);

    if (!root._cmpUxBound) {
      root._cmpUxBound = true;
      root.addEventListener('click', function (e) {
        var prevBtn = e.target.closest('[data-action="comparison-diff-prev"]');
        if (prevBtn && root.contains(prevBtn)) {
          e.preventDefault();
          e.stopPropagation();
          navigateDiffStep(root, -1);
          return;
        }
        var nextBtn = e.target.closest('[data-action="comparison-diff-next"]');
        if (nextBtn && root.contains(nextBtn)) {
          e.preventDefault();
          e.stopPropagation();
          navigateDiffStep(root, 1);
          return;
        }
        var exitBtn = e.target.closest('[data-action="comparison-review-exit"]');
        if (exitBtn && root.contains(exitBtn)) {
          e.preventDefault();
          e.stopPropagation();
          applyUxScheme(root, 3);
          return;
        }
        var anno = e.target.closest('.comparison-file-annotation');
        if (anno && root._uxScheme === 5 && root.contains(anno)) {
          e.preventDefault();
          e.stopPropagation();
          var annoMapId = anno.getAttribute('data-annotation-map-id');
          if (annoMapId) {
            var annoIdx = getDiffIndexByMapId(annoMapId);
            if (annoIdx >= 0) root._uxDiffIndex = annoIdx;
            scrollToMapBlock(root, annoMapId, { skipPageScroll: true, scrollResultRow: true });
          }
        }
      });
      root.addEventListener('keydown', function (e) {
        if (!isUxSchemeActive(root)) return;
        var anno = e.target.closest('.comparison-file-annotation');
        if (anno && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          anno.click();
          return;
        }
        if (root._uxScheme !== 1 && root._uxScheme !== 4) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          navigateDiffStep(root, -1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          navigateDiffStep(root, 1);
        }
      });
    }
  }

  function teardownComparisonUx(root) {
    if (!root) return;
    root._uxScheme = 0;
    root._uxDiffIndex = 0;
    document.body.classList.remove('is-comparison-review-mode');
    root.classList.remove('is-ux-scheme-1', 'is-ux-scheme-2', 'is-ux-scheme-3', 'is-ux-scheme-4', 'is-ux-scheme-5');
    clearFileAnnotations(root);
    ['[data-comparison-ux-float-nav]', '[data-comparison-ux-sidebar]', '[data-comparison-review-shell]', '[data-comparison-ux-annotate-bar]'].forEach(function (sel) {
      var el = root.querySelector(sel);
      if (el) el.classList.add('is-hidden');
    });
  }

  function renderReportCardHtml() {
    return '<div class="comparison-report-card">' +
      '<div class="comparison-report-label">分析报告</div>' +
      renderReportDimensionsHtml() +
      '</div>';
  }

  function renderMapRelationCell(d) {
    var parentTags = d.parentArticles.map(function (num) {
      return '<button type="button" class="comparison-map-tag is-parent" data-action="comparison-locate-article" data-locate-side="left" data-article="' + escapeHtml(num) + '" title="定位到上位制度 ' + escapeHtml(num) + '">' + escapeHtml(num) + '</button>';
    }).join('');
    var branchTags = d.branchArticles.map(function (num) {
      return '<button type="button" class="comparison-map-tag is-branch" data-action="comparison-locate-article" data-locate-side="right" data-article="' + escapeHtml(num) + '" title="定位到分公司制度 ' + escapeHtml(num) + '">' + escapeHtml(num) + '</button>';
    }).join('');
    return '<div class="comparison-map-cell">' +
      (d.mapType ? '<span class="comparison-map-type">' + escapeHtml(d.mapType) + '</span>' : '') +
      '<div class="comparison-map-row"><span class="comparison-map-side-label is-parent">上位</span><span class="comparison-map-tags">' + parentTags + '</span></div>' +
      '<div class="comparison-map-arrow" aria-hidden="true">↕</div>' +
      '<div class="comparison-map-row"><span class="comparison-map-side-label is-branch">分公司</span><span class="comparison-map-tags">' + branchTags + '</span></div></div>';
  }

  function renderClauseNameCell(d) {
    return '<div class="comparison-clause-name-cell">' +
      '<span class="comparison-clause-name">' + escapeHtml(d.clauseName) + '</span></div>';
  }

  function renderTruncatableCell(html) {
    return '<div class="comparison-td-text">' + html + '</div>';
  }

  function renderResultHtml() {
    var high = DEMO_DIFFS.filter(function (d) { return d.level === 'high'; }).length;
    var medium = DEMO_DIFFS.filter(function (d) { return d.level === 'medium'; }).length;
    var low = DEMO_DIFFS.filter(function (d) { return d.level === 'low'; }).length;
    var rows = DEMO_DIFFS.map(function (d) {
      return '<tr class="comparison-diff-row-' + d.level + ' comparison-diff-row-link" data-diff-map-id="' + d.mapId + '" tabindex="0" role="button" title="点击定位到上方原件对应条款">' +
        '<td class="col-clause-name">' + renderClauseNameCell(d) + '</td>' +
        '<td class="col-map-relation">' + renderMapRelationCell(d) + '</td>' +
        '<td class="col-parent-text">' + renderTruncatableCell(d.parent) + '</td>' +
        '<td class="col-branch-text">' + renderTruncatableCell(d.branch) + '</td>' +
        '<td class="col-level"><span class="comparison-level is-' + d.level + '">' + d.levelLabel + '</span></td></tr>';
    }).join('');

    return '<div class="comparison-result-summary">' +
      '<div class="comparison-result-tip"><img src="../assets/img/logo.svg" alt="" class="comparison-result-tip-icon"><span>AI 已完成智能比对分析</span></div>' +
      '<div class="comparison-stat-pills">' +
      '<span class="comparison-stat-pill is-high">严重 ' + high + '</span>' +
      '<span class="comparison-stat-pill is-medium">中等 ' + medium + '</span>' +
      '<span class="comparison-stat-pill is-low">轻微 ' + low + '</span>' +
      '<span class="comparison-stat-pill is-total">共 ' + DEMO_DIFFS.length + ' 处差异</span></div></div>' +
      '<div class="comparison-result-section">' +
      '<div class="comparison-result-section-hd">差异条款 <span class="comparison-result-section-tip">点击行或映射标签可定位到上方原件条款</span></div>' +
      '<div class="table-scroll"><table class="data-table comparison-diff-table"><thead><tr>' +
      '<th>差异条款</th><th>映射关系</th><th>上位制度规定</th><th>分公司现状</th><th>差异等级</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      renderReportCardHtml();
  }

  function bindResultInteraction(root) {
    if (!root || root._cmpResultBound) return;
    root._cmpResultBound = true;
    root.addEventListener('click', function (e) {
      if (!getResultInteractionPanel(root, e.target)) return;

      var tag = e.target.closest('[data-action="comparison-locate-article"]');
      if (tag) {
        e.preventDefault();
        e.stopPropagation();
        var row = tag.closest('[data-diff-map-id]');
        locateArticleInPreview(
          root,
          tag.getAttribute('data-locate-side'),
          tag.getAttribute('data-article'),
          row ? row.getAttribute('data-diff-map-id') : ''
        );
        return;
      }
      var toggleBtn = e.target.closest('[data-action="comparison-sidebar-toggle"]');
      if (toggleBtn) {
        e.preventDefault();
        e.stopPropagation();
        toggleSidebarDiffCard(root, toggleBtn.getAttribute('data-diff-map-id'));
        return;
      }
      var reportTab = e.target.closest('[data-action="comparison-report-tab"]');
      if (reportTab) {
        e.preventDefault();
        e.stopPropagation();
        switchReportTab(root, reportTab.getAttribute('data-report-tab'));
        return;
      }
      var row = e.target.closest('.comparison-diff-row-link[data-diff-map-id]');
      if (!row) return;
      e.preventDefault();
      e.stopPropagation();
      var mapId = row.getAttribute('data-diff-map-id');
      var idx = getDiffIndexByMapId(mapId);
      if (idx >= 0) root._uxDiffIndex = idx;
      scrollToMapBlock(root, mapId);
    });
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (!getResultInteractionPanel(root, e.target)) return;
      var toggleBtn = e.target.closest('[data-action="comparison-sidebar-toggle"]');
      if (toggleBtn) {
        e.preventDefault();
        toggleSidebarDiffCard(root, toggleBtn.getAttribute('data-diff-map-id'));
        return;
      }
      var reportTab = e.target.closest('[data-action="comparison-report-tab"]');
      if (reportTab) {
        e.preventDefault();
        switchReportTab(root, reportTab.getAttribute('data-report-tab'));
        return;
      }
      var row = e.target.closest('.comparison-diff-row-link[data-diff-map-id]');
      if (!row) return;
      e.preventDefault();
      var mapId = row.getAttribute('data-diff-map-id');
      var idx = getDiffIndexByMapId(mapId);
      if (idx >= 0) root._uxDiffIndex = idx;
      scrollToMapBlock(root, mapId);
    });
  }

  function renderProgressHtml() {
    return '<div class="comparison-ai-progress-inner">' +
      '<div class="comparison-ai-spinner"></div>' +
      '<div class="comparison-ai-progress-text" data-comparison-progress-text>' + ANALYZE_STEPS[0] + '</div>' +
      '<div class="comparison-ai-progress-bar"><div class="comparison-ai-progress-fill" data-comparison-progress-fill"></div></div>' +
      '<ul class="comparison-ai-steps">' + ANALYZE_STEPS.map(function (s, i) {
        return '<li class="comparison-ai-step' + (i === 0 ? ' is-active' : '') + '" data-step="' + i + '">' + s + '</li>';
      }).join('') + '</ul></div>';
  }

  function openProgressModal(progressEl) {
    if (!progressEl) return null;
    var modal = progressEl.closest('[data-comparison-progress-modal]');
    if (!modal) return null;
    progressEl.innerHTML = renderProgressHtml();
    modal.hidden = false;
    return modal;
  }

  function closeProgressModal(modal) {
    if (modal) modal.hidden = true;
  }

  function bindProgressSteps(progressEl, step) {
    if (!progressEl) return;
    var fill = progressEl.querySelector('[data-comparison-progress-fill]');
    var textEl = progressEl.querySelector('[data-comparison-progress-text]');
    var stepEls = progressEl.querySelectorAll('.comparison-ai-step');
    var pct = Math.min(100, Math.round((step / ANALYZE_STEPS.length) * 100));
    if (fill) fill.style.width = pct + '%';
    if (step < ANALYZE_STEPS.length) {
      if (textEl) textEl.textContent = ANALYZE_STEPS[step];
      stepEls.forEach(function (el, i) {
        el.classList.toggle('is-active', i === step);
        el.classList.toggle('is-done', i < step);
      });
    }
  }

  function runHeadlessAnalysis(opts) {
    opts = opts || {};
    var panelData = opts.panelData;
    var progressEl = opts.progressEl;
    var onComplete = opts.onComplete;
    var onCancel = opts.onCancel;
    var step = 0;
    var timer = null;
    var cancelled = false;

    if (progressEl) {
      progressEl.innerHTML = renderProgressHtml();
    }

    timer = setInterval(function () {
      if (cancelled) return;
      step++;
      bindProgressSteps(progressEl, step);
      if (step < ANALYZE_STEPS.length) return;
      clearInterval(timer);
      saveComparisonAnalysisState(panelData);
      if (onComplete) onComplete();
    }, 900);

    return function cancel() {
      if (cancelled) return;
      cancelled = true;
      clearInterval(timer);
      if (onCancel) onCancel();
    };
  }

  var COMPARISON_ANALYSIS_KEY = 'comparison_analysis_state';
  var COMPARISON_FILE_REVISION_KEY = 'comparison_file_revision';

  function getComparisonFileRevision(regId) {
    if (!regId) return 0;
    try {
      var map = JSON.parse(sessionStorage.getItem(COMPARISON_FILE_REVISION_KEY) || '{}');
      return Number(map[regId]) || 0;
    } catch (err) {
      return 0;
    }
  }

  function bumpComparisonFileRevision(regId) {
    if (!regId) return;
    try {
      var map = JSON.parse(sessionStorage.getItem(COMPARISON_FILE_REVISION_KEY) || '{}');
      map[regId] = (Number(map[regId]) || 0) + 1;
      sessionStorage.setItem(COMPARISON_FILE_REVISION_KEY, JSON.stringify(map));
    } catch (err) { /* ignore */ }
  }

  function buildComparisonFileFingerprint(ctx) {
    ctx = ctx || {};
    var regId = ctx.regId || '';
    return [
      regId,
      ctx.leftFileUrl || '',
      ctx.rightFileUrl || '',
      ctx.leftFileName || '',
      ctx.rightFileName || '',
      ctx.leftDocNo || '',
      ctx.rightDocNo || '',
      ctx.leftDate || '',
      ctx.rightDate || '',
      stripBookTitle(ctx.leftTitle),
      stripBookTitle(ctx.rightTitle),
      String(getComparisonFileRevision(regId)),
    ].join('\u0001');
  }

  function saveComparisonAnalysisState(ctx) {
    if (!ctx) return;
    sessionStorage.setItem(COMPARISON_ANALYSIS_KEY, JSON.stringify({
      analyzed: true,
      regId: ctx.regId || '',
      leftTitle: ctx.leftTitle || '',
      rightTitle: ctx.rightTitle || '',
      fileFingerprint: buildComparisonFileFingerprint(ctx),
    }));
  }

  function loadComparisonAnalysisState() {
    try {
      var raw = sessionStorage.getItem(COMPARISON_ANALYSIS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function clearComparisonAnalysisState() {
    sessionStorage.removeItem(COMPARISON_ANALYSIS_KEY);
  }

  function shouldRestoreComparisonAnalysis(state, ctx) {
    if (!state || !state.analyzed || !ctx) return false;
    if (state.fileFingerprint) {
      return state.fileFingerprint === buildComparisonFileFingerprint(ctx);
    }
    var currentRegId = ctx.regId || '';
    if (state.regId && currentRegId) return state.regId === currentRegId;
    if (!state.regId && !currentRegId) {
      return state.leftTitle === ctx.leftTitle && state.rightTitle === ctx.rightTitle;
    }
    return false;
  }

  function invalidateAnalysisForReg(regId) {
    if (!regId) return;
    bumpComparisonFileRevision(regId);
    var state = loadComparisonAnalysisState();
    if (state && state.regId === regId) clearComparisonAnalysisState();
  }

  window.ComparisonAI = {
    DEFAULT_CONTEXT: DEFAULT_CONTEXT,
    buildFileName: buildFileName,
    stripBookTitle: stripBookTitle,
    updateFilePreviewFrames: updateFilePreviewFrames,
    revokeFileUrls: function (ctx) {
      if (!ctx) return;
      if (ctx._leftBlobUrl) {
        URL.revokeObjectURL(ctx._leftBlobUrl);
        ctx._leftBlobUrl = null;
      }
      if (ctx._rightBlobUrl) {
        URL.revokeObjectURL(ctx._rightBlobUrl);
        ctx._rightBlobUrl = null;
      }
      ctx._leftFileBuffer = null;
      ctx._rightFileBuffer = null;
    },
    normalizeContext: normalizeContext,
    applyDocumentPanels: applyDocumentPanels,
    renderResultHtml: renderResultHtml,
    scrollToMapBlock: scrollToMapBlock,
    locateArticleInPreview: locateArticleInPreview,
    bindResultInteraction: bindResultInteraction,
    initComparisonUx: initComparisonUx,
    teardownComparisonUx: teardownComparisonUx,
    showAnalysisResults: showAnalysisResults,
    restoreAnalysisResults: function (opts) {
      showAnalysisResults(Object.assign({}, opts, { scroll: false }));
    },
    buildComparisonFileFingerprint: buildComparisonFileFingerprint,
    saveComparisonAnalysisState: saveComparisonAnalysisState,
    loadComparisonAnalysisState: loadComparisonAnalysisState,
    clearComparisonAnalysisState: clearComparisonAnalysisState,
    runHeadlessAnalysis: runHeadlessAnalysis,
    renderProgressHtml: renderProgressHtml,
    shouldRestoreComparisonAnalysis: shouldRestoreComparisonAnalysis,
    invalidateAnalysisForReg: invalidateAnalysisForReg,
    bumpComparisonFileRevision: bumpComparisonFileRevision,
    arePreviewsReady: arePreviewsReady,
    hasPreviewError: hasPreviewError,
    syncAnalyzeButton: syncAnalyzeButton,
    syncExportButton: syncExportButton,
    exportAnalysisReport: exportAnalysisReport,
    buildComparisonExportHtml: buildComparisonExportHtml,
    getComparisonExportFilename: getComparisonExportFilename,
    updateComparisonStatus: updateComparisonStatus,
    clearAnalysisResults: clearAnalysisResults,
    runAnalysis: function (opts) {
      var root = opts.root;
      var progressEl = opts.progressEl;
      var resultEl = opts.resultEl;
      var resultBodyEl = opts.resultBodyEl;
      var analyzeBtn = opts.analyzeBtn;
      var workspace = opts.workspace;
      var panelData = opts.panelData;
      var onComplete = opts.onComplete;
      var onCancel = opts.onCancel;

      var step = 0;
      var timer = null;
      var progressModal = openProgressModal(progressEl);
      var cancelled = false;

      syncAnalyzeButton(root, analyzeBtn, { analyzing: true });
      updateComparisonStatus(root, 'running', '正在智能比对分析…');
      workspace.classList.add('is-ai-scanning');
      resultEl.classList.add('is-hidden');

      var fill = progressEl.querySelector('[data-comparison-progress-fill]');
      var textEl = progressEl.querySelector('[data-comparison-progress-text]');
      var stepEls = progressEl.querySelectorAll('.comparison-ai-step');
      var cancelBtn = progressModal && progressModal.querySelector('[data-action="comparison-cancel-analysis"]');

      function cancel() {
        if (cancelled) return;
        cancelled = true;
        clearInterval(timer);
        closeProgressModal(progressModal);
        workspace.classList.remove('is-ai-scanning');
        var wasAnalyzed = analyzeBtn.getAttribute('data-comparison-analyzed') === '1';
        syncAnalyzeButton(root, analyzeBtn, { analyzed: wasAnalyzed });
        updateComparisonStatus(
          root,
          wasAnalyzed ? 'done' : 'idle',
          wasAnalyzed ? '分析完成，可查看差异清单与报告' : '已取消分析'
        );
        if (onCancel) onCancel();
      }

      if (cancelBtn) {
        cancelBtn.onclick = function (e) {
          e.preventDefault();
          cancel();
        };
      }

      timer = setInterval(function () {
        if (cancelled) return;
        step++;
        var pct = Math.min(100, Math.round((step / ANALYZE_STEPS.length) * 100));
        if (fill) fill.style.width = pct + '%';
        if (step < ANALYZE_STEPS.length) {
          if (textEl) textEl.textContent = ANALYZE_STEPS[step];
          stepEls.forEach(function (el, i) {
            el.classList.toggle('is-active', i === step);
            el.classList.toggle('is-done', i < step);
          });
        } else {
          clearInterval(timer);
          closeProgressModal(progressModal);
          workspace.classList.remove('is-ai-scanning');
          showAnalysisResults({
            root: root,
            resultEl: resultEl,
            resultBodyEl: resultBodyEl,
            panelData: panelData,
            scroll: true,
          });
          syncAnalyzeButton(root, analyzeBtn, { analyzed: true });
          if (onComplete) onComplete();
        }
      }, 900);

      return cancel;
    },
  };
})();
