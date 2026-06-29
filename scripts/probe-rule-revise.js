const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(BASE + '/#/rule', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach((b) => {
      if ((b.textContent || '').includes('知道了')) b.click();
    });
  });
  await page.waitForTimeout(500);
  await page.locator('.ant-table-tbody input[type="checkbox"]').first().check({ force: true });
  await page.waitForTimeout(500);
  await page.locator('button, a, span').filter({ hasText: /^修订$/ }).first().click({ force: true });
  await page.waitForTimeout(3000);

  const data = await page.evaluate(() => {
    const body = document.querySelector('.ant-modal-body');
    const labels = Array.from(body?.querySelectorAll('.ant-form-item-label label') || []).map((el) => ({
      text: el.textContent.trim().replace(/\s+/g, ' '),
      required: el.classList.contains('ant-form-item-required'),
      title: el.getAttribute('title'),
    }));
    const items = Array.from(body?.querySelectorAll('.ant-form-item') || []).map((item) => {
      const label = item.querySelector('.ant-form-item-label label')?.textContent?.trim().replace(/\s+/g, ' ');
      const col = item.closest('[class*="ant-col"]')?.className || '';
      const textarea = item.querySelector('textarea');
      const input = item.querySelector('input:not([type=checkbox])');
      const select = item.querySelector('.ant-select-selection-item');
      const checkbox = item.querySelector('.ant-checkbox-wrapper');
      const counter = item.querySelector('.ant-input-show-count-suffix')?.textContent?.trim();
      return {
        label,
        col,
        value: textarea?.value || input?.value || select?.textContent?.trim() || '',
        placeholder: input?.placeholder || '',
        disabled: !!(textarea?.disabled || input?.disabled),
        hasCheckbox: !!checkbox,
        checkboxText: checkbox?.textContent?.trim(),
        checkboxChecked: !!item.querySelector('.ant-checkbox-checked'),
        counter,
      };
    });
    return {
      title: document.querySelector('.ant-modal-title')?.textContent?.trim(),
      labels,
      items,
      bodyText: body?.innerText?.slice(0, 5000),
    };
  });

  const outPath = path.join(__dirname, '..', 'ui-ref', 'rule-revise-probe.json');
  fs.writeFileSync(outPath, JSON.stringify(data, null, 2), 'utf8');
  console.log(JSON.stringify({ title: data.title, labels: data.labels.map((l) => l.text), items: data.items }, null, 2));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
