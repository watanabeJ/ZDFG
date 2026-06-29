const http = require('http');

http.get('http://47.109.51.69:8121/assets/index-BriSoV2k.js', (res) => {
  let d = '';
  res.on('data', (c) => { d += c; });
  res.on('end', () => {
    const markers = ['label:"年度"', '填报截止时间', '选送填报人员', '导入模版', '公司业务流程适用情况表', '上 传', '提 交', 'findFillYears', 'userIds', 'bussFlowFile', 'deadlineTime', 'curYear'];
    markers.forEach((m) => {
      const i = d.indexOf(m);
      console.log('\n=== ' + m + ' @ ' + i + ' ===');
      if (i >= 0) console.log(d.slice(Math.max(0, i - 120), i + 280).replace(/\s+/g, ' '));
    });
    // extract upload component snippet
    const uploadIdx = d.indexOf('supportxls');
    const alt = d.indexOf('xlsx');
    console.log('\n=== xlsx contexts ===');
    [alt, d.indexOf('10M'), d.indexOf('10m')].forEach((i) => {
      if (i >= 0) console.log(d.slice(i - 100, i + 150).replace(/\s+/g, ' '));
    });
  });
}).on('error', console.error);
