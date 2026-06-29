const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.locator('a, .action-link').filter({ hasText: '修改' }).first().click({ force: true });
  await page.waitForTimeout(3000);
  const data = await page.evaluate(() => {
    const body = document.querySelector('.ant-modal-body');
    const labels = Array.from(body?.querySelectorAll('.ant-form-item-label label, .ant-descriptions-item-label') || [])
      .map(el => el.textContent.trim()).filter(Boolean);
    return {
      title: document.querySelector('.ant-modal-title')?.textContent?.trim(),
      width: document.querySelector('.ant-modal-content') ? getComputedStyle(document.querySelector('.ant-modal-content')).width : null,
      footer: document.querySelector('.ant-modal-footer')?.innerText?.trim(),
      labels: [...new Set(labels)].slice(0, 40),
      bodyText: body?.innerText?.substring(0, 2000) || null,
    };
  });
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
