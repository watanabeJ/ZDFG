const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';
const OUT = path.join(__dirname, 'ui-ref', 'modal-audit-full.json');

const PAGES = [
  ['#/zdSearch', 'zdSearch', ['文档预览', '关联关系', '评价反馈']],
  ['#/flowSearch', 'flowSearch', ['文档预览']],
  ['#/feedback', 'feedback', ['查看评价详情']],
  ['#/opinions', 'opinions', ['填写意见', '详情', '下载意见汇总表']],
  ['#/declaration', 'declaration', ['新建', '修订', '废止', '详情', '修改', '提交']],
  ['#/unitDeclaration', 'unitDeclaration', ['新建', '详情', '修改', '提交']],
  ['#/task', 'task', ['详情', '审批通过', '退回']],
  ['#/institutional', 'institutional', ['详情', '修改', '+新增制度', '修订', '作废']],
  ['#/capability', 'capability', ['修改', '新增', '新增业务板块']],
  ['#/greater', 'greater', ['详情', '修改', '作废', '+ 新增']],
  ['#/flow', 'flow', ['详情', '修改', '+ 新增', '作废']],
  ['#/rule', 'rule', ['详情', '修改', '删除', '+新增细则']],
  ['#/deptMain', 'deptMain', ['修改', '删除', '合并机构']],
  ['#/flowAnalysisPublish', 'flowAnalysisPublish', ['提交']],
  ['#/flowAnalysisHistory', 'flowAnalysisHistory', ['详情']],
  ['#/flowAnalysisSubmission', 'flowAnalysisSubmission', ['填报', '查看审查详情', '下载文件', '修改']],
  ['#/flowAnalysisSubmissionReview', 'flowAnalysisSubmissionReview', ['审查', '详情', '批量下载']],
  ['#/notice', 'notice', ['详情', '删除', '发布通知']],
  ['#/myNotice', 'myNotice', ['详情', '全部已读']],
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const report = {};

  for (const [route, id, actions] of PAGES) {
    report[id] = {};
    try {
      await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(3500);

      for (const actionText of actions) {
        await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(2500);
        try {
          const isToolbar = ['新建', '修订', '废止', '提交', '发布通知', '全部已读', '+ 新增', '+新增制度', '+新增细则', '新增业务板块', '合并机构', '批量下载', '+ 新增', '修订', '作废'].some(t => actionText.includes(t) || actionText === t);
          let clicked = false;
          if (isToolbar) {
            const btn = page.locator('button, .ant-btn, .btn, a').filter({ hasText: actionText }).first();
            if (await btn.count()) { await btn.click({ force: true, timeout: 5000 }); clicked = true; }
          } else {
            const link = page.locator('a, .action-link, button').filter({ hasText: actionText }).first();
            if (await link.count()) { await link.click({ force: true, timeout: 5000 }); clicked = true; }
          }
          if (!clicked) {
            report[id][actionText] = { found: false };
            continue;
          }
          await page.waitForTimeout(1800);
          const modal = await page.evaluate(() => {
            const m = document.querySelector('.ant-modal-content');
            const body = document.querySelector('.ant-modal-body');
            const labels = Array.from(body?.querySelectorAll('label, th, .ant-form-item-label') || [])
              .map(el => (el.getAttribute('title') || el.textContent || '').trim()).filter(t => t && t.length < 40);
            return {
              title: document.querySelector('.ant-modal-title')?.textContent?.trim() || null,
              width: m ? getComputedStyle(m).width : null,
              footer: document.querySelector('.ant-modal-footer')?.innerText?.trim() || null,
              labels: [...new Set(labels)].slice(0, 25),
              bodySnippet: body?.innerText?.substring(0, 600) || null,
              hasModal: !!m,
            };
          });
          report[id][actionText] = { found: true, ...modal };
          await page.keyboard.press('Escape');
          await page.waitForTimeout(500);
        } catch (e) {
          report[id][actionText] = { found: false, error: e.message.split('\n')[0] };
          await page.keyboard.press('Escape').catch(() => {});
        }
      }
    } catch (e) {
      report[id]._error = e.message;
    }
    console.log(id, 'done');
  }

  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  await browser.close();
  console.log('written', OUT);
})();
