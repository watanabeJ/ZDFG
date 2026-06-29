const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';
const OUT = path.join(__dirname, 'ui-ref', 'page-audit.json');

const PAGES = [
  ['#/cockpit', 'cockpit', []],
  ['#/zdSearch', 'zdSearch', ['文档预览', '关联关系', '评价反馈']],
  ['#/flowSearch', 'flowSearch', ['文档预览']],
  ['#/feedback', 'feedback', ['查看评价详情']],
  ['#/opinions', 'opinions', ['填写意见', '详情', '下载意见汇总表', '新增']],
  ['#/declaration', 'declaration', ['新建', '详情']],
  ['#/unitDeclaration', 'unitDeclaration', ['新建']],
  ['#/task', 'task', ['详情']],
  ['#/institutional', 'institutional', ['详情', '修改']],
  ['#/capability', 'capability', ['修改']],
  ['#/greater', 'greater', ['详情']],
  ['#/flow', 'flow', ['详情']],
  ['#/rule', 'rule', ['详情']],
  ['#/deptMain', 'deptMain', ['修改']],
  ['#/flowAnalysisPublish', 'flowAnalysisPublish', ['提交']],
  ['#/flowAnalysisHistory', 'flowAnalysisHistory', ['详情']],
  ['#/flowAnalysisSubmission', 'flowAnalysisSubmission', ['填报', '查看审查详情']],
  ['#/flowAnalysisSubmissionReview', 'flowAnalysisSubmissionReview', ['审查']],
  ['#/notice', 'notice', ['详情', '发布通知']],
  ['#/myNotice', 'myNotice', ['详情', '全部已读']],
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const report = {};

  for (const [route, id, actions] of PAGES) {
    report[id] = { route, actions: {}, errors: [] };
    try {
      await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(3500);
      report[id].title = await page.title().catch(() => '');
      report[id].hasData = await page.evaluate(() => {
        const rows = document.querySelectorAll('.data-table tbody tr, .reg-row, .ant-table-tbody tr');
        return Array.from(rows).some(r => !r.classList.contains('empty-row') && !r.classList.contains('ant-table-placeholder') && r.textContent.trim() && !/暂无数据/.test(r.textContent));
      });

      for (const actionText of actions) {
        try {
          if (actionText === '新增' || actionText === '新建' || actionText === '发布通知' || actionText === '全部已读' || actionText === '提交') {
            const btn = page.locator(`button:has-text("${actionText}"), .btn:has-text("${actionText}"), a:has-text("${actionText}")`).first();
            if (!(await btn.count())) {
              report[id].actions[actionText] = { found: false };
              continue;
            }
            await btn.click({ timeout: 8000 });
          } else {
            const link = page.locator(`a:has-text("${actionText}"), button:has-text("${actionText}"), .action-link:has-text("${actionText}")`).first();
            if (!(await link.count())) {
              report[id].actions[actionText] = { found: false };
              continue;
            }
            await link.click({ timeout: 8000 });
          }
          await page.waitForTimeout(1500);
          const modal = await page.evaluate(() => {
            const m = document.querySelector('.ant-modal-content');
            const body = document.querySelector('.ant-modal-body');
            return {
              title: document.querySelector('.ant-modal-title')?.textContent?.trim() || null,
              width: m ? getComputedStyle(m).width : null,
              bodySnippet: body?.innerText?.substring(0, 400) || null,
              footer: document.querySelector('.ant-modal-footer')?.innerText?.trim() || null,
              hasModal: !!m,
            };
          });
          report[id].actions[actionText] = { found: true, ...modal };
          await page.keyboard.press('Escape');
          await page.waitForTimeout(800);
        } catch (e) {
          report[id].actions[actionText] = { found: false, error: e.message };
          await page.keyboard.press('Escape').catch(() => {});
        }
      }
    } catch (e) {
      report[id].errors.push(e.message);
    }
    console.log(id, 'done');
  }

  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  await browser.close();
  console.log('written', OUT);
})();
