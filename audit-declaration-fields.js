const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';
const OUT = path.join(__dirname, 'ui-ref', 'declaration-fields-probe.json');

async function clickFieldAndDescribe(page, labelText) {
  const modal = page.locator('.ant-modal-content').first();
  const item = modal.locator('.ant-form-item').filter({ has: page.locator('label', { hasText: labelText }) }).first();
  if (!(await item.count())) return { label: labelText, error: 'not found' };

  const beforeModals = await page.locator('.ant-modal-wrap').count();
  const control = item.locator('.ant-select, input[readonly], .ant-picker, input:not([type=hidden])').first();
  const tag = await control.evaluate(el => el.className + '|' + el.tagName).catch(() => '');

  try {
    await control.click({ timeout: 5000 });
    await page.waitForTimeout(1000);
  } catch (e) {
    return { label: labelText, tag, error: e.message.split('\n')[0] };
  }

  const afterModals = await page.locator('.ant-modal-wrap').count();
  const nestedModal = afterModals > beforeModals;

  let dropdownOptions = [];
  const dropdown = page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)').last();
  if (await dropdown.count()) {
    dropdownOptions = await dropdown.locator('.ant-select-item-option-content').allTextContents();
    dropdownOptions = dropdownOptions.map(s => s.trim()).filter(Boolean);
  }

  let nested = null;
  if (nestedModal) {
    const sub = page.locator('.ant-modal-wrap').last();
    nested = {
      title: (await sub.locator('.ant-modal-title').textContent().catch(() => '')).trim(),
      hasSearch: await sub.locator('input[placeholder*="搜索"], input[placeholder*="关键字"]').count() > 0,
      items: await sub.locator('.ant-checkbox-wrapper, .ant-tree-title, .ant-select-item-option-content, label span').allTextContents()
        .then(arr => [...new Set(arr.map(s => s.trim()).filter(s => s && s.length < 40))].slice(0, 25)),
    };
    await sub.locator('.ant-modal-close, button').filter({ hasText: '取消' }).first().click().catch(() => page.keyboard.press('Escape'));
    await page.waitForTimeout(500);
  } else {
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(300);
  }

  return {
    label: labelText,
    tag,
    nestedModal,
    dropdownOptions: [...new Set(dropdownOptions)],
    nested,
  };
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const report = {};

  await page.goto(BASE + '/#/declaration', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.locator('button, a').filter({ hasText: /^\+?\s*新建/ }).first().click({ force: true });
  await page.waitForTimeout(2500);

  for (const label of ['申报事由', '申报部门', '创建细则']) {
    report['new-' + label] = await clickFieldAndDescribe(page, label);
    console.log(label, JSON.stringify(report['new-' + label]));
  }

  await page.keyboard.press('Escape');
  await page.waitForTimeout(1000);

  // revise - click first row 修订
  const reviseLink = page.locator('tbody tr').first().locator('a, .action-link').filter({ hasText: '修订' });
  if (await reviseLink.count()) {
    await reviseLink.first().click({ force: true });
    await page.waitForTimeout(2500);
    for (const label of ['旧制度名称', '申报事由', '申报部门', '创建细则']) {
      report['revise-' + label] = await clickFieldAndDescribe(page, label);
      console.log('revise', label, JSON.stringify(report['revise-' + label]));
    }
  }

  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  await browser.close();
  console.log('written', OUT);
})();
