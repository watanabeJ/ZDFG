const fs = require('fs');
const path = require('path');

const raw = require('../ui-ref/institutional-biz-resource-options.json').apiData[0].json.data
  .filter((d) => d.isShow === 1)
  .sort((a, b) => (a.viewIndex - b.viewIndex) || String(a.scName).localeCompare(String(b.scName), 'zh-CN'));

const plates = raw.filter((d) => d.scLevel === 1 && d.parentScId === '99999');

function buildChildren(parentId) {
  return raw
    .filter((d) => d.parentScId === parentId)
    .map((d) => ({
      id: d.scId,
      title: d.scName,
      children: buildChildren(d.scId),
    }));
}

const byPlate = {};
plates.forEach((p) => {
  byPlate[p.scName] = buildChildren(p.scId);
});

const titleToPlate = {};
function walkPlate(nodes, plateName) {
  nodes.forEach((node) => {
    titleToPlate[node.title] = plateName;
    if (node.children && node.children.length) walkPlate(node.children, plateName);
  });
}
Object.keys(byPlate).forEach((plateName) => {
  walkPlate(byPlate[plateName], plateName);
});

const allRoots = [];
Object.keys(byPlate).forEach((plateName) => {
  allRoots.push(...byPlate[plateName]);
});
allRoots.sort((a, b) => {
  const na = parseInt(String(a.title).match(/^(\d+)/)?.[1] || '999', 10);
  const nb = parseInt(String(b.title).match(/^(\d+)/)?.[1] || '999', 10);
  return na - nb || String(a.title).localeCompare(String(b.title), 'zh-CN');
});

const out = `(function (r) {
  r.BIZ_RESOURCE_PLATES = ${JSON.stringify(plates.map((p) => p.scName))};
  r.BIZ_RESOURCE_BY_PLATE = ${JSON.stringify(byPlate, null, 2)};
  r.BIZ_RESOURCE_TITLE_TO_PLATE = ${JSON.stringify(titleToPlate, null, 2)};
  r.BIZ_RESOURCE_ALL_ROOTS = ${JSON.stringify(allRoots, null, 2)};
  r.getBizResourceTree = function (plateName) {
    return (r.BIZ_RESOURCE_BY_PLATE && r.BIZ_RESOURCE_BY_PLATE[plateName]) || [];
  };
  r.getAllBizResourceRoots = function () {
    return r.BIZ_RESOURCE_ALL_ROOTS || [];
  };
  r.getBizResourcePlateByTitle = function (title) {
    return (r.BIZ_RESOURCE_TITLE_TO_PLATE && r.BIZ_RESOURCE_TITLE_TO_PLATE[title]) || '';
  };
})(typeof window !== 'undefined' ? window : globalThis);
`;

const outPath = path.join(__dirname, '..', 'assets', 'js', 'biz-resource-tree-data.js');
fs.writeFileSync(outPath, out, 'utf8');
console.log('wrote', outPath);
console.log('plates', plates.map((p) => p.scName));
Object.keys(byPlate).forEach((k) => {
  console.log(k, byPlate[k].length, 'roots');
});
