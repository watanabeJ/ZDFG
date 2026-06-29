const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.locator('.ant-table-tbody input[type="checkbox"]').first().check({ force: true });
  await page.waitForTimeout(500);
  await page.locator('button, .bar-link, span').filter({ hasText: /^修订$/ }).first().click({ force: true });
  await page.waitForTimeout(3000);

  const data = await page.evaluate(() => {
    const body = document.querySelector('.ant-modal-body');
    const labels = Array.from(body?.querySelectorAll('.ant-form-item-label label') || [])
      .map((el) => ({ text: el.textContent.trim(), required: el.classList.contains('ant-form-item-required'), title: el.getAttribute('title') }));
    const items = Array.from(body?.querySelectorAll('.ant-form-item') || []).map((item) => {
      const label = item.querySelector('.ant-form-item-label label')?.textContent?.trim();
      const hasTextarea = !!item.querySelector('textarea');
      const hasSelect = !!item.querySelector('.ant-select');
      const hasTreeSelect = !!item.querySelector('.ant-tree-select');
      const hasPicker = !!item.querySelector('.ant-input-affix-wrapper, .ant-picker');
      const hasTags = !!item.querySelector('.ant-select-selection-overflow-item');
      const col = item.querySelector('.ant-col-7, .ant-col-4')?.className || '';
      const counter = item.querySelector('.ant-input-show-count-suffix, [class*="count"]')?.textContent?.trim();
      return { label, hasTextarea, hasSelect, hasTreeSelect, hasPicker, hasTags, col, counter, text: item.innerText.slice(0, 200) };
    });
    return {
      title: document.querySelector('.ant-modal-title')?.textContent?.trim(),
      width: document.querySelector('.ant-modal-content') ? getComputedStyle(document.querySelector('.ant-modal-content')).width : null,
      labels,
      items,
      bodyText: body?.innerText?.slice(0, 4000),
      html: body?.innerHTML?.slice(0, 8000),
    };
  });
  fs.writeFileSync('ui-ref/institutional-revise-probe.json', JSON.stringify(data, null, 2), 'utf8');
  console.log(JSON.stringify({ title: data.title, width: data.width, labels: data.labels }, null, 2));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
