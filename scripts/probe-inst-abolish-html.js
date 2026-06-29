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
  const html = await page.evaluate(() => document.querySelector('.ant-modal-body')?.innerHTML?.slice(0, 6000));
  console.log(html);
  await browser.close();
})();
