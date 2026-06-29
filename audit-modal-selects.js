const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';
const OUT = path.join(__dirname, 'ui-ref', 'modal-select-options.json');

const MODALS = [
  { route: '#/declaration', click: '+ 新建', name: 'declaration-new' },
  { route: '#/declaration', click: '修订', name: 'declaration-revise' },
  { route: '#/unitDeclaration', click: '+ 新建', name: 'unitDeclaration-new' },
  { route: '#/institutional', click: '修改', name: 'institutional-edit' },
  { route: '#/rule', click: '修改', name: 'rule-edit' },
  { route: '#/flow', click: '+ 新增', name: 'flow-add' },
  { route: '#/notice', click: '发布通知', name: 'notice-publish' },
  { route: '#/opinions', click: '新增', name: 'opinions-add' },
  { route: '#/flowAnalysisHistory', click: '详情', name: 'flowAnalysisHistory-detail' },
];

async function probeModalSelects(page, modalLocator) {
  const count = await modalLocator.locator('.ant-select').count();
  const results = [];
  for (let i = 0; i < count; i++) {
    const label = await modalLocator.locator('.ant-form-item').nth(i).locator('label').first().textContent().catch(() => '');
    const sel = modalLocator.locator('.ant-select').nth(i);
    let options = [];
    try {
      await sel.click({ timeout: 3000 });
      await page.waitForTimeout(500);
      options = await page.evaluate(() => {
        var lists = Array.from(document.querySelectorAll('.ant-select-dropdown:not(.ant-select-dropdown-hidden)'));
        var list = lists[lists.length - 1];
        if (!list) return [];
        return Array.from(list.querySelectorAll('.ant-select-item-option-content'))
          .map(el => el.textContent.trim()).filter(Boolean);
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    } catch (_) {
      await page.keyboard.press('Escape').catch(() => {});
    }
    results.push({
      label: (label || '').replace(/\*/g, '').trim(),
      options: [...new Set(options)],
    });
  }
  return results;
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const report = {};

  for (const m of MODALS) {
    try {
      await page.goto(BASE + m.route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(3000);
      const btn = page.locator('button, a, .action-link').filter({ hasText: m.click }).first();
      if (!(await btn.count())) {
        report[m.name] = { error: 'button not found' };
        continue;
      }
      await btn.click({ force: true });
      await page.waitForTimeout(2500);
      const modal = page.locator('.ant-modal-content');
      if (!(await modal.count())) {
        report[m.name] = { error: 'modal not found' };
        continue;
      }
      report[m.name] = await probeModalSelects(page, modal);
      await page.keyboard.press('Escape');
      console.log(m.name, 'done', report[m.name].length || 0);
    } catch (e) {
      report[m.name] = { error: e.message.split('\n')[0] };
    }
  }

  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  await browser.close();
  console.log('written', OUT);
})();
