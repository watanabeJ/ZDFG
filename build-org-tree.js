const fs = require('fs');
const path = require('path');
const tree = fs.readFileSync(path.join(__dirname, 'ui-ref/org-tree-nested.json'), 'utf8').trim();
const out = '(function (r) { r.ORG_TREE_NESTED = ' + tree + '; })(typeof globalThis !== "undefined" ? globalThis : this);\n';
fs.writeFileSync(path.join(__dirname, 'assets/js/org-tree-data.js'), out);

function toTree(flatNodes) {
  if (!flatNodes.length) return null;
  const root = {
    title: flatNodes[0].title,
    checkbox: flatNodes[0].hasCheckbox,
    selectAll: flatNodes[0].selectAll,
    children: [],
  };
  const stack = [{ node: root, indent: flatNodes[0].indent }];
  for (let i = 1; i < flatNodes.length; i++) {
    const n = flatNodes[i];
    while (stack.length > 1 && stack[stack.length - 1].indent >= n.indent) stack.pop();
    const parent = stack[stack.length - 1].node;
    const child = {
      title: n.title,
      checkbox: n.hasCheckbox,
      selectAll: n.selectAll,
      children: [],
    };
    parent.children.push(child);
    stack.push({ node: child, indent: n.indent });
  }
  return root;
}

const unitRoot = toTree(nodes);
const companyOffice = {
  title: '公司机关',
  checkbox: false,
  selectAll: true,
  children: [
    '办公室', '发展计划部', '财务部', '人力资源部（党委组织部）', '生产运行部',
    '质量健康安全环保部', '科技信息部', '企管法规部', '审计部', '纪委办公室',
    '党委宣传部', '群团工作部', '气田开发管理部', '地球物理部', '工程技术部',
    '基建工程部', '营销部', '物资设备部', '市场开发部', '计划财务部', '物资采购管理部',
  ].map(function (t) {
    return { title: t, checkbox: true, selectAll: false, children: [] };
  }),
};

const tree = {
  root: '西南油气田公司',
  children: [companyOffice, unitRoot.children[0]],
};

fs.writeFileSync(path.join(__dirname, 'ui-ref/org-tree-nested.json'), JSON.stringify(tree, null, 2));
console.log('written org-tree-nested.json');
console.log('公司机关:', companyOffice.children.length, '所属单位 top:', unitRoot.children[0].children.length);
