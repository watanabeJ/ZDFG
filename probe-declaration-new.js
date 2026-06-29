const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/declaration', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.locator('a').filter({ hasText: '新建' }).first().click({ force: true });
  await page.waitForTimeout(2500);
  const count = await page.locator('.ant-modal .ant-select').count();
  const out = [];
  for (let i = 0; i < count; i++) {
    const label = await page.locator('.ant-modal .ant-form-item-label').nth(i).textContent().catch(() => '');
    await page.locator('.ant-modal .ant-select').nth(i).click();
    await page.waitForTimeout(600);
    const opts = await page.evaluate(() => {
      var list = document.querySelector('.ant-select-dropdown:not(.ant-select-dropdown-hidden)');
      return list ? Array.from(list.querySelectorAll('.ant-select-item-option-content')).map(e => e.textContent.trim()) : [];
    });
    await page.keyboard.press('Escape');
    out.push({ label: label.replace(/\*/g,'').trim(), options: [...new Set(opts)] });
  }
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
