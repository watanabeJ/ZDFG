const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';
const OUT = path.join(__dirname, 'ui-ref', 'modal-field-types.json');

const CASES = [
  { route: '#/declaration', open: async (page) => {
    await page.locator('button, a').filter({ hasText: /^\+?\s*新建/ }).first().click({ force: true });
  }, name: 'declaration-new' },
  { route: '#/declaration', open: async (page) => {
    await page.locator('tr').first().locator('a, .action-link').filter({ hasText: '修订' }).first().click({ force: true });
  }, name: 'declaration-revise' },
  { route: '#/unitDeclaration', open: async (page) => {
    await page.locator('button, a').filter({ hasText: /^\+?\s*新建/ }).first().click({ force: true });
  }, name: 'unitDeclaration-new' },
  { route: '#/institutional', open: async (page) => {
    await page.locator('tr').first().locator('a, .action-link').filter({ hasText: '修改' }).first().click({ force: true });
  }, name: 'institutional-edit' },
  { route: '#/rule', open: async (page) => {
    await page.locator('tr').first().locator('.action-link, a').filter({ hasText: '修改' }).first().click({ force: true });
  }, name: 'rule-edit' },
  { route: '#/flow', open: async (page) => {
    await page.locator('button, a').filter({ hasText: '新增' }).first().click({ force: true });
  }, name: 'flow-add' },
  { route: '#/deptMain', open: async (page) => {
    await page.locator('button, a').filter({ hasText: '合并机构' }).first().click({ force: true });
  }, name: 'deptMain-merge' },
];

async function probeFields(page, modal) {
  const items = modal.locator('.ant-form-item');
  const count = await items.count();
  const results = [];
  for (let i = 0; i < count; i++) {
    const item = items.nth(i);
    const label = ((await item.locator('label').first().textContent().catch(() => '')) || '').replace(/\*/g, '').trim();
    const hasSelect = await item.locator('.ant-select').count() > 0;
    const hasPicker = await item.locator('.ant-input[readonly], input[readonly]').count() > 0;
    const hasInput = await item.locator('input:not([readonly]), textarea').count() > 0;
    const hasDate = await item.locator('.ant-picker').count() > 0;
    let controlType = 'static';
    if (hasSelect) controlType = 'ant-select';
    else if (hasDate) controlType = 'date-picker';
    else if (hasPicker) controlType = 'picker-input';
    else if (hasInput) controlType = 'input';

    let options = [];
    let pickerModal = false;
    if (controlType === 'ant-select') {
      try {
        await item.locator('.ant-select').first().click({ timeout: 3000 });
        await page.waitForTimeout(600);
        options = await page.evaluate(() => {
          const lists = Array.from(document.querySelectorAll('.ant-select-dropdown:not(.ant-select-dropdown-hidden)'));
          const list = lists[lists.length - 1];
          if (!list) return [];
          return Array.from(list.querySelectorAll('.ant-select-item-option-content')).map(el => el.textContent.trim()).filter(Boolean);
        });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
      } catch (_) {
        await page.keyboard.press('Escape').catch(() => {});
      }
    } else if (controlType === 'picker-input') {
      try {
        const before = await page.locator('.ant-modal-wrap').count();
        await item.locator('input[readonly]').first().click({ timeout: 3000 });
        await page.waitForTimeout(800);
        const after = await page.locator('.ant-modal-wrap').count();
        pickerModal = after > before;
        if (pickerModal) {
          const sub = page.locator('.ant-modal-wrap').last();
          const title = await sub.locator('.ant-modal-title').textContent().catch(() => '');
          const hasSearch = await sub.locator('input[placeholder*="搜索"], input[placeholder*="关键字"]').count() > 0;
          const hasCheckbox = await sub.locator('.ant-checkbox, input[type="checkbox"]').count() > 0;
          options = await sub.locator('.ant-checkbox-wrapper, .ant-tree-title, label').allTextContents().then(arr => arr.map(s => s.trim()).filter(Boolean).slice(0, 20));
          results.push({ label, controlType, pickerModal: true, pickerTitle: title.trim(), hasSearch, hasCheckbox, sampleOptions: [...new Set(options)].slice(0, 15) });
          await page.locator('.ant-modal-wrap').last().locator('.ant-modal-close').click().catch(() => page.keyboard.press('Escape'));
          await page.waitForTimeout(400);
          continue;
        }
      } catch (_) {
        await page.keyboard.press('Escape').catch(() => {});
      }
    }
    results.push({ label, controlType, options: [...new Set(options)] });
  }
  return results;
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const report = {};
  for (const c of CASES) {
    try {
      await page.goto(BASE + c.route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(2500);
      await page.evaluate(() => {
        document.querySelectorAll('button').forEach((b) => {
          if ((b.textContent || '').includes('知道了')) b.click();
        });
      });
      await page.waitForTimeout(400);
      await c.open(page);
      await page.waitForTimeout(2500);
      const modal = page.locator('.ant-modal-content').first();
      if (!(await modal.count())) {
        report[c.name] = { error: 'modal not found' };
        continue;
      }
      report[c.name] = await probeFields(page, modal);
      await page.keyboard.press('Escape');
      console.log(c.name, 'ok', report[c.name].length);
    } catch (e) {
      report[c.name] = { error: e.message.split('\n')[0] };
      console.log(c.name, 'err', report[c.name].error);
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  await browser.close();
  console.log('written', OUT);
})();
