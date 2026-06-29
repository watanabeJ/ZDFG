/**
 * 生成制度差异对比演示用 PDF / Word 原件（含中文正文）
 * 运行: node scripts/create-comparison-demo-files.js
 */
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { Document, Packer, Paragraph, TextRun, AlignmentType, HeadingLevel } = require('docx');

const OUT_DIR = path.join(__dirname, '..', 'assets', 'demo', 'comparison');

const PARENT_REG = {
  title: '中国石油天然气集团有限公司管理创新管理办法（暂行）',
  docNo: '中油企〔2020〕15号',
  issuer: '中国石油天然气集团有限公司',
  date: '2020年6月1日',
  chapters: [
    {
      title: '第一章  总  则',
      articles: [
        '第一条  为规范管理创新工作，建立健全管理创新长效机制，根据集团公司有关规定，制定本办法。',
        '第二条  本办法适用于集团公司总部各部门、各企事业单位管理创新活动的组织、申报、评审、推广和奖励等工作。',
      ],
    },
    {
      title: '第二章  管理职责',
      articles: [
        '第三条  各单位应建立全流程管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。',
        '第四条  归口管理部门负责制度体系建设、监督检查和业务指导，对执行偏差及时纠偏。',
        '第五条  所属单位应指定制度管理专岗，负责本单位制度的宣贯、执行和台账维护。',
      ],
    },
    {
      title: '第三章  运行与评估',
      articles: [
        '第六条  制度发布后应在 15 个工作日内完成宣贯培训，并留存培训记录备查。',
        '第七条  制度执行单位应每年至少开展一次有效性评估，形成书面报告并报归口部门备案。',
        '第八条  评估发现的问题应建立整改台账，明确整改措施、责任人和完成时限。',
      ],
    },
    {
      title: '第四章  审批与备案',
      articles: [
        '第九条  一般制度由归口部门审核、分管领导审批后发布；重要制度应提交总经理办公会审议。',
        '第十条  试行制度试行期限一般不超过 3 年，期满应评估修订或转为正式制度。',
        '第十一条  制度废止应说明废止原因，并同步清理相关配套文件和流程引用。',
        '第十二条  重大制度修订应报集团公司备案后方可发布实施。',
      ],
    },
    {
      title: '第五章  附  则',
      articles: [
        '第十三条  本办法由集团公司企管法规部负责解释。',
        '第十四条  本办法自发布之日起施行，原相关规定同时废止。',
      ],
    },
  ],
};

const BRANCH_REG = {
  title: '西南油气田分公司管理创新实施细则',
  docNo: '西南油〔2023〕28号',
  issuer: '西南油气田分公司 · 企管法规部',
  date: '2023年9月15日',
  chapters: [
    {
      title: '第一章  总  则',
      articles: [
        '第一条  为规范管理创新相关工作，根据集团公司有关规定和分公司实际，制定本办法。',
        '第二条  本办法所称管理创新，是指分公司各部门、所属单位在管理制度、流程机制等方面开展的改进与创新活动。',
        '第三条  本办法适用于分公司各部门、所属单位管理创新活动的组织、申报、评审、推广和奖励等工作。',
      ],
    },
    {
      title: '第二章  管理职责',
      articles: [
        '第四条  各单位应建立管理制度，明确归口部门、责任人和考核机制，将制度执行情况纳入年度绩效考核。',
        '第五条  归口管理部门负责制度体系建设、监督检查和业务指导；所属单位应指定制度管理专岗，负责宣贯、执行和台账维护。',
      ],
    },
    {
      title: '第三章  运行与评估',
      articles: [
        '第六条  制度发布后应在 15 个工作日内完成宣贯培训，并留存培训记录备查。',
        '第七条  制度执行单位应每两年开展一次有效性评估，形成书面报告并报归口部门备案。',
        '第八条  评估发现的问题应建立整改台账，明确整改措施、责任人和完成时限。',
      ],
    },
    {
      title: '第四章  审批与备案',
      articles: [
        '第九条  一般制度由归口部门审核、分管领导审批后发布；重要制度应提交总经理办公会审议。',
        '第十条  制度废止应说明废止原因，并同步清理相关配套文件和流程引用。',
        '第十一条  重大制度修订应报分公司备案后方可发布实施。',
      ],
    },
    {
      title: '第五章  附  则',
      articles: [
        '第十二条  本办法由分公司企管法规部负责解释。',
        '第十三条  本办法自发布之日起施行，原相关规定同时废止。',
        '第十四条  分公司所属单位可根据本办法制定实施细则，报分公司企管法规部备案。',
      ],
    },
  ],
};

function resolveChineseFont() {
  const candidates = [
    'C:/Windows/Fonts/simhei.ttf',
    'C:/Windows/Fonts/simsun.ttc',
    'C:/Windows/Fonts/msyh.ttc',
    'C:/Windows/Fonts/msyhbd.ttf',
  ];
  for (let i = 0; i < candidates.length; i++) {
    if (fs.existsSync(candidates[i])) return candidates[i];
  }
  return null;
}

function writePdf(reg, outFile) {
  return new Promise(function (resolve, reject) {
    const fontPath = resolveChineseFont();
    const doc = new PDFDocument({ size: 'A4', margin: 72, bufferPages: true });
    const stream = fs.createWriteStream(outFile);
    doc.pipe(stream);

    if (fontPath) {
      try { doc.font(fontPath); } catch (err) { /* fallback default */ }
    }

    doc.fontSize(20).text(reg.title, { align: 'center' });
    doc.moveDown(0.6);
    doc.fontSize(11).text('制度文号：' + reg.docNo, { align: 'center' });
    doc.text('发布机关：' + reg.issuer, { align: 'center' });
    doc.text('发布时间：' + reg.date, { align: 'center' });
    doc.moveDown(1.2);

    reg.chapters.forEach(function (chapter) {
      doc.fontSize(14).text(chapter.title, { align: 'center' });
      doc.moveDown(0.5);
      chapter.articles.forEach(function (article) {
        doc.fontSize(12).text(article, { align: 'justify', lineGap: 4 });
        doc.moveDown(0.35);
      });
      doc.moveDown(0.6);
    });

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

function para(text, opts) {
  opts = opts || {};
  return new Paragraph({
    alignment: opts.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
    spacing: { after: opts.after || 160, line: 360 },
    children: [
      new TextRun({
        text: text,
        bold: !!opts.bold,
        size: opts.size || 24,
        font: '宋体',
      }),
    ],
  });
}

function buildDocx(reg) {
  const children = [
    para(reg.title, { center: true, bold: true, size: 32, after: 200 }),
    para('制度文号：' + reg.docNo, { center: true, size: 22, after: 80 }),
    para('发布机关：' + reg.issuer, { center: true, size: 22, after: 80 }),
    para('发布时间：' + reg.date, { center: true, size: 22, after: 280 }),
  ];

  reg.chapters.forEach(function (chapter) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.CENTER,
        spacing: { before: 240, after: 160 },
        children: [new TextRun({ text: chapter.title, bold: true, size: 28, font: '黑体' })],
      })
    );
    chapter.articles.forEach(function (article) {
      children.push(para(article, { size: 24 }));
    });
  });

  return new Document({
    sections: [{ properties: {}, children: children }],
  });
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const parentPdf = path.join(OUT_DIR, 'parent.pdf');
  const branchDocx = path.join(OUT_DIR, 'branch.docx');
  const parentMeta = path.join(OUT_DIR, 'files-meta.json');

  await writePdf(PARENT_REG, parentPdf);
  const branchBuffer = await Packer.toBuffer(buildDocx(BRANCH_REG));
  fs.writeFileSync(branchDocx, branchBuffer);

  fs.writeFileSync(parentMeta, JSON.stringify({
    parent: { file: 'parent.pdf', ...PARENT_REG },
    branch: { file: 'branch.docx', ...BRANCH_REG },
  }, null, 2), 'utf8');

  const blobJs = path.join(__dirname, '..', 'assets', 'js', 'comparison-demo-blobs.js');
  const vendorDir = path.join(__dirname, '..', 'assets', 'vendor');
  const jszipSrc = path.join(__dirname, '..', 'node_modules', 'jszip', 'dist', 'jszip.min.js');
  const jszipDest = path.join(vendorDir, 'jszip.min.js');
  if (fs.existsSync(jszipSrc)) {
    fs.mkdirSync(vendorDir, { recursive: true });
    fs.copyFileSync(jszipSrc, jszipDest);
  }
  const parentB64 = fs.readFileSync(parentPdf).toString('base64');
  const branchB64 = fs.readFileSync(branchDocx).toString('base64');
  fs.writeFileSync(blobJs,
    '/* eslint-disable */\n' +
    '/** 由 scripts/create-comparison-demo-files.js 生成，供 file:// 下原件预览 */\n' +
    'window.COMPARISON_DEMO_BLOBS = {\n' +
    '  parentPdf: "' + parentB64 + '",\n' +
    '  branchDocx: "' + branchB64 + '",\n' +
    '};\n',
    'utf8'
  );

  const pdfjsSrc = path.join(__dirname, '..', 'node_modules', 'pdfjs-dist', 'build');
  const pdfMin = path.join(pdfjsSrc, 'pdf.min.js');
  const pdfWorker = path.join(pdfjsSrc, 'pdf.worker.min.js');
  if (fs.existsSync(pdfMin)) fs.copyFileSync(pdfMin, path.join(vendorDir, 'pdf.min.js'));
  if (fs.existsSync(pdfWorker)) fs.copyFileSync(pdfWorker, path.join(vendorDir, 'pdf.worker.min.js'));

  console.log('Created:', parentPdf, '(' + fs.statSync(parentPdf).size + ' bytes)');
  console.log('Created:', branchDocx, '(' + fs.statSync(branchDocx).size + ' bytes)');
  console.log('Created:', blobJs);
}

main().catch(function (err) {
  console.error(err);
  process.exit(1);
});
