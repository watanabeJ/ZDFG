const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';

async function dismissTip(page) {
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach((b) => {
      if ((b.textContent || '').includes('知道了')) b.click();
    });
  });
  await page.waitForTimeout(300);
}

async function getModalFields(page) {
  return page.evaluate(() => {
    const modals = Array.from(document.querySelectorAll('.ant-modal-wrap')).filter((w) => w.offsetParent !== null);
    return modals.map((wrap) => {
      const m = wrap.querySelector('.ant-modal');
      const title = m?.querySelector('.ant-modal-title')?.textContent?.trim() || '';
      const items = Array.from(m?.querySelectorAll('.ant-form-item') || []).map((item) => {
        const label = item.querySelector('.ant-form-item-label label')?.textContent?.trim().replace(/\s+/g, ' ') || '';
        const required = !!item.querySelector('.ant-form-item-required');
        const input = item.querySelector('input:not([type=hidden]):not([type=checkbox])');
        const select = item.querySelector('.ant-select');
        const tree = item.querySelector('.ant-tree-select');
        const textarea = item.querySelector('textarea');
        const checkbox = item.querySelector('.ant-checkbox-wrapper');
        let type = 'text';
        if (checkbox) type = 'checkbox';
        else if (tree) type = 'tree-select';
        else if (select) type = 'select';
        else if (textarea) type = 'textarea';
        else if (input?.type === 'radio') type = 'radio';
        const maxlength = input?.getAttribute('maxlength') || null;
        const placeholder = input?.getAttribute('placeholder') || select?.querySelector('.ant-select-selection-placeholder')?.textContent?.trim() || '';
        const value = input?.value || '';
        const disabled = input?.disabled || select?.classList.contains('ant-select-disabled');
        return { label, required, type, maxlength, placeholder, value, disabled };
      });
      return { title, items };
    });
  });
}

async function openSelectOptions(page, labelText) {
  const item = page.locator('.ant-modal .ant-form-item').filter({ hasText: labelText }).first();
  const sel = item.locator('.ant-select').first();
  if (!(await sel.count())) return [];
  await sel.click();
  await page.waitForTimeout(500);
  const opts = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.ant-select-item-option-content, .rc-select-item-option-content'))
      .map((o) => o.textContent.trim())
      .filter(Boolean)
  );
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  return [...new Set(opts)];
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const out = {};

  await page.goto(BASE + '#/rule', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await dismissTip(page);
  await page.locator('button, a, span').filter({ hasText: /^\+新增细则$/ }).first().click();
  await page.waitForTimeout(1500);
  out.ruleMain = await getModalFields(page);

  await page.locator('.ant-modal .ant-checkbox-wrapper, .ant-modal label').filter({ hasText: '其它' }).first().click();
  await page.waitForTimeout(1500);
  out.ruleOther = await getModalFields(page);
  const otherModal = out.ruleOther.find((m) => m.title && m.title !== '新增细则') || out.ruleOther[out.ruleOther.length - 1];
  if (otherModal) {
    otherModal.selectOptions = {};
    for (const item of otherModal.items.filter((i) => i.type === 'select')) {
      otherModal.selectOptions[item.label] = await openSelectOptions(page, item.label);
    }
  }

  await page.goto(BASE + '#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await dismissTip(page);
  await page.locator('button, a, span').filter({ hasText: /^\+新增制度$/ }).first().click();
  await page.waitForTimeout(1500);
  out.instMain = await getModalFields(page);
  const otherInst = page.locator('.ant-modal .ant-checkbox-wrapper, .ant-modal label').filter({ hasText: '其它' });
  if (await otherInst.count()) {
    await otherInst.first().click();
    await page.waitForTimeout(1500);
    out.instOther = await getModalFields(page);
  }

  const outPath = path.join(__dirname, '..', 'ui-ref', 'rule-other-fields-probe.json');
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf8');
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
