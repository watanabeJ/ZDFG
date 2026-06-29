const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/greater', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.locator('a, .action-link, span').filter({ hasText: /^作废$/ }).first().click({ force: true });
  await page.waitForTimeout(2000);
  const data = await page.evaluate(() => {
    const pop = document.querySelector('.ant-popconfirm');
    const labels = Array.from(document.querySelectorAll('.ant-modal-body .ant-form-item-label label') || [])
      .map((el) => el.textContent.trim());
    return {
      modalTitle: document.querySelector('.ant-modal-title')?.textContent?.trim(),
      footer: document.querySelector('.ant-modal-footer')?.innerText?.trim(),
      bodyText: document.querySelector('.ant-modal-body')?.innerText?.substring(0, 2000),
      labels: [...new Set(labels)],
      width: document.querySelector('.ant-modal-content')
        ? getComputedStyle(document.querySelector('.ant-modal-content')).width
        : null,
      popconfirm: pop
        ? {
            title: pop.querySelector('.ant-popconfirm-message-title')?.textContent?.trim(),
            buttons: pop.querySelector('.ant-popconfirm-buttons')?.innerText?.trim(),
          }
        : null,
    };
  });
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
