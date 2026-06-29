const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';

async function resetModal(page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}

async function probeSelect(page, labelText) {
  const modal = page.locator('.ant-modal-content').first();
  const item = modal.locator('.ant-form-item').filter({ has: page.locator('label', { hasText: new RegExp('^\\s*' + labelText) }) });
  const n = await item.count();
  if (!n) return { label: labelText, error: 'not found' };

  const target = item.first();
  const beforeModals = await page.locator('.ant-modal-wrap').count();

  // try selector arrow / input area
  const selectors = [
    target.locator('.ant-select-selector'),
    target.locator('.ant-select'),
    target.locator('input[readonly]'),
  ];
  let clicked = false;
  for (const sel of selectors) {
    if (await sel.count()) {
      try {
        await sel.first().click({ force: true, timeout: 4000 });
        clicked = true;
        break;
      } catch (_) {}
    }
  }
  if (!clicked) return { label: labelText, error: 'click failed' };

  await page.waitForTimeout(1200);
  const afterModals = await page.locator('.ant-modal-wrap').count();

  if (afterModals > beforeModals) {
    const sub = page.locator('.ant-modal-wrap').last();
    const data = {
      label: labelText,
      ui: 'nested-modal',
      title: (await sub.locator('.ant-modal-title').textContent().catch(() => '')).trim(),
      hasSearch: await sub.locator('input[placeholder*="搜索"], input[placeholder*="关键字"]').count() > 0,
      items: await sub.evaluate(() => {
        return Array.from(document.querySelectorAll('.ant-modal-wrap:last-of-type .ant-checkbox-wrapper, .ant-modal-wrap:last-of-type .ant-tree-title'))
          .map(el => el.textContent.trim()).filter(Boolean);
      }),
    };
    await sub.locator('.ant-modal-close').click({ force: true }).catch(() => page.keyboard.press('Escape'));
    await page.waitForTimeout(500);
    return data;
  }

  const options = await page.evaluate(() => {
    const lists = Array.from(document.querySelectorAll('.ant-select-dropdown:not(.ant-select-dropdown-hidden)'));
    const list = lists[lists.length - 1];
    if (!list) return [];
    return Array.from(list.querySelectorAll('.ant-select-item-option-content')).map(el => el.textContent.trim()).filter(Boolean);
  });
  await resetModal(page);
  return { label: labelText, ui: 'dropdown', options: [...new Set(options)] };
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const report = {};

  const pages = [
    { route: '#/declaration', btn: /^\+?\s*新建/, fields: ['申报事由', '申报部门', '创建细则'] },
    { route: '#/declaration', btn: /修订/, rowAction: true, fields: ['旧制度名称', '申报部门', '创建细则'] },
    { route: '#/unitDeclaration', btn: /^\+?\s*新建/, fields: ['申报事由', '申报部门'] },
    { route: '#/institutional', btn: /修改/, rowAction: true, fields: ['制度分类', '制度性质', '业务流程', '归口部门', '上位制度', '业务能力类别'] },
    { route: '#/rule', btn: /修改/, rowAction: true, fields: ['隶属制度', '业务流程', '业务板块', '制度分类'] },
    { route: '#/flow', btn: /新增/, fields: ['业务板块', '流程性质', '归口部门'] },
    { route: '#/deptMain', btn: /合并机构/, fields: [] },
  ];

  for (const p of pages) {
    const key = p.route.replace('#/', '') + (p.rowAction ? '-row' : '-toolbar');
    report[key] = {};
    try {
      await page.goto(BASE + p.route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(2500);
      if (p.rowAction) {
        await page.locator('tbody tr').first().locator('a, .action-link').filter({ hasText: p.btn }).first().click({ force: true });
      } else {
        await page.locator('button, a, .action-link, .bar-main-left a').filter({ hasText: p.btn }).first().click({ force: true });
      }
      await page.waitForTimeout(2500);
      if (!(await page.locator('.ant-modal-content').count())) {
        report[key] = { error: 'no modal' };
        continue;
      }
      for (const f of p.fields) {
        report[key][f] = await probeSelect(page, f);
        console.log(key, f, report[key][f].ui || report[key][f].error, (report[key][f].options || report[key][f].items || []).slice(0, 3));
      }
      await resetModal(page);
    } catch (e) {
      report[key] = { error: e.message.split('\n')[0] };
    }
  }

  const out = path.join(__dirname, 'ui-ref', 'modal-fields-probe-v2.json');
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  await browser.close();
  console.log('written', out);
})();
