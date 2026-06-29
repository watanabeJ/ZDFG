(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.SelectOptions = factory();
    root.OPTION_SETS = root.SelectOptions.OPTION_SETS;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var OPTION_SETS = {
    searchFieldType: ['全部', '制度名称', '制度文号', '正文'],
    departments: ['请选择', '办公室', '企管法规部', '人力资源部（党委组织部）', '四川川港燃气有限责任公司', '物资采购管理部', '气田开发管理部', '发展计划部', '工程技术部', '物资设备部', '财务部', '党委办公室', '对外合作部'],
    regDept: ['请选择归口部门', '办公室', '企管法规部', '人力资源部（党委组织部）', '发展计划部', '工程技术部', '物资采购管理部', '物资设备部', '财务部', '党委办公室', '四川川港燃气有限责任公司'],
    regCategory: ['请选择制度分类', '行政制度', '党建制度'],
    regCategoryShort: ['请选择', '行政制度', '党建制度'],
    regNature: ['请选择制度性质', '一般', '重要', '重大'],
    regStatusFilter: ['请选择制度状态', '有效', '作废'],
    bizModule: ['请选择业务模块', '战略管理', '核心业务', '管理支持', '党建业务'],
    flowBizModule: ['请选择业务模块', '战略管理', '核心业务', '管理支持'],
    bizPlate: ['请选择业务板块', '战略管理', '核心业务', '管理支持', '党建业务'],
    flowNature: ['请选择流程性质', '战略管理', '核心业务', '管理支持'],
    flowStatus: ['有效', '作废'],
    planType: ['请选择', '新建', '修订', '废止'],
    flowPlanType: ['请选择', '新建', '修订'],
    auditStatus: ['请选择', '待审核', '已通过', '已驳回'],
    taskType: ['请选择', '待审核', '已通过', '已驳回'],
    opinionStatus: ['请选择', '未开始', '进行中', '已结束'],
    noticeType: ['请选择', '通知公告', '文件通知', '提示信息'],
    noticeUsers: ['请选择用户', '毛云峰（50239169）', '刘晓蛟（99063020）', '李超（99022787）', '唐燕（99000001）'],
    institutionPickerDepts: ['请选择', '公司机关', '蜀南气矿', '重庆气矿', '企管法规部', '办公室', '人力资源部（党委组织部）', '气田开发管理部', '物资设备部', '质量健康安全环保部'],
    readStatus: ['请选择', '已读', '未读'],
    analysisStatus: ['请选择', '进行中', '已完成'],
    submitStatus: ['请选择', '审查中', '待填报', '退回', '已完成'],
    reviewStatus: ['请选择', '审查中', '待填报', '退回', '已完成'],
    validInvalid: ['有效', '无效'],
    year: ['2026', '2025', '2024'],
    staff: ['请选择', '唐燕', '张三', '李四'],
    declarationReason: [
      '请选择申报事由',
      '（一）制度缺失、不配套的',
      '（二）与其他制度内容冲突、相互抵触，且相关内容明显不合理的',
      '（三）与其他管理文件要求不一致，需要修订制度的',
      '（四）依据的法律法规、监管要求、上位制度已经调整变化的',
      '（五）管理机构、职责、权限、程序或要求已经发生变化的',
      '（六）落后于业务发展，内容老化的',
      '（七）操作性不够，难以执行的',
      '（八）其他需要制修订的',
    ],
    unitDeclarationReason: [
      '请选择申报事由',
      '（一）分公司或本单位战略、生产经营政策、管理制度发生重大调整',
      '（二）与发生分立、合并等资产、机构重组整合行为',
      '（三）新业务运行、重要信息系统建设与运行',
      '（四）国家法律法规、监管要求等发生重大调整',
      '（五）其他特殊情况',
    ],
    declarationDept: ['请选择', '办公室', '企管法规部', '人力资源部（党委组织部）', '发展计划部', '工程技术部', '物资采购管理部', '财务部', '物资设备部'],
    planDeptPicker: [
      '办公室',
      '发展计划部',
      '财务部',
      '人力资源部（党委组织部）',
      '生产运行部',
      '质量健康安全环保部',
      '科技信息部',
      '企管法规部',
      '审计部',
      '纪委办公室',
      '党委宣传部',
      '群团工作部',
      '气田开发管理部',
      '地球物理部',
      '工程技术部',
      '基建工程部',
      '营销部',
      '物资设备部',
      '市场开发部',
      '计划财务部',
      '物资采购管理部',
    ],
    orgTree: {
      root: '西南油气田公司',
      branches: [
        {
          name: '公司机关',
          selectAll: true,
          items: [
            '办公室', '发展计划部', '财务部', '人力资源部（党委组织部）', '生产运行部',
            '质量健康安全环保部', '科技信息部', '企管法规部', '审计部', '纪委办公室',
            '党委宣传部', '群团工作部', '气田开发管理部', '地球物理部', '工程技术部',
            '基建工程部', '营销部', '物资设备部', '市场开发部', '计划财务部', '物资采购管理部',
          ],
        },
        {
          name: '所属单位',
          selectAll: false,
          items: [
            '华油公司', '达州天然气分公司', '四川宝石花医疗管理有限公司', '川中油气矿',
            '四川川港燃气有限责任公司', '梁平分公司', '眉山营销部', '江安营销部',
            '渝川公司', '达州天然气公司', '华欣公司', '华坪分公司', '綦江分公司',
            '龙兴分公司', '万盛分公司', '生产保障中心', '管道（项目）管理部',
          ],
        },
      ],
    },
    createRule: ['请选择', '是', '否'],
    institutionLookup: [],
    institutionPickerLevels: ['请选择', '一级', '二级', '三级', '四级'],
    institutionPickerRows: [],
    flowPickerRows: [],
    flowPickerLevels: ['请选择', '分公司', '集团公司', '所属单位'],
    selectInstitution: ['选择制度'],
    selectFlow: ['选择流程'],
    institutionalNature: ['一般', '重要', '重大'],
    institutionalPublic: ['公开', '涉密'],
    institutionalDept: ['办公室', '发展计划部', '工程技术部', '企管法规部', '人力资源部（党委组织部）', '物资采购管理部', '物资设备部', '财务部', '党委办公室'],
    institutionalBizCapability: ['管理支持', '核心业务', '战略管理', '党建业务'],
    institutionalBizClassify: ['请选择业务分类', '战略管理', '核心业务', '管理支持', '党建业务'],
    institutionalBizResource: [
      '请选择业务能力类别',
      '1.公共管理',
      '2.规划计划',
      '3.项目建设',
      '4.油气勘探开发与新能源',
      '5.炼化销售',
      '6.人力资源管理',
      '7.财务管理',
      '8.科技创新',
      '9.物资装备',
    ],
    institutionalBizPlate: ['请选择', '战略管理', '核心业务', '管理支持', '党建业务'],
    ruleCategory: ['行政制度', '党建制度'],
    ruleCategoryPick: ['请选择', '行政制度', '党建制度'],
    ruleBizPlate: ['请选择', '战略管理', '核心业务', '管理支持', '党建业务'],
    ruleBizRuleName: ['请选择', '外自', '其它事项'],
    ruleOtherSourceInfo: ['存在', '不存在'],
    ruleCompileProgress: ['请选择', '编制中', '待审核', '已完成'],
    reviewResult: ['通过', '退回'],
    mergeOrgSource: ['请选择要合并的机构', '办公室', '企管法规部', '财务部', '人力资源部（党委组织部）', '发展计划部', '工程技术部'],
    mergeOrgTarget: ['请选择合并目标机构', '办公室', '企管法规部', '财务部', '人力资源部（党委组织部）', '发展计划部', '工程技术部'],
    opinionDept: ['请选择', '四川川港燃气有限责任公司', '企管法规部', '办公室', '物资采购管理部', '发展计划部', '工程技术部', '人力资源部（党委组织部）'],
    flowAnalysisUnit: ['请选择', '西南油气田公司/公司机关/企管法规部', '西南油气田公司/公司机关/办公室', '西南油气田公司/公司机关/财务部'],
    flowSubmitReview: ['请选择', '张三', '李四', '王五'],
    flowNatureValues: ['请选择', '战略管理', '核心业务', '管理支持'],
    bizPlateValues: ['请选择', '战略管理', '核心业务', '管理支持', '党建业务'],
    relatedPlan: ['请选择', '无'],
    ruleUnit: ['请选择细则单位', '办公室', '企管法规部', '四川川港燃气有限责任公司', '财务部', '物资设备部'],
    yesNo: ['是', '否'],
  };

  function mkOpts(key, selected) {
    return (OPTION_SETS[key] || []).map(function (o, i) {
      var sel = selected ? (o === selected ? ' selected' : '') : (i === 0 ? ' selected' : '');
      return '<option' + sel + '>' + o + '</option>';
    }).join('');
  }

  function mkSelect(key, cls, selected) {
    cls = cls || 'form-select';
    return '<select class="' + cls + '">' + mkOpts(key, selected) + '</select>';
  }

  function getOpts(key) {
    return OPTION_SETS[key] ? OPTION_SETS[key].slice() : [];
  }

  function getPickerRows(key) {
    return OPTION_SETS[key] ? OPTION_SETS[key].slice() : [];
  }

  function getOrgTree() {
    var g = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : {});
    if (g.ORG_TREE_NESTED) return g.ORG_TREE_NESTED;
    var tree = OPTION_SETS.orgTree;
    if (!tree) return { root: '西南油气田公司', children: [] };
    return {
      root: tree.root,
      children: (tree.branches || []).map(function (b) {
        return {
          title: b.name,
          checkbox: false,
          selectAll: !!b.selectAll,
          children: (b.items || []).map(function (item) {
            return { title: item, checkbox: true, selectAll: false, children: [] };
          }),
        };
      }),
    };
  }

  return {
    OPTION_SETS: OPTION_SETS,
    mkOpts: mkOpts,
    mkSelect: mkSelect,
    getOpts: getOpts,
    getPickerRows: getPickerRows,
    getOrgTree: getOrgTree,
  };
});
