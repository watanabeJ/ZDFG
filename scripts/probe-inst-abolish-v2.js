const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.locator('.ant-table-tbody input[type="checkbox"]').first().check({ force: true });
  await page.waitForTimeout(500);
  await page.locator('button, .bar-link, span').filter({ hasText: /^作废$/ }).first().click({ force: true });
  await page.waitForTimeout(2500);
  const data = await page.evaluate(() => {
    const body = document.querySelector('.ant-modal-body');
    return {
      title: document.querySelector('.ant-modal-title')?.textContent?.trim(),
      width: document.querySelector('.ant-modal-content') ? getComputedStyle(document.querySelector('.ant-modal-content')).width : null,
      labels: Array.from(body?.querySelectorAll('.ant-form-item-label label') || []).map((el) => ({
        text: el.textContent.trim(),
        required: el.classList.contains('ant-form-item-required'),
      })),
      bodyText: body?.innerText,
      selectOptions: Array.from(document.querySelectorAll('.ant-select-item-option-content')).map((el) => el.textContent.trim()),
    };
  });
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
