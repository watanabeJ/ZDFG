const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.locator('a, .action-link, span').filter({ hasText: '+新增制度' }).first().click({ force: true });
  await page.waitForTimeout(2000);
  await page.locator('.ant-modal-body .ant-form-item').filter({ hasText: '创建细则单位' }).locator('input, .ant-select').first().click({ force: true });
  await page.waitForTimeout(2500);
  const data = await page.evaluate(() => {
    const modal = document.querySelector('.ant-modal-wrap:last-of-type, .ant-modal');
    const modals = Array.from(document.querySelectorAll('.ant-modal'));
    const sub = modals[modals.length - 1];
    return {
      title: sub?.querySelector('.ant-modal-title')?.textContent?.trim(),
      text: sub?.querySelector('.ant-modal-body')?.innerText?.slice(0, 2500),
      html: sub?.querySelector('.ant-modal-body')?.innerHTML?.slice(0, 1500)
    };
  });
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
