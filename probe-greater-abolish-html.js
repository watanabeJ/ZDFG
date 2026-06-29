const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/greater', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3500);
  await page.locator('a, .action-link, span').filter({ hasText: /^作废$/ }).first().click({ force: true });
  await page.waitForTimeout(1500);
  const html = await page.evaluate(() => document.querySelector('.ant-modal-content')?.outerHTML?.slice(0, 3000));
  console.log(html);
  await browser.close();
})();
